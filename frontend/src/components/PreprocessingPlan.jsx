function PreprocessingPlan({ plan }) {
  if (!plan) return null;

  return (
    <section className="section">
      <h2>Preprocessing strategy</h2>
      <p style={{ marginTop: "-0.25rem", marginBottom: "1rem" }}>
        Auto-generated steps you can align with your pipeline.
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
        <h3 className="card__title">Missing value imputation</h3>
        {Object.keys(plan.imputation).length > 0 ? (
          <ul className="insight-list">
            {Object.entries(plan.imputation).map(([col, info]) => (
              <li key={col}>
                <strong style={{ color: "var(--text)" }}>{col}</strong> — {info.method}{" "}
                <span style={{ color: "var(--text-dim)" }}>({info.reason})</span>
              </li>
            ))}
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
