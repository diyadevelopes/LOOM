function EDADashboard({ edaSummary }) {
  if (!edaSummary) return null;

  const badgeStyle = (status) => {
    if (status === "high")
      return {
        background: "#dc2626",
        color: "white",
        padding: "6px 12px",
        borderRadius: "20px",
        fontSize: "12px",
        fontWeight: "500"
      };

    if (status === "medium")
      return {
        background: "#f59e0b",
        color: "black",
        padding: "6px 12px",
        borderRadius: "20px",
        fontSize: "12px",
        fontWeight: "500"
      };

    return {
      background: "#16a34a",
      color: "white",
      padding: "6px 12px",
      borderRadius: "20px",
      fontSize: "12px",
      fontWeight: "500"
    };
  };

  const getStabilityLevel = (score) => {
    if (score > 0.6) return "high";
    if (score > 0.3) return "medium";
    return "low";
  };

  const cardStyle = {
    background: "rgba(255,255,255,0.05)",
    padding: "24px",
    borderRadius: "14px",
    marginTop: "30px",
    border: "1px solid rgba(255,255,255,0.08)",
    backdropFilter: "blur(6px)"
  };

  const pillContainer = {
    display: "flex",
    flexWrap: "wrap",
    gap: "12px",
    marginTop: "10px"
  };

  const tableHeader = {
    background: "rgba(255,255,255,0.08)"
  };

  const thStyle = {
    padding: "10px",
    textAlign: "left"
  };

  const tdStyle = {
    padding: "8px"
  };

  return (
    <div style={{ marginTop: "60px" }}>
      <h2 style={{ marginBottom: "20px" }}>EDA Dashboard</h2>

      {/* ===================== */}
      {/* Dataset Risk Summary */}
      {/* ===================== */}

      <div style={cardStyle}>
        <h3>Dataset Risk Summary</h3>

        <div style={pillContainer}>
          {edaSummary.dataset_flags.has_high_missing && (
            <span style={badgeStyle("high")}>⚠ High Missing</span>
          )}

          {edaSummary.dataset_flags.has_high_skew && (
            <span style={badgeStyle("medium")}>⚠ High Skew</span>
          )}

          {edaSummary.dataset_flags.has_multicollinearity && (
            <span style={badgeStyle("medium")}>⚠ Multicollinearity</span>
          )}

          {edaSummary.dataset_flags.needs_scaling && (
            <span style={badgeStyle("medium")}>⚠ Needs Scaling</span>
          )}

          {edaSummary.dataset_flags.has_outliers && (
            <span style={badgeStyle("medium")}>⚠ Outliers</span>
          )}

          {!edaSummary.dataset_flags.has_high_missing &&
            !edaSummary.dataset_flags.has_high_skew &&
            !edaSummary.dataset_flags.has_multicollinearity &&
            !edaSummary.dataset_flags.needs_scaling &&
            !edaSummary.dataset_flags.has_outliers && (
              <span style={badgeStyle("low")}>✓ No Major Risks Detected</span>
            )}
        </div>
      </div>

      {/* ===================== */}
      {/* Dataset Overview */}
      {/* ===================== */}

      <div style={cardStyle}>
        <h3>Dataset Overview</h3>
        <p><strong>Rows:</strong> {edaSummary.n_rows}</p>
        <p><strong>Features:</strong> {edaSummary.n_features}</p>
        <p><strong>Numerical Ratio:</strong> {edaSummary.numerical_ratio}</p>
        <p><strong>Categorical Ratio:</strong> {edaSummary.categorical_ratio}</p>
      </div>

      {/* ===================== */}
      {/* Data Quality */}
      {/* ===================== */}

      <div style={cardStyle}>
        <h3>Data Quality</h3>

        <p>
          <strong>High Missing:</strong>{" "}
          {edaSummary.high_missing_columns.length > 0
            ? edaSummary.high_missing_columns.join(", ")
            : "None"}
        </p>

        <p>
          <strong>Moderate Missing:</strong>{" "}
          {edaSummary.moderate_missing_columns.length > 0
            ? edaSummary.moderate_missing_columns.join(", ")
            : "None"}
        </p>

        <p>
          <strong>Low Variance:</strong>{" "}
          {edaSummary.low_variance_columns.length > 0
            ? edaSummary.low_variance_columns.join(", ")
            : "None"}
        </p>
      </div>

      {/* ===================== */}
      {/* Distribution Signals */}
      {/* ===================== */}

      <div style={cardStyle}>
        <h3>Distribution Signals</h3>

        <p>
          <strong>High Skew Columns:</strong>{" "}
          {edaSummary.high_skew_columns.length > 0
            ? edaSummary.high_skew_columns.join(", ")
            : "None"}
        </p>

        <p>
          <strong>Needs Scaling:</strong>{" "}
          {edaSummary.dataset_flags.needs_scaling ? "Yes" : "No"}
        </p>
      </div>

      {/* ===================== */}
      {/* Correlation */}
      {/* ===================== */}

      <div style={cardStyle}>
        <h3>Correlation Signals</h3>

        <p>
          <strong>Multicollinearity Score:</strong>{" "}
          {edaSummary.multicollinearity_score}
        </p>

        {edaSummary.multicollinearity_pairs.length > 0 && (
          <ul>
            {edaSummary.multicollinearity_pairs.map((pair, index) => (
              <li key={index}>
                {pair.col1} ↔ {pair.col2} (corr: {pair.corr})
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* ===================== */}
      {/* Feature Stability */}
      {/* ===================== */}

      <div style={cardStyle}>
        <h3>Feature Stability Analysis</h3>

        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={tableHeader}>
              <th style={thStyle}>Feature</th>
              <th style={thStyle}>Stability Score</th>
              <th style={thStyle}>Risk Level</th>
            </tr>
          </thead>

          <tbody>
            {Object.entries(edaSummary.feature_stability).map(
              ([feature, score]) => {

                const level = getStabilityLevel(score);

                return (
                  <tr key={feature}>
                    <td style={tdStyle}>{feature}</td>
                    <td style={tdStyle}>{score}</td>
                    <td style={tdStyle}>
                      <span style={badgeStyle(level)}>
                        {level === "high"
                          ? "High Risk"
                          : level === "medium"
                          ? "Moderate"
                          : "Stable"}
                      </span>
                    </td>
                  </tr>
                );
              }
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default EDADashboard;