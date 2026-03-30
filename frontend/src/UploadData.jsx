import { useState } from "react";
import axios from "axios";

// ── Button loading spinner ──
function Spinner() {
  return (
    <span style={{
      display: "inline-block",
      width: "14px", height: "14px",
      border: "2px solid rgba(255,255,255,0.3)",
      borderTop: "2px solid #fff",
      borderRadius: "50%",
      animation: "spin 0.7s linear infinite",
      marginRight: "8px",
      verticalAlign: "middle"
    }}>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </span>
  );
}

// ── Animated progress steps ──
function UploadSteps({ step }) {
  const steps = [
    { icon: "📤", label: "Uploading file"     },
    { icon: "🤖", label: "Training model"     },
    { icon: "🔮", label: "Generating forecast"},
    { icon: "✅", label: "Done!"              },
  ];

  return (
    <div style={{
      marginTop: "1.2rem",
      background: "rgba(0,0,0,0.25)",
      borderRadius: "10px",
      padding: "1rem 1.2rem",
      display: "flex",
      flexDirection: "column",
      gap: "0.6rem"
    }}>
      {steps.map((s, i) => {
        const done    = i < step;
        const active  = i === step;
        const pending = i > step;
        return (
          <div key={i} style={{
            display: "flex", alignItems: "center", gap: "10px",
            opacity: pending ? 0.3 : 1,
            transition: "opacity 0.4s"
          }}>
            {/* Icon or spinner */}
            <div style={{ fontSize: "1.1rem", minWidth: "24px" }}>
              {active ? (
                <span style={{
                  display: "inline-block",
                  width: "16px", height: "16px",
                  border: "2px solid rgba(167,139,250,0.3)",
                  borderTop: "2px solid #a78bfa",
                  borderRadius: "50%",
                  animation: "spin 0.7s linear infinite"
                }} />
              ) : s.icon}
            </div>

            {/* Label */}
            <span style={{
              fontSize: "0.85rem",
              color: done ? "#34d399" : active ? "#a78bfa" : "#718096",
              fontWeight: active || done ? "600" : "400",
              transition: "color 0.3s"
            }}>
              {s.label}
            </span>

            {/* Checkmark */}
            {done && (
              <span style={{ color: "#34d399", marginLeft: "auto", fontSize: "0.85rem" }}>✔</span>
            )}
          </div>
        );
      })}
    </div>
  );
}

export default function UploadData({ onUpload }) {
  const [file, setFile]         = useState(null);
  const [loading, setLoading]   = useState(false);
  const [uploaded, setUploaded] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);

  const handleUpload = async () => {
    if (!file) return alert("Please select a CSV file first!");

    setLoading(true);
    setUploaded(false);
    setStepIndex(0);          // step 0 — uploading

    const formData = new FormData();
    formData.append("file", file);

    // step 1 — training (simulate delay)
    const step1 = setTimeout(() => setStepIndex(1), 600);
    // step 2 — forecasting
    const step2 = setTimeout(() => setStepIndex(2), 1200);

    try {
      const res = await axios.post("http://localhost:5000/upload", formData);
      clearTimeout(step1);
      clearTimeout(step2);
      setStepIndex(3);        // step 3 — done
      setTimeout(() => {
        setUploaded(true);
        setLoading(false);
        onUpload(res.data.filename);
      }, 600);
    } catch (err) {
      clearTimeout(step1);
      clearTimeout(step2);
      setLoading(false);
      setStepIndex(0);
      alert("❌ Upload failed. Is the Flask server running?");
    }
  };

  return (
    <div style={{
      background: "rgba(255,255,255,0.06)",
      border: "1px solid rgba(255,255,255,0.12)",
      borderRadius: "16px", padding: "2rem",
      backdropFilter: "blur(10px)"
    }}>
      <h2 style={{ margin: "0 0 0.5rem", fontSize: "1.2rem", color: "#e2e8f0" }}>
        📂 Upload CSV Data
      </h2>
      <p style={{ color: "#718096", fontSize: "0.85rem", margin: "0 0 1.5rem" }}>
        CSV must have columns:{" "}
        <code style={{
          background: "rgba(167,139,250,0.15)", color: "#a78bfa",
          padding: "2px 6px", borderRadius: "4px"
        }}>date</code>{" "}and{" "}
        <code style={{
          background: "rgba(167,139,250,0.15)", color: "#a78bfa",
          padding: "2px 6px", borderRadius: "4px"
        }}>value</code>
      </p>

      <div style={{ display: "flex", gap: "1rem", alignItems: "center", flexWrap: "wrap" }}>

        {/* File picker */}
        <label style={{
          background: "rgba(255,255,255,0.08)",
          border: "1px dashed rgba(167,139,250,0.5)",
          borderRadius: "10px", padding: "0.7rem 1.5rem",
          cursor: loading ? "not-allowed" : "pointer",
          color: "#a78bfa", fontSize: "0.9rem",
          opacity: loading ? 0.5 : 1
        }}>
          {file ? `✅ ${file.name}` : "Choose File"}
          <input type="file" accept=".csv"
            disabled={loading}
            onChange={e => {
              setFile(e.target.files[0]);
              setUploaded(false);
              onUpload(null);
            }}
            style={{ display: "none" }} />
        </label>

        {/* Upload button */}
        <button onClick={handleUpload} disabled={loading} style={{
          background: loading
            ? "rgba(124,58,237,0.5)"
            : "linear-gradient(90deg, #7c3aed, #2563eb)",
          color: "#fff", border: "none", borderRadius: "10px",
          padding: "0.7rem 1.8rem", fontSize: "0.9rem",
          fontWeight: "600",
          cursor: loading ? "not-allowed" : "pointer",
          display: "flex", alignItems: "center",
          transition: "all 0.3s"
        }}>
          {loading && <Spinner />}
          {loading ? "Processing..." : "🚀 Upload & Analyze"}
        </button>

        {/* Success message */}
        {uploaded && !loading && (
          <span style={{
            color: "#68d391", fontSize: "0.9rem",
            fontWeight: "500", animation: "fadeIn 0.4s ease"
          }}>
            ✔ Forecast ready!
          </span>
        )}
      </div>

      {/* Step progress — only show while loading */}
      {loading && <UploadSteps step={stepIndex} />}

      <style>{`
        @keyframes spin    { to { transform: rotate(360deg); } }
        @keyframes fadeIn  { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }
      `}</style>
    </div>
  );
}