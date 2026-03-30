import { useEffect, useState } from "react";
import axios from "axios";
import {
  ComposedChart, Line, Area, XAxis, YAxis, Tooltip,
  CartesianGrid, ResponsiveContainer, ReferenceLine,
  Legend, Brush
} from "recharts";

// ─── Dataset type config ────────────────────────────────────────────────────
const TYPES = {
  weather: {
    label: "🌦️ Weather Forecast", unit: "°C", altUnit: "°F",
    convertAlt: v => +(v * 9 / 5 + 32).toFixed(2),
    yLabel: v => `${v}°`,
    tooltip: (v, u) => `🌡️ Temp: ${v}°${u}`,
    getIcon:  v => v >= 35 ? "🔥" : v >= 28 ? "☀️" : v >= 22 ? "⛅" : v >= 15 ? "🌥️" : "❄️",
    getColor: v => v >= 35 ? "#f87171" : v >= 28 ? "#fbbf24" : v >= 22 ? "#34d399" : v >= 15 ? "#60a5fa" : "#a78bfa",
    getLabel: v => v >= 35 ? "Very Hot" : v >= 28 ? "Hot" : v >= 22 ? "Warm" : v >= 15 ? "Cool" : "Cold",
  },
  stock: {
    label: "📈 Stock Market Forecast", unit: "₹", altUnit: "$",
    convertAlt: v => +(v * 0.012).toFixed(2),
    yLabel: v => `₹${v}`,
    tooltip: (v, u) => `💰 Price: ${u}${v}`,
    getIcon:  (v, prev) => !prev ? "📊" : v > prev ? "📈" : v < prev ? "📉" : "➡️",
    getColor: (v, prev) => !prev ? "#a78bfa" : v > prev ? "#34d399" : v < prev ? "#f87171" : "#fbbf24",
    getLabel: (v, prev) => !prev ? "Base" : v > prev ? "Up" : v < prev ? "Down" : "Stable",
  },
  hospital: {
    label: "🏥 Hospital Patient Forecast", unit: "pts", altUnit: "pts",
    convertAlt: v => v, yLabel: v => `${v}`,
    tooltip: v => `🏥 Patients: ${v}`,
    getIcon:  v => v >= 200 ? "🚨" : v >= 150 ? "⚠️" : v >= 100 ? "🏥" : "✅",
    getColor: v => v >= 200 ? "#f87171" : v >= 150 ? "#fbbf24" : v >= 100 ? "#60a5fa" : "#34d399",
    getLabel: v => v >= 200 ? "Critical" : v >= 150 ? "High" : v >= 100 ? "Normal" : "Low",
  },
  electricity: {
    label: "⚡ Electricity Demand Forecast", unit: "kWh", altUnit: "kWh",
    convertAlt: v => v, yLabel: v => `${v}`,
    tooltip: v => `⚡ Usage: ${v} kWh`,
    getIcon:  v => v >= 500 ? "🔴" : v >= 300 ? "🟡" : "🟢",
    getColor: v => v >= 500 ? "#f87171" : v >= 300 ? "#fbbf24" : "#34d399",
    getLabel: v => v >= 500 ? "Peak" : v >= 300 ? "High" : "Normal",
  },
  sales: {
    label: "🛒 Sales Forecast", unit: "₹", altUnit: "$",
    convertAlt: v => +(v * 0.012).toFixed(2),
    yLabel: v => `₹${v}`,
    tooltip: (v, u) => `🛒 Sales: ${u}${v}`,
    getIcon:  v => v >= 10000 ? "🚀" : v >= 5000 ? "💹" : v >= 1000 ? "📦" : "📉",
    getColor: v => v >= 10000 ? "#34d399" : v >= 5000 ? "#60a5fa" : v >= 1000 ? "#fbbf24" : "#f87171",
    getLabel: v => v >= 10000 ? "Excellent" : v >= 5000 ? "Good" : v >= 1000 ? "Average" : "Low",
  }
};

function detectType(filename) {
  if (!filename) return "weather";
  const n = filename.toLowerCase();
  if (n.includes("stock"))                               return "stock";
  if (n.includes("hospital") || n.includes("hosptial")) return "hospital";
  if (n.includes("electric"))                            return "electricity";
  if (n.includes("sales"))                               return "sales";
  if (n.includes("weather"))                             return "weather";
  return "weather";
}

function getFutureDate(daysFromNow) {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
}

const CustomTooltip = ({ active, payload, label, type, unit }) => {
  if (!active || !payload || !payload.length) return null;
  const cfg = TYPES[type];
  const forecast = payload.find(p => p.dataKey === "value");
  const lower    = payload.find(p => p.dataKey === "lower");
  const upper    = payload.find(p => p.dataKey === "upper");
  const history  = payload.find(p => p.dataKey === "historical");
  return (
    <div style={{
      background: "#1e1b4b", border: "1px solid #7c3aed",
      borderRadius: "8px", padding: "0.6rem 1rem",
      color: "#fff", fontSize: "0.82rem", lineHeight: "1.6"
    }}>
      <p style={{ margin: 0, color: "#a78bfa", fontWeight: 600 }}>{label}</p>
      {history  && <p style={{ margin: 0, color: "#94a3b8" }}>📂 Actual: {history.value}</p>}
      {forecast && <p style={{ margin: 0, color: "#60a5fa", fontWeight: 700 }}>{cfg.tooltip(forecast.value, unit)}</p>}
      {upper    && lower && (
        <p style={{ margin: 0, color: "#6ee7b7", fontSize: "0.75rem" }}>
          CI: {lower.value} – {upper.value}
        </p>
      )}
    </div>
  );
};

export default function Dashboard({ filename }) {
  const [chartData, setChartData] = useState([]);
  const [loading, setLoading]     = useState(true);
  const [stats, setStats]         = useState({});
  const [useAlt, setUseAlt]       = useState(false);
  const [steps, setSteps]         = useState(10);
  const [showTable, setShowTable] = useState(true);
  const [showCI, setShowCI]       = useState(true);
  const [showHistory, setShowHistory] = useState(true);
  const [type, setType]           = useState(() => detectType(filename));

  // auto detect type from filename
  useEffect(() => {
    setType(detectType(filename));
    setUseAlt(false);
  }, [filename]);

  // fetch forecast
  useEffect(() => {
    if (!filename) return;
    setLoading(true);
    axios.get(`http://localhost:5000/forecast?filename=${filename}&steps=${steps}`)
      .then(res => {
        const { forecast, lower, upper, mae, history } = res.data;

        // historical points
        const histPoints = history.map(h => ({
          day:        h.date,
          historical: h.value,
          value:      null,
          lower:      null,
          upper:      null,
          isForecast: false
        }));

        // forecast points
        const forePoints = forecast.map((v, i) => ({
          day:        getFutureDate(i + 1),
          historical: null,
          value:      v,
          lower:      lower[i],
          upper:      upper[i],
          isForecast: true,
          prev:       i > 0 ? forecast[i - 1] : null
        }));

        const combined = [...histPoints, ...forePoints];
        setChartData(combined);

        const values = forecast;
        setStats({
          min:   Math.min(...values).toFixed(2),
          max:   Math.max(...values).toFixed(2),
          avg:   (values.reduce((a, b) => a + b, 0) / values.length).toFixed(2),
          trend: values[values.length - 1] > values[0] ? "📈 Upward" : "📉 Downward",
          mae
        });
        setLoading(false);
      });
  }, [filename, steps]);

  const cfg     = TYPES[type];
  const unit    = useAlt ? cfg.altUnit : cfg.unit;
  const convert = v => v == null ? null : (useAlt ? cfg.convertAlt(v) : v);

  // build display data with conversions
  const displayData = chartData.map(d => ({
    ...d,
    historical: convert(d.historical),
    value:      convert(d.value),
    lower:      convert(d.lower),
    upper:      convert(d.upper),
  }));

  // only forecast rows for cards
  const forecastRows = displayData.filter(d => d.isForecast);
  const avgVal       = convert(+stats.avg);

  // anomaly threshold — 15% away from average
  const isAnomaly = (v) =>
    v != null && avgVal != null && Math.abs(v - avgVal) > avgVal * 0.15;

  // download forecast csv
  const downloadCSV = () => {
    const rows = ["Day,Date,Forecast,Lower,Upper"];
    forecastRows.forEach(d =>
      rows.push(`${forecastRows.indexOf(d) + 1},${d.day},${d.value},${d.lower},${d.upper}`)
    );
    const blob = new Blob([rows.join("\n")], { type: "text/csv" });
    const a    = document.createElement("a");
    a.href     = URL.createObjectURL(blob);
    a.download = `forecast_${filename}.csv`;
    a.click();
  };

  if (loading) return (
    <div style={{
      background: "rgba(255,255,255,0.06)", borderRadius: "16px",
      padding: "2rem", textAlign: "center", color: "#a0aec0"
    }}>⏳ Loading forecast...</div>
  );

  return (
    <div style={{
      background: "rgba(255,255,255,0.06)",
      border: "1px solid rgba(255,255,255,0.12)",
      borderRadius: "16px", padding: "2rem", backdropFilter: "blur(10px)"
    }}>

      {/* ── Top bar ── */}
      <div style={{
        display: "flex", justifyContent: "space-between",
        alignItems: "center", flexWrap: "wrap", gap: "1rem", marginBottom: "1.5rem"
      }}>
        <h2 style={{ margin: 0, fontSize: "1.1rem", color: "#e2e8f0" }}>
          {cfg.label} —{" "}
          <span style={{ color: "#a78bfa" }}>{filename}</span>
        </h2>

        <div style={{ display: "flex", gap: "0.7rem", alignItems: "center", flexWrap: "wrap" }}>

          {/* Data type */}
          <select value={type} onChange={e => setType(e.target.value)} style={{
            background: "rgba(0,0,0,0.4)", color: "#e2e8f0",
            border: "1px solid rgba(255,255,255,0.1)",
            borderRadius: "8px", padding: "5px 10px", fontSize: "0.82rem", cursor: "pointer"
          }}>
            <option value="weather">🌦️ Weather</option>
            <option value="stock">📈 Stock</option>
            <option value="hospital">🏥 Hospital</option>
            <option value="electricity">⚡ Electricity</option>
            <option value="sales">🛒 Sales</option>
          </select>

          {/* Unit toggle */}
          {cfg.unit !== cfg.altUnit && (
            <div style={{
              background: "rgba(0,0,0,0.3)", borderRadius: "8px",
              padding: "4px", display: "flex",
              border: "1px solid rgba(255,255,255,0.1)"
            }}>
              {[false, true].map((alt, i) => (
                <button key={i} onClick={() => setUseAlt(alt)} style={{
                  background: useAlt === alt
                    ? "linear-gradient(90deg,#7c3aed,#2563eb)" : "transparent",
                  color: "#fff", border: "none", borderRadius: "6px",
                  padding: "4px 12px", cursor: "pointer", fontSize: "0.82rem",
                  fontWeight: useAlt === alt ? "700" : "400"
                }}>{alt ? cfg.altUnit : cfg.unit}</button>
              ))}
            </div>
          )}

          {/* Steps slider */}
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <span style={{ color: "#a0aec0", fontSize: "0.82rem" }}>Days:</span>
            <input type="range" min="5" max="30" value={steps}
              onChange={e => setSteps(Number(e.target.value))}
              style={{ width: "70px" }} />
            <span style={{ color: "#a78bfa", fontSize: "0.82rem", minWidth: "20px" }}>{steps}</span>
          </div>

          {/* CI toggle */}
          <button onClick={() => setShowCI(!showCI)} style={{
            background: showCI
              ? "linear-gradient(90deg,#7c3aed,#2563eb)" : "rgba(0,0,0,0.3)",
            color: "#fff", border: "1px solid rgba(255,255,255,0.1)",
            borderRadius: "8px", padding: "5px 12px",
            cursor: "pointer", fontSize: "0.82rem"
          }}>📊 CI Band</button>

          {/* History toggle */}
          <button onClick={() => setShowHistory(!showHistory)} style={{
            background: showHistory
              ? "linear-gradient(90deg,#7c3aed,#2563eb)" : "rgba(0,0,0,0.3)",
            color: "#fff", border: "1px solid rgba(255,255,255,0.1)",
            borderRadius: "8px", padding: "5px 12px",
            cursor: "pointer", fontSize: "0.82rem"
          }}>📂 History</button>

          {/* Table toggle */}
          <button onClick={() => setShowTable(!showTable)} style={{
            background: showTable
              ? "linear-gradient(90deg,#7c3aed,#2563eb)" : "rgba(0,0,0,0.3)",
            color: "#fff", border: "1px solid rgba(255,255,255,0.1)",
            borderRadius: "8px", padding: "5px 12px",
            cursor: "pointer", fontSize: "0.82rem"
          }}>{showTable ? "Hide Table" : "Show Table"}</button>

          {/* Download */}
          <button onClick={downloadCSV} style={{
            background: "rgba(0,0,0,0.3)", color: "#34d399",
            border: "1px solid rgba(52,211,153,0.3)",
            borderRadius: "8px", padding: "5px 12px",
            cursor: "pointer", fontSize: "0.82rem"
          }}>📥 Download</button>
        </div>
      </div>

      {/* ── Stats cards ── */}
      <div style={{ display: "flex", gap: "1rem", marginBottom: "1.5rem", flexWrap: "wrap" }}>
        {[
          { label: "Min",      value: `${convert(+stats.min)} ${unit}`, color: "#60a5fa" },
          { label: "Max",      value: `${convert(+stats.max)} ${unit}`, color: "#f472b6" },
          { label: "Average",  value: `${convert(+stats.avg)} ${unit}`, color: "#34d399" },
          { label: "Trend",    value: stats.trend,                       color: "#fbbf24" },
          { label: "MAE Score",value: stats.mae ?? "N/A",                color: "#a78bfa" }
        ].map((s, i) => (
          <div key={i} style={{
            background: "rgba(0,0,0,0.3)",
            border: "1px solid rgba(255,255,255,0.08)",
            borderRadius: "10px", padding: "0.6rem 1rem",
            flex: "1", minWidth: "90px", textAlign: "center"
          }}>
            <div style={{ fontSize: "1rem", fontWeight: "700", color: s.color }}>{s.value}</div>
            <div style={{ fontSize: "0.7rem", color: "#718096", marginTop: "2px" }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* ── MAE explanation ── */}
      {stats.mae && (
        <div style={{
          background: "rgba(167,139,250,0.08)",
          border: "1px solid rgba(167,139,250,0.2)",
          borderRadius: "10px", padding: "0.6rem 1rem",
          marginBottom: "1.5rem", fontSize: "0.82rem", color: "#a0aec0"
        }}>
          📉 <strong style={{ color: "#a78bfa" }}>MAE {stats.mae}</strong> — the model's
          average prediction error is <strong style={{ color: "#a78bfa" }}>{stats.mae} {unit}</strong>.
          Lower is better.
        </div>
      )}

      {/* ── Chart ── */}
      <ResponsiveContainer width="100%" height={340}>
        <ComposedChart data={displayData} margin={{ top: 10, right: 20, left: 0, bottom: 20 }}>
          <defs>
            <linearGradient id="lineGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%"   stopColor="#a78bfa" />
              <stop offset="100%" stopColor="#60a5fa" />
            </linearGradient>
            <linearGradient id="ciGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%"   stopColor="#7c3aed" stopOpacity={0.25} />
              <stop offset="100%" stopColor="#7c3aed" stopOpacity={0.05} />
            </linearGradient>
          </defs>

          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />

          <XAxis dataKey="day" stroke="#4a5568"
            tick={{ fill: "#718096", fontSize: 10 }}
            angle={-30} textAnchor="end" height={55} />

          <YAxis stroke="#4a5568"
            tick={{ fill: "#718096", fontSize: 11 }}
            tickFormatter={cfg.yLabel} />

          <Tooltip content={<CustomTooltip type={type} unit={unit} />} />

          <Legend wrapperStyle={{ color: "#a0aec0", fontSize: "0.78rem" }} />

          <ReferenceLine y={avgVal} stroke="#fbbf24" strokeDasharray="4 4"
            label={{ value: "avg", fill: "#fbbf24", fontSize: 11 }} />

          {/* Confidence interval band */}
          {showCI && (
            <Area dataKey="upper" fill="url(#ciGrad)"
              stroke="#7c3aed" strokeWidth={0.5}
              strokeDasharray="4 3" dot={false}
              name="Upper CI" legendType="none" connectNulls />
          )}
          {showCI && (
            <Area dataKey="lower" fill="#0f0c29"
              stroke="#7c3aed" strokeWidth={0.5}
              strokeDasharray="4 3" dot={false}
              name="Lower CI" legendType="none" connectNulls />
          )}

          {/* Historical line */}
          {showHistory && (
            <Line dataKey="historical" stroke="#94a3b8"
              strokeWidth={2} dot={{ r: 3, fill: "#94a3b8" }}
              name="Historical" connectNulls strokeDasharray="5 3" />
          )}

          {/* Forecast line */}
          <Line dataKey="value" stroke="url(#lineGrad)"
            strokeWidth={3}
            dot={{ fill: "#a78bfa", r: 5, strokeWidth: 0 }}
            activeDot={{ r: 7, fill: "#60a5fa" }}
            name={`Forecast (${unit})`} connectNulls />

          {/* Scroll brush for zooming */}
          <Brush dataKey="day" height={20} stroke="#4a5568"
            fill="rgba(0,0,0,0.3)"
            travellerWidth={6}
            startIndex={Math.max(0, displayData.length - 20)} />
        </ComposedChart>
      </ResponsiveContainer>

      {/* ── Day cards ── */}
      {showTable && (
        <div style={{ marginTop: "2rem" }}>
          <h3 style={{ color: "#e2e8f0", fontSize: "1rem", marginBottom: "1rem" }}>
            🗓️ Day-by-Day Predictions
          </h3>
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(130px, 1fr))",
            gap: "0.8rem"
          }}>
            {forecastRows.map((d, i) => {
              const anomaly = isAnomaly(d.value);
              const icon    = cfg.getIcon(d.value, d.prev ? convert(d.prev) : null);
              const color   = cfg.getColor(d.value, d.prev ? convert(d.prev) : null);
              const lbl     = cfg.getLabel(d.value, d.prev ? convert(d.prev) : null);
              return (
                <div key={i} style={{
                  background: "rgba(0,0,0,0.35)",
                  border: anomaly
                    ? "2px solid #f87171"
                    : `1px solid ${color}40`,
                  borderRadius: "12px", padding: "1rem",
                  textAlign: "center", cursor: "default",
                  transition: "transform 0.2s",
                  position: "relative"
                }}
                  onMouseEnter={e => e.currentTarget.style.transform = "scale(1.05)"}
                  onMouseLeave={e => e.currentTarget.style.transform = "scale(1)"}
                >
                  {/* Anomaly badge */}
                  {anomaly && (
                    <div style={{
                      position: "absolute", top: "6px", right: "6px",
                      fontSize: "0.6rem", background: "#f871711a",
                      color: "#f87171", borderRadius: "4px",
                      padding: "1px 5px", fontWeight: "700"
                    }}>⚠️ Unusual</div>
                  )}

                  <div style={{ fontSize: "0.7rem", color: "#718096" }}>Day {i + 1}</div>
                  <div style={{ fontSize: "0.78rem", color: "#a0aec0", margin: "3px 0 6px" }}>{d.day}</div>
                  <div style={{ fontSize: "1.8rem", marginBottom: "4px" }}>{icon}</div>
                  <div style={{ fontSize: "1.2rem", fontWeight: "700", color }}>{d.value}</div>
                  <div style={{ fontSize: "0.68rem", color: "#718096" }}>{unit}</div>

                  {/* CI range */}
                  {showCI && d.lower != null && (
                    <div style={{
                      fontSize: "0.62rem", color: "#6ee7b7",
                      marginTop: "4px", opacity: 0.8
                    }}>{d.lower} – {d.upper}</div>
                  )}

                  <div style={{
                    fontSize: "0.68rem", marginTop: "4px",
                    color, opacity: 0.85, fontWeight: "600"
                  }}>{lbl}</div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <p style={{
        textAlign: "center", color: "#4a5568",
        fontSize: "0.75rem", marginTop: "1.5rem", marginBottom: 0
      }}>
        🔄 Auto-retrains every 6 hours · MAE = Mean Absolute Error (lower = more accurate)
      </p>
    </div>
  );
}