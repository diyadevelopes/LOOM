function PreprocessingPlan({ plan }) {
  if (!plan) return null;

  const cardStyle = {
    background: "rgba(255,255,255,0.05)",
    padding: "24px",
    borderRadius: "14px",
    marginTop: "30px",
    border: "1px solid rgba(255,255,255,0.08)",
    backdropFilter: "blur(6px)"
  };

  const listStyle = {
    marginTop: "10px",
    paddingLeft: "18px",
    lineHeight: "1.7"
  };

  const sectionTitle = {
    marginBottom: "10px"
  };

  return (
    <div style={{ marginTop: "60px" }}>
      <h2 style={{ marginBottom: "20px" }}>
        Auto-Generated Preprocessing Strategy
      </h2>

      {/* ===================== */}
      {/* Drop Columns */}
      {/* ===================== */}

      <div style={cardStyle}>
        <h3 style={sectionTitle}>Drop Columns</h3>

        {Object.keys(plan.drop_columns).length > 0 ? (
          <ul style={listStyle}>
            {Object.entries(plan.drop_columns).map(([col, info]) => (
              <li key={col}>
                <strong>{col}</strong> → {info.reason}
              </li>
            ))}
          </ul>
        ) : (
          <p>No columns need to be dropped.</p>
        )}
      </div>

      {/* ===================== */}
      {/* Missing Value Handling */}
      {/* ===================== */}

      <div style={cardStyle}>
        <h3 style={sectionTitle}>Missing Value Imputation</h3>

        {Object.keys(plan.imputation).length > 0 ? (
          <ul style={listStyle}>
            {Object.entries(plan.imputation).map(([col, info]) => (
              <li key={col}>
                <strong>{col}</strong> → {info.method} ({info.reason})
              </li>
            ))}
          </ul>
        ) : (
          <p>No imputation required.</p>
        )}
      </div>

      {/* ===================== */}
      {/* Encoding */}
      {/* ===================== */}

      <div style={cardStyle}>
        <h3 style={sectionTitle}>Categorical Encoding</h3>

        {Object.keys(plan.encoding).length > 0 ? (
          <ul style={listStyle}>
            {Object.entries(plan.encoding).map(([col, info]) => (
              <li key={col}>
                <strong>{col}</strong> → {info.method} ({info.reason})
              </li>
            ))}
          </ul>
        ) : (
          <p>No categorical encoding required.</p>
        )}
      </div>

      {/* ===================== */}
      {/* Scaling */}
      {/* ===================== */}

      {plan.scaling && (
        <div style={cardStyle}>
          <h3 style={sectionTitle}>Feature Scaling</h3>

          <ul style={listStyle}>
            <li>
              <strong>{plan.scaling.method}</strong> → {plan.scaling.reason}
            </li>
          </ul>
        </div>
      )}

      {/* ===================== */}
      {/* Feature Selection */}
      {/* ===================== */}

      {plan.feature_selection && (
        <div style={cardStyle}>
          <h3 style={sectionTitle}>Feature Selection</h3>

          <ul style={listStyle}>
            <li>
              <strong>{plan.feature_selection.method}</strong> →{" "}
              {plan.feature_selection.reason}
            </li>
          </ul>
        </div>
      )}

      {/* ===================== */}
      {/* Outlier Handling */}
      {/* ===================== */}

      {plan.outlier_handling && (
        <div style={cardStyle}>
          <h3 style={sectionTitle}>Outlier Handling</h3>

          <ul style={listStyle}>
            <li>
              <strong>{plan.outlier_handling.method}</strong> →{" "}
              {plan.outlier_handling.reason}
            </li>
          </ul>
        </div>
      )}
    </div>
  );
}

export default PreprocessingPlan;