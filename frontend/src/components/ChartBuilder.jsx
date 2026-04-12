import { useState } from "react";

function ChartBuilder({ columns, onGenerate }) {
  const [chartType, setChartType] = useState("bar");
  const [x, setX] = useState("");
  const [y, setY] = useState("");

  return (
    <div className="card">
      <h3>Create Custom Chart</h3>

      <select onChange={(e) => setChartType(e.target.value)}>
        <option value="bar">Bar Chart</option>
        <option value="scatter">Scatter</option>
        <option value="box">Box Plot</option>
        <option value="line">Line</option>
      </select>

      <select onChange={(e) => setX(e.target.value)}>
        <option>Select X</option>
        {columns.map((col) => (
          <option key={col}>{col}</option>
        ))}
      </select>

      <select onChange={(e) => setY(e.target.value)}>
        <option>Select Y</option>
        {columns.map((col) => (
          <option key={col}>{col}</option>
        ))}
      </select>

      <button onClick={() => onGenerate({ chartType, x, y })}>
        Generate Chart
      </button>
    </div>
  );
}

export default ChartBuilder;