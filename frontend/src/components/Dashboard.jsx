import React from "react";

function Dashboard({ charts, setCharts }) {

  const chartTitles = [
    "Target Distribution",
    "Feature Distribution",
    "Feature vs Target",
    "Correlation Heatmap"
  ];

  const pageStyle = {
    minHeight: "100vh",
    padding: "60px 80px",
    background: "linear-gradient(135deg, #0f172a, #111827)",
    color: "white",
    fontFamily: "system-ui"
  };

  const headerStyle = {
    fontSize: "38px",
    fontWeight: "800",
    marginBottom: "10px"
  };

  const subtitleStyle = {
    opacity: 0.7,
    marginBottom: "40px"
  };

  const insightCard = {
    background: "rgba(255,255,255,0.05)",
    padding: "20px",
    borderRadius: "12px",
    border: "1px solid rgba(255,255,255,0.08)",
    marginBottom: "40px"
  };

  const gridStyle = {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(380px, 1fr))",
    gap: "30px"
  };

  const cardStyle = {
    background: "rgba(255,255,255,0.05)",
    padding: "20px",
    borderRadius: "16px",
    border: "1px solid rgba(255,255,255,0.08)",
    boxShadow: "0 10px 25px rgba(0,0,0,0.3)"
  };

  const titleStyle = {
    fontSize: "18px",
    fontWeight: "600",
    marginBottom: "10px"
  };

  const imgStyle = {
    width: "100%",
    borderRadius: "10px"
  };

  const buttonStyle = {
    marginTop: "60px",
    padding: "12px 20px",
    borderRadius: "10px",
    border: "none",
    background: "#2563eb",
    color: "white",
    fontWeight: "600",
    cursor: "pointer"
  };

  return (
    <div style={pageStyle}>

      <div style={headerStyle}>Dataset Visualization Dashboard</div>

      <div style={subtitleStyle}>
        Visual exploration of dataset structure and feature relationships.
      </div>

      <div style={insightCard}>
        These charts provide a quick overview of distribution patterns,
        feature interactions, and potential correlations within the dataset.
      </div>

      <div style={gridStyle}>
        {charts.map((img, index) => (
          <div key={index} style={cardStyle}>

            <div style={titleStyle}>
              {chartTitles[index] || `Chart ${index+1}`}
            </div>

            <img
              src={`data:image/png;base64,${img}`}
              alt="chart"
              style={imgStyle}
            />

          </div>
        ))}
      </div>

      <button
        style={buttonStyle}
        onClick={() => setCharts(null)}
      >
        Return to Analysis
      </button>

    </div>
  );
}

export default Dashboard;