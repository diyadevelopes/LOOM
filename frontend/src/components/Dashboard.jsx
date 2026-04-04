const CHART_TITLES = [
  "Target distribution",
  "Feature distribution",
  "Feature vs target",
  "Correlation heatmap",
];

function Dashboard({ charts, setCharts }) {
  return (
    <div className="dashboard">
      <div className="dashboard__inner">
        <header className="app__header" style={{ borderBottomColor: "var(--border-subtle)" }}>
          <h1 className="app__title" style={{ fontSize: "clamp(1.5rem, 3.5vw, 2rem)" }}>
            Visualization dashboard
          </h1>
          <p className="app__subtitle">
            Distributions, relationships, and correlation structure at a glance.
          </p>
        </header>

        <p className="dashboard__intro">
          These charts summarize patterns in your uploaded dataset. Use them alongside the EDA
          summary and preprocessing plan on the main screen.
        </p>

        <div className="dashboard__grid">
          {charts.map((img, index) => (
            <article key={index} className="chart-card">
              <h2 className="chart-card__title">
                {CHART_TITLES[index] ?? `Chart ${index + 1}`}
              </h2>
              <img
                src={`data:image/png;base64,${img}`}
                alt={CHART_TITLES[index] ?? `Chart ${index + 1}`}
                className="chart-card__img"
                loading="lazy"
              />
            </article>
          ))}
        </div>

        <div className="dashboard__back">
          <button type="button" className="btn btn--primary" onClick={() => setCharts(null)}>
            Back to analysis
          </button>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
