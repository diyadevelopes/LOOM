import { useState, useEffect } from "react";
import axios from "axios";

function DecisionPanel({
  file,
  datasetDecision,
  setEdaSummary,
  setPreprocessingPlan,
  setCharts,
  setInsights,
  setDatasetQuality
}) {
  const [target, setTarget] = useState("");
  const [task, setTask] = useState("");
  const [model, setModel] = useState("");
  const [confidence, setConfidence] = useState(null);
  const [reasons, setReasons] = useState([]);
  const [modelReasons, setModelReasons] = useState([]);
  const [secondaryModel, setSecondaryModel] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (datasetDecision) {
      setTarget(datasetDecision.selected_target || "");
      setTask(datasetDecision.inferred_task || "");
      setModel(datasetDecision.model_family_recommendation?.primary || "");
      setSecondaryModel(datasetDecision.model_family_recommendation?.secondary || "");
      setModelReasons(datasetDecision.model_family_recommendation?.reasons || []);
      setConfidence(datasetDecision.target_confidence || null);
      setReasons(datasetDecision.target_reasons || []);
    }
  }, [datasetDecision]);

  if (!datasetDecision) return null;

  const recomputeDecision = async (targetValue, taskValue) => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("target_col", targetValue);
    formData.append("task_type", taskValue || "");

    const response = await axios.post(
      "http://127.0.0.1:8000/recompute-decision",
      formData
    );

    const data = response.data;

    if (data.inferred_task) setTask(data.inferred_task);

    if (data.model_family_recommendation?.primary) {
      setModel(data.model_family_recommendation.primary);
      setSecondaryModel(data.model_family_recommendation.secondary);
      setModelReasons(data.model_family_recommendation.reasons || []);
    }

    setConfidence(data.confidence);
    setReasons(data.reasons || []);
  };

  const handleTargetChange = async (e) => {
    const newTarget = e.target.value;
    setTarget(newTarget);
    await recomputeDecision(newTarget, "");
  };

  const handleTaskChange = async (e) => {
    const newTask = e.target.value;
    setTask(newTask);
    await recomputeDecision(target, newTask);
  };

  const runEda = async () => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("target_col", target);

    setLoading(true);

    try {
      const edaResponse = await axios.post(
        "http://127.0.0.1:8000/run-eda",
        formData
      );

      setEdaSummary(edaResponse.data.eda_summary);
      setInsights(edaResponse.data.insights);
      setDatasetQuality(edaResponse.data.dataset_quality);

      formData.append("task_type", task);
      formData.append("model_family", model);

      const planResponse = await axios.post(
        "http://127.0.0.1:8000/generate-preprocessing-plan",
        formData
      );

      setPreprocessingPlan(planResponse.data);
    } catch (error) {
      console.error(error);
      alert("Error running EDA.");
    } finally {
      setLoading(false);
    }
  };

  const openDashboard = async () => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("target_col", target);

    try {
      const response = await axios.post(
        "http://127.0.0.1:8000/generate-dashboard",
        formData
      );

      setCharts(response.data);
    } catch (error) {
      console.error(error);
      alert("Error loading interactive dashboard.");
    }
  };

  const cardStyle = {
    marginTop: "20px",
    padding: "18px",
    borderRadius: "10px",
    background: "#1f2937",
    color: "white"
  };

  const buttonStyle = {
    padding: "12px 18px",
    borderRadius: "10px",
    border: "none",
    background: "#2563eb",
    color: "white",
    fontWeight: "600",
    cursor: "pointer",
    marginRight: "12px"
  };

  const secondaryButtonStyle = {
    ...buttonStyle,
    background: "#374151"
  };

  const suggestedTargets = datasetDecision.target_candidates || [];
  const allColumns = datasetDecision.dataset_summary?.columns || [];

  return (
    <div style={{ marginTop: "40px" }}>
      <h2>Model Decision (Human-in-the-Loop)</h2>

      <label>Target Variable</label>
      <br />

      <select value={target} onChange={handleTargetChange}>
        <optgroup label="AI Suggested Targets">
          {suggestedTargets.map((col) => (
            <option key={col} value={col}>{col}</option>
          ))}
        </optgroup>

        {allColumns.length > 0 && (
          <optgroup label="All Columns">
            {allColumns
              .filter((c) => !suggestedTargets.includes(c))
              .map((col) => (
                <option key={col} value={col}>{col}</option>
              ))}
          </optgroup>
        )}
      </select>

      {confidence && (
        <div style={cardStyle}>
          <strong>AI Confidence:</strong> {confidence}

          {reasons.length > 0 && (
            <>
              <p style={{ marginTop: "8px" }}><strong>Why this column?</strong></p>
              <ul>
                {reasons.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}

      <div style={cardStyle}>
        <h3>Model Recommendation</h3>

        <p><strong>Primary:</strong> {model}</p>
        <p><strong>Secondary:</strong> {secondaryModel}</p>

        {modelReasons.length > 0 && (
          <>
            <p><strong>Reason:</strong></p>
            <ul>
              {modelReasons.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          </>
        )}
      </div>

      <br />

      <label>Task Type</label>
      <br />

      <select value={task} onChange={handleTaskChange}>
        <option value="binary_classification">Binary Classification</option>
        <option value="multiclass_classification">Multiclass Classification</option>
        <option value="regression">Regression</option>
        <option value="unsupervised">Unsupervised</option>
      </select>

      <br /><br />

      <button style={buttonStyle} onClick={runEda}>
        {loading ? "Running..." : "Confirm & Run EDA"}
      </button>

      <button style={secondaryButtonStyle} onClick={openDashboard}>
        Visualize
      </button>
    </div>
  );
}

export default DecisionPanel;