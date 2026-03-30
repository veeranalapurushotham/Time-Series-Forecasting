import { useState, useEffect } from "react";
import UploadData from "./UploadData";
import Dashboard from "./Dashboard";

// ── Initial page load animation ──
function PageLoader({ onDone }) {
  const [progress, setProgress] = useState(0);
  const [text, setText] = useState("Initializing platform...");

  useEffect(() => {
    const messages = [
      "Initializing platform...",
      "Loading ARIMA model...",
      "Connecting to backend...",
      "Almost ready...",
    ];
    let step = 0;
    const interval = setInterval(() => {
      step++;
      setProgress(step * 25);
      setText(messages[step] || "Ready!");
      if (step >= 4) {
        clearInterval(interval);
        setTimeout(onDone, 400);
      }
    }, 600);
    return () => clearInterval(interval);
  }, [onDone]);

  return (
    <div style={{
      position: "fixed", inset: 0,
      background: "linear-gradient(135deg, #0f0c29, #302b63, #24243e)",
      display: "flex", flexDirection: "column",
      alignItems: "center", justifyContent: "center",
      zIndex: 9999, fontFamily: "'Segoe UI', sans-serif"
    }}>
      {/* Logo */}
      <div style={{ fontSize: "4rem", marginBottom: "1rem" }}>📈</div>

      <h1 style={{
        fontSize: "1.8rem", fontWeight: "700",
        background: "linear-gradient(90deg, #a78bfa, #60a5fa)",
        WebkitBackgroundClip: "text",
        WebkitTextFillColor: "transparent",
        marginBottom: "0.5rem"
      }}>
        Time Series Forecasting
      </h1>

      <p style={{
        color: "#a0aec0", fontSize: "0.9rem", marginBottom: "2.5rem"
      }}>
        AI-Powered Prediction Platform
      </p>

      {/* Progress bar */}
      <div style={{
        width: "280px", height: "6px",
        background: "rgba(255,255,255,0.1)",
        borderRadius: "99px", overflow: "hidden",
        marginBottom: "1rem"
      }}>
        <div style={{
          height: "100%", width: `${progress}%`,
          background: "linear-gradient(90deg, #7c3aed, #2563eb)",
          borderRadius: "99px",
          transition: "width 0.5s ease"
        }} />
      </div>

      {/* Status text */}
      <p style={{
        color: "#718096", fontSize: "0.82rem",
        minHeight: "20px", transition: "all 0.3s"
      }}>
        {text}
      </p>

      {/* Spinning dots */}
      <div style={{
        display: "flex", gap: "8px", marginTop: "1.5rem"
      }}>
        {[0, 1, 2].map(i => (
          <div key={i} style={{
            width: "8px", height: "8px",
            borderRadius: "50%",
            background: "#7c3aed",
            animation: `bounce 1.2s ease-in-out ${i * 0.2}s infinite`
          }} />
        ))}
      </div>

      <style>{`
        @keyframes bounce {
          0%, 100% { transform: translateY(0); opacity: 0.4; }
          50% { transform: translateY(-10px); opacity: 1; }
        }
      `}</style>
    </div>
  );
}

export default function App() {
  const [filename, setFilename]     = useState(null);
  const [pageReady, setPageReady]   = useState(false);

  return (
    <>
      {/* Show loader until page is ready */}
      {!pageReady && <PageLoader onDone={() => setPageReady(true)} />}

      {/* Main app — fades in after loader */}
      <div style={{
        minHeight: "100vh",
        background: "linear-gradient(135deg, #0f0c29, #302b63, #24243e)",
        fontFamily: "'Segoe UI', sans-serif",
        color: "#fff",
        padding: "2rem",
        opacity: pageReady ? 1 : 0,
        transition: "opacity 0.6s ease"
      }}>
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: "2.5rem" }}>
          <h1 style={{
            fontSize: "2.5rem", fontWeight: "700",
            background: "linear-gradient(90deg, #a78bfa, #60a5fa)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            marginBottom: "0.5rem"
          }}>
            📈 Time Series Forecasting Platform
          </h1>
          <p style={{ color: "#a0aec0", fontSize: "1rem" }}>
            Upload your data · Get AI-powered forecasts · Auto-retrained every 6 hours
          </p>
        </div>

        {/* Stats Bar */}
        <div style={{
          display: "flex", justifyContent: "center",
          gap: "1.5rem", marginBottom: "2.5rem", flexWrap: "wrap"
        }}>
          {[
            { label: "Model",        value: "ARIMA"         },
            { label: "Forecast",     value: "Up to 30 days" },
            { label: "Auto Retrain", value: "Every 6hrs"    },
            { label: "Status",       value: "🟢 Live"       }
          ].map((s, i) => (
            <div key={i} style={{
              background: "rgba(255,255,255,0.07)",
              border: "1px solid rgba(255,255,255,0.12)",
              borderRadius: "12px", padding: "0.8rem 1.5rem",
              textAlign: "center", backdropFilter: "blur(10px)"
            }}>
              <div style={{ fontSize: "1.2rem", fontWeight: "700", color: "#a78bfa" }}>{s.value}</div>
              <div style={{ fontSize: "0.75rem", color: "#a0aec0", marginTop: "2px" }}>{s.label}</div>
            </div>
          ))}
        </div>

        {/* Main content */}
        <div style={{
          maxWidth: "900px", margin: "0 auto",
          display: "flex", flexDirection: "column", gap: "1.5rem"
        }}>
          <UploadData onUpload={setFilename} />

          {filename
            ? <Dashboard filename={filename} />
            : (
              <div style={{
                background: "rgba(255,255,255,0.04)",
                border: "1px dashed rgba(255,255,255,0.1)",
                borderRadius: "16px", padding: "3rem",
                textAlign: "center", color: "#4a5568"
              }}>
                <div style={{ fontSize: "3rem", marginBottom: "1rem" }}>📊</div>
                <p style={{ margin: 0, fontSize: "1rem" }}>
                  Upload a CSV file above to see the forecast
                </p>
              </div>
            )
          }
        </div>
      </div>
    </>
  );
}