from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from ultralytics import YOLO
import os
from PIL import Image, ImageDraw, UnidentifiedImageError, ImageFont
from werkzeug.utils import secure_filename
from uuid import uuid4
import logging
import traceback
import glob
import gdown


app = Flask(__name__)
CORS(app)  # For local development; restrict in production

# Logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

DRIVE_URL = "https://drive.google.com/uc?id=1UH1Km5SNV6qeC7KZxbooEnCY2IDaAH0V"
MODEL_PATH = "./models/best_x.pt"
os.makedirs("./models", exist_ok=True)

if not os.path.exists(MODEL_PATH):
    logger.info("Downloading model from Google Drive...")
    try:
        gdown.download(DRIVE_URL, MODEL_PATH, quiet=False)
        logger.info("Model downloaded successfully.")
    except Exception as e:
        logger.error("Failed to download model: %s", e)

model = YOLO(MODEL_PATH)

# Upload folder
UPLOAD_FOLDER = "uploads"
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

ALLOWED_EXTENSIONS = {"png", "jpg", "jpeg", "bmp", "tiff"}

def allowed_file(filename):
    return "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS

def clear_upload_folder():
    """Delete all previous files in upload folder."""
    files = glob.glob(os.path.join(UPLOAD_FOLDER, "*"))
    for f in files:
        try:
            os.remove(f)
        except Exception as e:
            logger.warning("Failed to delete file %s: %s", f, e)

@app.route("/uploads/<path:filename>", methods=["GET"])
def uploaded_file(filename):
    return send_from_directory(UPLOAD_FOLDER, filename)

@app.route("/analyze", methods=["POST"])
def analyze():
    try:
        # Clear previous images
        clear_upload_folder()

        if 'file' not in request.files:
            return jsonify({"error": "No file uploaded", "error_code": "NO_FILE"}), 400

        file = request.files['file']
        if file.filename == "":
            return jsonify({"error": "Empty filename", "error_code": "EMPTY_FILENAME"}), 400

        filename = secure_filename(file.filename)
        if not allowed_file(filename):
            return jsonify({"error": "Unsupported file type", "error_code": "BAD_TYPE"}), 400

        # Save original image temporarily
        uid = uuid4().hex
        temp_path = os.path.join(UPLOAD_FOLDER, f"{uid}_{filename}")
        file.save(temp_path)

        # Open image
        try:
            img = Image.open(temp_path).convert("RGB")
        except UnidentifiedImageError:
            os.remove(temp_path)
            return jsonify({"error": "Invalid or corrupt image", "error_code": "INVALID_IMAGE"}), 400

        # YOLO detection
        CONF_THRESH = 0.2
        IOU = 0.45
        AUGMENT = True
        results = model.predict(temp_path, imgsz=640, conf=CONF_THRESH, iou=IOU, augment=AUGMENT)

        # Parse results
        boxes = []
        det = results[0]
        img_w, img_h = img.size

        try:
            xyxy_list = det.boxes.xyxy.tolist()
            conf_list = det.boxes.conf.tolist()
            cls_list = det.boxes.cls.tolist()
        except Exception:
            xyxy_list = [b.xyxy[0].tolist() for b in det.boxes]
            conf_list = [b.conf.tolist() if hasattr(b, "conf") else 1.0 for b in det.boxes]
            cls_list = [b.cls.tolist() if hasattr(b, "cls") else 0 for b in det.boxes]

        for coords, conf, cls in zip(xyxy_list, conf_list, cls_list):
            if not coords or len(coords) < 4:
                continue
            x1, y1, x2, y2 = map(float, coords[:4])
            x1, y1 = max(0, x1), max(0, y1)
            x2, y2 = min(img_w - 1, x2), min(img_h - 1, y2)
            if x2 <= x1 or y2 <= y1:
                continue
            if conf < CONF_THRESH:
                continue
            boxes.append({
                "x1": x1,
                "y1": y1,
                "x2": x2,
                "y2": y2,
                "confidence": round(float(conf), 3),
                "class": int(cls)
            })

        has_fracture = len(boxes) > 0

        # Annotate image
        annotated_name = f"annotated_{uid}_{filename}"
        annotated_path = os.path.join(UPLOAD_FOLDER, annotated_name)
        draw = ImageDraw.Draw(img)
        font = ImageFont.load_default()

        for i, b in enumerate(boxes):
            x1, y1, x2, y2 = int(b["x1"]), int(b["y1"]), int(b["x2"]), int(b["y2"])
            # Draw rectangle
            try:
                draw.rectangle([x1, y1, x2, y2], outline=(255, 0, 0), width=4)
            except TypeError:
                for off in range(0, 4):
                    draw.rectangle([x1-off, y1-off, x2+off, y2+off], outline=(255, 0, 0))
            # Label
            label = f"Fracture {b['confidence']:.2f}"
            text_w = 6 + len(label) * 7
            draw.rectangle([x1-2, max(y1-18, 0), x1 + text_w, max(y1-4, 0)], fill=(0, 0, 0))
            draw.text((x1, max(y1-18, 0)), label, fill=(255, 255, 255), font=font)

        img.save(annotated_path)
        os.remove(temp_path)  # remove original image

        return jsonify({
            "has_fracture": has_fracture,
            "boxes": boxes,
            "image_path": f"/uploads/{annotated_name}",
            "image_size": [img.size[0], img.size[1]]
        }), 200

    except Exception as e:
        logger.error("Server error: %s\n%s", e, traceback.format_exc())
        return jsonify({"error": "Failed to analyze image", "error_code": "SERVER_ERROR"}), 500

if __name__ == "__main__":
    app.run(debug=True)
