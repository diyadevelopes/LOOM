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

  if (charts) {
    return <Dashboard charts={charts} setCharts={setCharts} />;
  }

  return (
    <div className="app">
      <div className="app__inner">
        <header className="app__header">
          <h1 className="app__title">TADAA</h1>
          <p className="app__subtitle">
            Upload a dataset, review model suggestions, and explore EDA with a
            clear path from raw data to decisions.
          </p>
        </header>

        <UploadSection setFile={setFile} setDatasetDecision={setDatasetDecision} />

        <DecisionPanel
          file={file}
          datasetDecision={datasetDecision}
          setEdaSummary={setEdaSummary}
          setPreprocessingPlan={setPreprocessingPlan}
          setCharts={setCharts}
          setInsights={setInsights}
          setDatasetQuality={setDatasetQuality}
        />

        <div className="app__grid">
          <div>
            {edaSummary && <EDADashboard edaSummary={edaSummary} />}
            {preprocessingPlan && <PreprocessingPlan plan={preprocessingPlan} />}
          </div>

          <div>
            {datasetQuality && (
              <div className="card section">
                <h3 className="card__title">Dataset quality score</h3>
                <p className="metric-value">
                  {datasetQuality.quality_score}
                  <span className="metric-suffix"> / 100</span>
                </p>
              </div>
            )}

            {insights && (
              <div className="card section">
                <h3 className="card__title">Dataset insights</h3>
                <ul className="insight-list">
                  {insights.map((insight, i) => (
                    <li key={i}>{insight}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
