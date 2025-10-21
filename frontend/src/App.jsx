import "./App.css";
import React, { useState, useCallback, useEffect } from "react";

// --- Helper Components ---
const IconUpload = () => (
  <svg
    className="w-16 h-16 mb-4"
    xmlns="http://www.w3.org/2000/svg"
    fill="none"
    viewBox="0 0 24 24"
    strokeWidth="1.5"
    stroke="currentColor"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M12 16.5V9.75m0 0l-3 3m3-3l3 3M6.75 19.5a4.5 4.5 0 01-1.41-8.775 5.25 5.25 0 0110.233-2.33 3 3 0 013.758 3.848A3.752 3.752 0 0118 19.5H6.75z"
    />
  </svg>
);

const IconWarning = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    fill="none"
    viewBox="0 0 24 24"
    strokeWidth="2"
    stroke="currentColor"
    className="w-full h-full text-red-600"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
    />
  </svg>
);

const IconSuccess = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    fill="none"
    viewBox="0 0 24 24"
    strokeWidth="2"
    stroke="currentColor"
    className="w-full h-full text-green-600"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
    />
  </svg>
);

const Loader = () => (
  <div className="loader w-12 h-12 rounded-full border-4 border-slate-200 border-t-blue-600 mx-auto"></div>
);

// --- Main Components ---
const UploadView = ({
  onFileSelect,
  onAnalyze,
  fileName,
  isButtonDisabled,
}) => {
  const handleFileChange = (e) => {
    if (e.target.files.length) {
      onFileSelect(e.target.files[0]);
    }
  };

  const handleDrop = useCallback(
    (e) => {
      e.preventDefault();
      e.currentTarget.classList.remove("drop-zone--over");
      if (e.dataTransfer.files.length) {
        onFileSelect(e.dataTransfer.files[0]);
      }
    },
    [onFileSelect]
  );

  const handleDragOver = (e) => {
    e.preventDefault();
    e.currentTarget.classList.add("drop-zone--over");
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.currentTarget.classList.remove("drop-zone--over");
  };

  return (
    <div>
      <div
        id="drop-zone"
        className="drop-zone w-full rounded-xl p-8 sm:p-12 text-center cursor-pointer"
        onClick={() => document.getElementById("file-input").click()}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
      >
        <input
          type="file"
          id="file-input"
          className="hidden"
          accept="image/png, image/jpeg, image/bmp, image/tiff"
          onChange={handleFileChange}
        />
        <div className="flex flex-col items-center text-slate-500">
          <IconUpload />
          <p className="font-semibold">Drag & drop your X-ray image here</p>
          <p className="text-sm mt-1">
            or{" "}
            <span className="text-blue-600 font-medium">click to browse</span>
          </p>
          <p id="file-name" className="text-sm mt-4 text-slate-700 font-medium">
            {fileName}
          </p>
          <p className="text-sm mt-1">
            Supported formats :{" "}
            <span className="text-blue-600 font-small">
              PNG, JPEG, BMP, TIFF
            </span>
          </p>
        </div>
      </div>
      <div className="mt-6 text-center">
        <button
          id="analyze-button"
          className="bg-blue-600 text-white font-semibold py-3 px-8 rounded-lg shadow-md hover:bg-blue-700 transition-all duration-300 disabled:bg-slate-400 disabled:cursor-not-allowed"
          disabled={isButtonDisabled}
          onClick={onAnalyze}
        >
          Analyze Image
        </button>
        <p className="text-xs text-slate-500 mt-4 max-w-md mx-auto">
          <span className="font-bold">Disclaimer:</span> This tool provides an
          informational analysis and is not a substitute for professional
          medical diagnosis. Please consult a qualified doctor.
        </p>
      </div>
    </div>
  );
};

const ProcessingView = () => (
  <div className="text-center py-12">
    <Loader />
    <h2 className="text-2xl font-semibold mt-6">Analyzing X-ray...</h2>
    <p className="text-slate-600 mt-2">
      Our AI is examining the image. This may take a moment.
    </p>
  </div>
);

const ResultsView = ({ results, imageUrl, onReset }) => {
  const { detection, report, ui } = results;
  const boxes = detection.boxes || [];
  const imgSize = detection.image_size || [640, 640];

  return (
    <div className="grid md:grid-cols-2 gap-8">
      {/* Left: annotated image from backend */}
      <div className="border border-slate-200 rounded-xl p-4">
        <h3 className="font-semibold text-lg mb-4 text-center">
          Analyzed X-ray
        </h3>
        <div className="bg-black rounded-lg overflow-hidden">
          <img
            src={imageUrl}
            alt="Annotated X-ray"
            className="w-full h-auto block"
          />
        </div>

        {/* Optional: simple detection summary under the image */}
        {boxes.length > 0 && (
          <div className="mt-4 p-3 bg-white rounded-md border border-slate-100 text-sm text-slate-700">
            <h4 className="font-medium mb-2">Detections ({boxes.length})</h4>
            <ul className="list-disc list-inside space-y-1">
              {boxes.map((b, i) => (
                <li key={i}>
                  {`Fracture — conf: ${(b.confidence ?? b.conf ?? 0).toFixed(
                    2
                  )} — bbox: [${Math.round(b.x1)}, ${Math.round(
                    b.y1
                  )}, ${Math.round(b.x2)}, ${Math.round(b.y2)}]`}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Right: report */}
      <div>
        <div
          className={`flex items-center gap-3 mb-4 p-4 rounded-lg ${ui.header_bg}`}
        >
          <div className="w-10 h-10 flex-shrink-0">
            {detection.has_fracture ? <IconWarning /> : <IconSuccess />}
          </div>
          <h2 className={`text-2xl font-bold ${ui.header_text_color}`}>
            {report.title}
          </h2>
        </div>

        <div className="space-y-6">
          <div>
            <h4 className="font-semibold text-slate-900 mb-2">
              AI Explanation:
            </h4>
            <p className="text-slate-700 leading-relaxed">
              {report.explanation}
            </p>
          </div>

          <div>
            <h4 className="font-semibold text-slate-900 mb-2">
              Recommended Next Steps:
            </h4>
            <ul className="list-disc list-inside space-y-2 text-slate-700">
              {report.next_steps.map((step, index) => (
                <li key={index} dangerouslySetInnerHTML={{ __html: step }}></li>
              ))}
            </ul>
          </div>

          <div className="!mt-8 text-center">
            <button
              onClick={onReset}
              className="bg-slate-600 text-white font-semibold py-3 px-8 rounded-lg shadow-md hover:bg-slate-700 transition-all duration-300"
            >
              Analyze Another Image
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// --- Error Boundary ---
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("React render error:", error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="p-8 text-center">
          <h2 className="text-red-600 text-xl font-semibold">
            Something went wrong
          </h2>
          <p className="mt-4 text-sm text-slate-700">
            Check the browser console and terminal for details.
          </p>
          <pre className="mt-4 text-left max-w-2xl mx-auto text-xs">
            {String(this.state.error)}
          </pre>
        </div>
      );
    }
    return this.props.children;
  }
}

// --- Main App ---
const BACKEND_URL = "http://127.0.0.1:5000";

export default function App() {
  useEffect(() => {
    console.log("App mounted");
  }, []);

  const [view, setView] = useState("upload");
  const [uploadedFile, setUploadedFile] = useState(null);
  const [results, setResults] = useState(null);
  const [imageUrl, setImageUrl] = useState(null);

  const handleFileSelect = (file) => {
    if (file && file.type.startsWith("image/")) {
      setUploadedFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setImageUrl(reader.result);
      reader.readAsDataURL(file);
    } else {
      alert("Please upload a valid image file (JPEG, PNG, BMP, TIFF).");
      setUploadedFile(null);
      setImageUrl(null);
    }
  };

  const handleAnalyze = async () => {
    if (!uploadedFile) return;
    setView("processing");

    const formData = new FormData();
    formData.append("file", uploadedFile);

    try {
      const res = await fetch(`${BACKEND_URL}/analyze`, {
        method: "POST",
        body: formData,
      });
      const data = await res.json();

      if (!res.ok || data.error) {
        console.error("Server error:", data);
        alert(data.error || "Error analyzing the image.");
        setView("upload");
        return;
      }

      // backend returns image_path (e.g. /uploads/annotated_<id>_file.jpg)
      const backendImageUrl = `${BACKEND_URL}${data.image_path}`;

      // Pass annotated image URL + boxes to Gemini for better, personalized advice
      const report = await callGeminiAPI(
        data.has_fracture,
        data.boxes || [],
        backendImageUrl
      );

      const finalResults = {
        detection: {
          has_fracture: data.has_fracture,
          boxes: data.boxes || [],
          image_size: data.image_size || [640, 640],
        },
        report,
        ui: data.has_fracture
          ? { header_bg: "bg-red-100", header_text_color: "text-red-800" }
          : { header_bg: "bg-green-100", header_text_color: "text-green-800" },
      };

      setResults(finalResults);
      setImageUrl(backendImageUrl);
      setView("results");
    } catch (err) {
      console.error("Error:", err);
      alert("There was an error analyzing the image.");
      setView("upload");
    }
  };

  const handleReset = () => {
    setView("upload");
    setUploadedFile(null);
    setResults(null);
    setImageUrl(null);
  };

  const callGeminiAPI = async (
    hasFracture,
    boxes = [],
    annotatedImageUrl = null
  ) => {
    const geminiApiKey = "AIzaSyBWV79fozet9xDpMhMhUXZoVTxaQYrp9js";
    if (!geminiApiKey) {
      console.error(
        "Gemini API key not found. Make sure REACT_APP_GEMINI_API_KEY is set in your .env file."
      );
      return {
        title: hasFracture ? "Fracture Detected" : "No Fracture Detected",
        explanation: hasFracture
          ? "AI has detected a potential fracture. Further examination by a medical professional is recommended."
          : "AI did not detect any signs of fracture. However, if you are experiencing pain or discomfort, consult a doctor.",
        next_steps: [
          hasFracture
            ? "Consult an orthopedist for a thorough evaluation and diagnosis."
            : "If pain persists, seek medical advice for further investigation.",
        ],
      };
    }

    // Build a structured prompt including annotated image URL and normalized bbox info
    const boxesSummary = boxes.length
      ? boxes
          .map(
            (b, i) =>
              `#${i + 1} bbox=[${Math.round(b.x1)},${Math.round(
                b.y1
              )},${Math.round(b.x2)},${Math.round(b.y2)}] conf=${(
                b.confidence ??
                b.conf ??
                0
              ).toFixed(2)}`
          )
          .join("\n")
      : "No bounding boxes detected.";

    let prompt =
      `You are a helpful medical-assistant-like AI (non-diagnostic). A user uploaded an X-ray.\n\n` +
      `Fracture present: ${hasFracture ? "Yes" : "No"}\n` +
      `Annotated image URL: ${annotatedImageUrl || "N/A"}\n\n` +
      `Detections:\n${boxesSummary}\n\n` +
      `Task: Provide a concise, personalized set of next steps the user should take. Consider typical locations, severity hints from confidence, urgency, pain management, positioning, when to seek emergency care vs schedule a clinic appointment, and recommended specialist (e.g., orthopedist). Start with a 1–2 sentence explanation, then list clear actionable next steps (3–6 items). Add a short safety disclaimer reminding user to see a medical professional. Keep language simple and actionable.`;

    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiApiKey}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: prompt }] }],
          }),
        }
      );

      const data = await response.json();

      if (data.error) {
        console.error("Gemini API error:", data.error);
        return {
          title: hasFracture ? "Fracture Detected" : "No Fracture Detected",
          explanation: hasFracture
            ? "AI has detected a potential fracture. Further examination by a medical professional is recommended."
            : "AI did not detect any signs of fracture. However, if you are experiencing pain or discomfort, consult a doctor.",
          next_steps: [
            hasFracture
              ? "Consult an orthopedist for a thorough evaluation and diagnosis."
              : "If pain persists, seek medical advice for further investigation.",
          ],
        };
      }

      const geminiText = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
      console.log("Gemini API response:", geminiText);

      // Try to split into explanation + next steps heuristically
      const lines = geminiText
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean);
      let explanation = lines.slice(0, 2).join(" ");
      let next_steps = [];
      // collect lines that look like list items
      for (const l of lines.slice(2)) {
        // remove numbering
        next_steps.push(l.replace(/^\d+[\).\s-]+/, ""));
      }
      if (next_steps.length === 0) {
        next_steps = [geminiText];
      }

      return {
        title: hasFracture ? "Fracture Detected" : "No Fracture Detected",
        explanation:
          explanation ||
          (hasFracture
            ? "Potential fracture detected."
            : "No fracture detected."),
        next_steps,
      };
    } catch (error) {
      console.error("Error calling Gemini API:", error);
      return {
        title: hasFracture ? "Fracture Detected" : "No Fracture Detected",
        explanation: hasFracture
          ? "AI has detected a potential fracture. Further examination by a medical professional is recommended."
          : "AI did not detect any signs of fracture. However, if you are experiencing pain or discomfort, consult a doctor.",
        next_steps: [
          hasFracture
            ? "Consult an orthopedist for a thorough evaluation and diagnosis."
            : "If pain persists, seek medical advice for further investigation.",
        ],
      };
    }
  };

  const renderView = () => {
    switch (view) {
      case "processing":
        return <ProcessingView />;
      case "results":
        return (
          <ResultsView
            results={results}
            imageUrl={imageUrl}
            onReset={handleReset}
          />
        );
      case "upload":
      default:
        return (
          <UploadView
            onFileSelect={handleFileSelect}
            onAnalyze={handleAnalyze}
            fileName={uploadedFile?.name || ""}
            isButtonDisabled={!uploadedFile}
          />
        );
    }
  };

  return (
    <>
      <style>{`
                .drop-zone { border: 2px dashed #cbd5e1; transition: background-color 0.2s ease-in-out, border-color 0.2s ease-in-out; }
                .drop-zone--over { border-color: #3b82f6; background-color: #eff6ff; }
                .loader { border-top-color: #3b82f6; animation: spin 1s linear infinite; }
                @keyframes spin { to { transform: rotate(360deg); } }
            `}</style>

      <ErrorBoundary>
        <div className="w-full max-w-4xl mx-auto px-4 py-8 sm:py-12">
          <header className="text-center mb-8">
            <h1 className="text-4xl font-bold text-slate-900">
              FractureDetect AI
            </h1>
            <p className="text-slate-600 mt-2">
              Upload your X-ray for a preliminary analysis powered by AI.
            </p>
          </header>
          <main className="bg-white p-6 sm:p-8 rounded-2xl shadow-lg w-full">
            {renderView()}
          </main>
          <footer className="text-center mt-8 text-sm text-slate-500">
            <p>&copy; 2025 FractureDetect AI.</p>
          </footer>
        </div>
      </ErrorBoundary>
    </>
  );
}
