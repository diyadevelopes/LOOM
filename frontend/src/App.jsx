import { useState } from "react";
import UploadSection from "./components/UploadSection";
import DecisionPanel from "./components/DecisionPanel";
import EDADashboard from "./components/EDADashboard";
import PreprocessingPlan from "./components/PreprocessingPlan";
import Dashboard from "./components/Dashboard";

function App() {

  const [file, setFile] = useState(null);
  const [datasetDecision, setDatasetDecision] = useState(null);
  const [edaSummary, setEdaSummary] = useState(null);
  const [preprocessingPlan, setPreprocessingPlan] = useState(null);
  const [charts, setCharts] = useState(null);
  const [insights, setInsights] = useState(null);
  const [datasetQuality, setDatasetQuality] = useState(null);

  const containerStyle = {
    minHeight: "100vh",
    padding: "60px 80px",
    background: "linear-gradient(135deg, #0f172a, #111827)",
    color: "white",
    fontFamily: "system-ui"
  };

  const gridStyle = {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "30px",
    marginTop: "40px"
  };

  const cardStyle = {
    background: "rgba(255,255,255,0.05)",
    padding: "20px",
    borderRadius: "12px",
    border: "1px solid rgba(255,255,255,0.08)"
  };

  if (charts) {
    return <Dashboard charts={charts} setCharts={setCharts} />;
  }

  return (
    <div style={containerStyle}>

      <h1 style={{fontSize:"36px", marginBottom:"20px"}}>
        TADAA — Data to Decisions
      </h1>

      {/* Upload + Decision */}
      <UploadSection
        setFile={setFile}
        setDatasetDecision={setDatasetDecision}
      />

      <DecisionPanel
        file={file}
        datasetDecision={datasetDecision}
        setEdaSummary={setEdaSummary}
        setPreprocessingPlan={setPreprocessingPlan}
        setCharts={setCharts}
        setInsights={setInsights}
        setDatasetQuality={setDatasetQuality}
      />

      {/* GRID DASHBOARD */}
      <div style={gridStyle}>

        {/* LEFT COLUMN */}

        <div>

          {edaSummary && (
            <EDADashboard edaSummary={edaSummary} />
          )}

          {preprocessingPlan && (
            <PreprocessingPlan plan={preprocessingPlan} />
          )}

        </div>

        {/* RIGHT COLUMN */}

        <div>

          {datasetQuality && (
            <div style={cardStyle}>
              <h3>Dataset Quality Score</h3>
              <h1 style={{fontSize:"48px", marginTop:"10px"}}>
                {datasetQuality.quality_score} / 100
              </h1>
            </div>
          )}

          {insights && (
            <div style={{...cardStyle, marginTop:"20px"}}>
              <h3>Dataset Insights</h3>
              <ul>
                {insights.map((insight, i) => (
                  <li key={i}>{insight}</li>
                ))}
              </ul>
            </div>
          )}

        </div>

      </div>

    </div>
  );
}

export default App;