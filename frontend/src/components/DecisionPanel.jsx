import { useState, useEffect } from "react";
import axios from "axios";

function DecisionPanel({
  file,
  datasetDecision,
  setEdaSummary,
  setPreprocessingPlan,
  setCharts,
  setInsights,
  setDatasetQuality,
}) {
  const [target, setTarget] = useState("");
  const [task, setTask] = useState("");
  const [model, setModel] = useState("");
  const [confidence, setConfidence] = useState(null);
  const [reasons, setReasons] = useState([]);
  const [modelReasons, setModelReasons] = useState([]);
  const [secondaryModel, setSecondaryModel] = useState("");
  const [loading, setLoading] = useState(false);
  const [vizLoading, setVizLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (datasetDecision) {
      setTarget(datasetDecision.selected_target || "");
      setTask(datasetDecision.inferred_task || "");
      setModel(datasetDecision.model_family_recommendation?.primary || "");
      setSecondaryModel(datasetDecision.model_family_recommendation?.secondary || "");
      setModelReasons(datasetDecision.model_family_recommendation?.reasons || []);
      setConfidence(datasetDecision.target_confidence ?? null);
      setReasons(datasetDecision.target_reasons || []);
      setError(null);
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

    setConfidence(data.target_confidence ?? data.confidence ?? null);
    setReasons(data.target_reasons ?? data.reasons ?? []);
  };

  const handleTargetChange = async (e) => {
    const newTarget = e.target.value;
    setTarget(newTarget);
    try {
      setError(null);
      await recomputeDecision(newTarget, "");
    } catch (err) {
      console.error(err);
      setError("Could not update target. Check the API connection.");
    }
  };

  const handleTaskChange = async (e) => {
    const newTask = e.target.value;
    setTask(newTask);
    try {
      setError(null);
      await recomputeDecision(target, newTask);
    } catch (err) {
      console.error(err);
      setError("Could not update task type.");
    }
  };

  const runEda = async () => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("target_col", target);

    setLoading(true);
    setError(null);

    try {
      const edaResponse = await axios.post("http://127.0.0.1:8000/run-eda", formData);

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
    } catch (err) {
      console.error(err);
      setError(
        err.response?.data?.detail ||
          "EDA or preprocessing plan failed. Verify the backend and target column."
      );
    } finally {
      setLoading(false);
    }
  };

  const openDashboard = async () => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("target_col", target);

    setVizLoading(true);
    setError(null);

    try {
      const response = await axios.post(
        "http://127.0.0.1:8000/generate-dashboard",
        formData
      );
      setCharts(response.data.charts);
    } catch (err) {
      console.error(err);
      setError(
        err.response?.data?.detail ||
          "Could not generate charts. Is the API running?"
      );
    } finally {
      setVizLoading(false);
    }
  };

  const suggestedTargets = datasetDecision.target_candidates || [];
  const allColumns = datasetDecision.dataset_summary?.columns || [];

  return (
    <section className="section">
      <h2>Model decision</h2>
      <p style={{ marginTop: "-0.25rem", marginBottom: "1rem" }}>
        Adjust target and task; we keep recommendations in sync with your choices.
      </p>

      <div className="field">
        <label className="label" htmlFor="target-select">
          Target variable
        </label>
        <select
          id="target-select"
          className="select"
          value={target}
          onChange={handleTargetChange}
        >
          <optgroup label="Suggested targets">
            {suggestedTargets.map((col) => (
              <option key={col} value={col}>
                {col}
              </option>
            ))}
          </optgroup>
          {allColumns.length > 0 && (
            <optgroup label="All columns">
              {allColumns
                .filter((c) => !suggestedTargets.includes(c))
                .map((col) => (
                  <option key={col} value={col}>
                    {col}
                  </option>
                ))}
            </optgroup>
          )}
        </select>
      </div>

      {confidence != null && confidence !== "" && (
        <div className="card">
          <h3 className="card__title">Target rationale</h3>
          <p>
            <strong style={{ color: "var(--text)" }}>Confidence:</strong>{" "}
            {confidence}
          </p>
          {reasons.length > 0 && (
            <>
              <p style={{ marginTop: "0.75rem" }}>
                <strong style={{ color: "var(--text)" }}>Why this column?</strong>
              </p>
              <ul className="insight-list">
                {reasons.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}

      <div className="card">
        <h3 className="card__title">Model recommendation</h3>
        <p>
          <strong style={{ color: "var(--text)" }}>Primary:</strong> {model || "—"}
        </p>
        <p>
          <strong style={{ color: "var(--text)" }}>Secondary:</strong>{" "}
          {secondaryModel || "—"}
        </p>
        {modelReasons.length > 0 && (
          <>
            <p style={{ marginTop: "0.75rem" }}>
              <strong style={{ color: "var(--text)" }}>Reasoning</strong>
            </p>
            <ul className="insight-list">
              {modelReasons.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          </>
        )}
      </div>

      <div className="field">
        <label className="label" htmlFor="task-select">
          Task type
        </label>
        <select id="task-select" className="select" value={task} onChange={handleTaskChange}>
          <option value="binary_classification">Binary classification</option>
          <option value="multiclass_classification">Multiclass classification</option>
          <option value="regression">Regression</option>
          <option value="unsupervised">Unsupervised</option>
        </select>
      </div>

      {error && (
        <div className="alert alert--error" role="alert">
          {error}
        </div>
      )}

      <div className="btn-group">
        <button
          type="button"
          className="btn btn--primary"
          onClick={runEda}
          disabled={loading || vizLoading}
        >
          {loading ? "Running EDA…" : "Confirm & run EDA"}
        </button>
        <button
          type="button"
          className="btn btn--ghost"
          onClick={openDashboard}
          disabled={loading || vizLoading}
        >
          {vizLoading ? "Building charts…" : "Open visualizations"}
        </button>
      </div>
    </section>
  );
}

export default DecisionPanel;
