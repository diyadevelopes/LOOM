import { useMemo, useState } from "react";

function ChartBuilder({ columns, onGenerate }) {
  const [chartType, setChartType] = useState("bar");
  const [x, setX] = useState("");
  const [y, setY] = useState("");
  const [group, setGroup] = useState("");
  const [agg, setAgg] = useState("none");

  const numericGuess = useMemo(() => {
    return columns; // you can improve later with backend metadata
  }, [columns]);

  return (
    <div className="card">
      <h3>Create Custom Chart</h3>

      {/* chart type */}
      <select value={chartType} onChange={(e) => setChartType(e.target.value)}>
        <option value="bar">Bar</option>
        <option value="scatter">Scatter</option>
        <option value="line">Line</option>
        <option value="box">Box</option>
      </select>

      {/* X axis */}
      <select value={x} onChange={(e) => setX(e.target.value)}>
        <option value="">Select X</option>
        {columns.map((col) => (
          <option key={col} value={col}>{col}</option>
        ))}
      </select>

      {/* Y axis */}
      {(chartType !== "box") && (
        <select value={y} onChange={(e) => setY(e.target.value)}>
          <option value="">Select Y</option>
          {columns.map((col) => (
            <option key={col} value={col}>{col}</option>
          ))}
        </select>
      )}

      {/* aggregation (this is the missing brain) */}
      {(chartType === "bar" || chartType === "line") && (
        <select value={agg} onChange={(e) => setAgg(e.target.value)}>
          <option value="none">No Aggregation</option>
          <option value="count">Count</option>
          <option value="sum">Sum</option>
          <option value="avg">Average</option>
        </select>
      )}

      {/* grouping */}
      <select value={group} onChange={(e) => setGroup(e.target.value)}>
        <option value="">No Grouping</option>
        {columns.map((col) => (
          <option key={col} value={col}>{col}</option>
        ))}
      </select>

      <button
        onClick={() =>
          onGenerate({
            chartType,
            x,
            y,
            group: group || null,
            agg,
          })
        }
      >
        Generate Chart
      </button>
    </div>
  );
}

export default ChartBuilder;