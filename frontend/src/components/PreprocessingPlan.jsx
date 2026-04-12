import { useCallback, useEffect, useState } from "react";
import { useAnalysis } from "../context/AnalysisContext";
import { useAuth } from "../context/AuthContext";
import { api } from "../api/client";

const METHOD_LABELS = {
  median: "Median",
  mean: "Mean",
  knn: "k-NN imputation",
  constant: "Constant fill",
  most_frequent: "Mode (most frequent)",
};

function labelMethod(m) {
  return METHOD_LABELS[m] || m;
}

function PreprocessingPlan({ plan }) {
  const { file, pipelineParams, setPreprocessingPlan } = useAnalysis();
  const { logActivity } = useAuth();
  const [busyCol, setBusyCol] = useState(null);
  const [planError, setPlanError] = useState(null);

  const refreshPlan = useCallback(
    async (imputationOverrides) => {
      if (!file || !pipelineParams?.target) return;

      const formData = new FormData();
      formData.append("file", file);
      formData.append("target_col", pipelineParams.target);
      formData.append("task_type", pipelineParams.task || "");
      formData.append("model_family", pipelineParams.model || "");
      formData.append("imputation_overrides", JSON.stringify(imputationOverrides || {}));

      const res = await api.post("/generate-preprocessing-plan", formData);
      setPreprocessingPlan(res.data);
    },
    [file, pipelineParams, setPreprocessingPlan]
  );

  useEffect(() => {
    setPlanError(null);
  }, [plan]);

  if (!plan) return null;

  const imputationEntries = Object.entries(plan.imputation || {});

  const handleImputationChange = async (col, method) => {
    const next = {};
    Object.entries(plan.imputation || {}).forEach(([c, info]) => {
      const effective = c === col ? method : info.method;
      if (effective !== info.recommended_method) {
        next[c] = effective;
      }
    });

    setBusyCol(col);
    setPlanError(null);
    try {
      await refreshPlan(next);
      void logActivity("imputation_customized", { column: col, method });
    } catch (e) {
      console.error(e);
      setPlanError("Could not update the plan. Check the API.");
    } finally {
      setBusyCol(null);
    }
  };

  const resetAllImputation = async () => {
    setBusyCol("__all__");
    setPlanError(null);
    try {
      await refreshPlan({});
      void logActivity("imputation_customized", { reset_all: true });
    } catch (e) {
      console.error(e);
      setPlanError("Could not reset imputation.");
    } finally {
      setBusyCol(null);
    }
  };

  return (
    <section className="section">
      <h2>Preprocessing strategy</h2>
      <p style={{ marginTop: "-0.25rem", marginBottom: "1rem" }}>
        Auto-generated steps; imputation uses skew, outliers, and missingness. Override any column
        below — the recommended method stays visible.
      </p>

      <div className="card">
        <h3 className="card__title">Drop columns</h3>
        {Object.keys(plan.drop_columns).length > 0 ? (
          <ul className="insight-list">
            {Object.entries(plan.drop_columns).map(([col, info]) => (
              <li key={col}>
                <strong style={{ color: "var(--text)" }}>{col}</strong> — {info.reason}
              </li>
            ))}
          </ul>
        ) : (
          <p>No columns marked for dropping.</p>
        )}
      </div>

      <div className="card">
        <div className="imputation-head">
          <h3 className="card__title">Missing value imputation</h3>
          {imputationEntries.length > 0 && (
            <button
              type="button"
              className="btn btn--ghost btn--small"
              disabled={busyCol != null}
              onClick={resetAllImputation}
            >
              Reset all to recommended
            </button>
          )}
        </div>
        {planError && (
          <div className="alert alert--error" role="alert">
            {planError}
          </div>
        )}
        {imputationEntries.length > 0 ? (
          <ul className="imputation-list">
            {imputationEntries.map(([col, info]) => {
              const rec = info.recommended_method || info.method;
              const alts = info.alternatives || [rec];
              const options = [...new Set([rec, ...alts])];
              const isOverride = info.user_override || info.method !== rec;

              return (
                <li key={col} className="imputation-row">
                  <div className="imputation-row__col">
                    <span className="imputation-row__name">{col}</span>
                    {isOverride && (
                      <span className="imputation-row__badge">Custom</span>
                    )}
                  </div>
                  <div className="imputation-row__control">
                    <label className="visually-hidden" htmlFor={`imp-${col}`}>
                      Imputation for {col}
                    </label>
                    <select
                      id={`imp-${col}`}
                      className="select select--compact"
                      value={info.method}
                      disabled={busyCol != null}
                      onChange={(e) => handleImputationChange(col, e.target.value)}
                    >
                      {options.map((m) => (
                        <option key={m} value={m}>
                          {m === rec ? `${labelMethod(m)} (recommended)` : labelMethod(m)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <p className="imputation-row__reason">{info.reason}</p>
                  {info.override_note && (
                    <p className="imputation-row__note">{info.override_note}</p>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <p>No imputation required.</p>
        )}
      </div>

      <div className="card">
        <h3 className="card__title">Categorical encoding</h3>
        {Object.keys(plan.encoding).length > 0 ? (
          <ul className="insight-list">
            {Object.entries(plan.encoding).map(([col, info]) => (
              <li key={col}>
                <strong style={{ color: "var(--text)" }}>{col}</strong> — {info.method}{" "}
                <span style={{ color: "var(--text-dim)" }}>({info.reason})</span>
              </li>
            ))}
          </ul>
        ) : (
          <p>No categorical encoding required.</p>
        )}
      </div>

      {plan.scaling && (
        <div className="card">
          <h3 className="card__title">Feature scaling</h3>
          <ul className="insight-list">
            <li>
              <strong style={{ color: "var(--text)" }}>{plan.scaling.method}</strong> —{" "}
              {plan.scaling.reason}
            </li>
          </ul>
        </div>
      )}

      {plan.feature_selection && (
        <div className="card">
          <h3 className="card__title">Feature selection</h3>
          <ul className="insight-list">
            <li>
              <strong style={{ color: "var(--text)" }}>
                {plan.feature_selection.method}
              </strong>{" "}
              — {plan.feature_selection.reason}
            </li>
          </ul>
        </div>
      )}

      {plan.outlier_handling && (
        <div className="card">
          <h3 className="card__title">Outlier handling</h3>
          <ul className="insight-list">
            <li>
              <strong style={{ color: "var(--text)" }}>
                {plan.outlier_handling.method}
              </strong>{" "}
              — {plan.outlier_handling.reason}
            </li>
          </ul>
        </div>
      )}
    </section>
  );
}

export default PreprocessingPlan;
