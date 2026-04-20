import React, { useEffect, useMemo, useState } from "react";
import Plot from "react-plotly.js";

function Dashboard({ charts, setCharts }) {
  const rows = charts?.preview_rows || [];
  const numericColumns = charts?.numeric_columns || [];
  const categoricalColumns = charts?.categorical_columns || [];
  const allColumns = charts?.all_columns || [];
  const targetColumn = charts?.target_column || "";
  const correlationMatrix = charts?.correlation_matrix || {};

  const chartOptions = [
    { value: "histogram", label: "Histogram" },
    { value: "box", label: "Box Plot" },
    { value: "bar", label: "Categorical Bar Chart" },
    { value: "scatter", label: "Scatter Plot" },
    { value: "grouped_box", label: "Grouped Box Plot" },
    { value: "grouped_bar", label: "Grouped Bar Chart" },
    { value: "heatmap", label: "Correlation Heatmap" },
    { value: "feature_target", label: "Feature vs Target" }
  ];

  const [chartType, setChartType] = useState("histogram");
  const [primaryFeature, setPrimaryFeature] = useState("");
  const [secondaryFeature, setSecondaryFeature] = useState("");
  const [groupFeature, setGroupFeature] = useState("");

  const pageStyle = {
    minHeight: "100vh",
    padding: "60px 80px",
    background: "linear-gradient(135deg, #0f172a, #111827)",
    color: "white",
    fontFamily: "system-ui"
  };

  const headerStyle = {
    fontSize: "42px",
    fontWeight: "800",
    marginBottom: "10px"
  };

  const subtitleStyle = {
    opacity: 0.75,
    marginBottom: "28px",
    fontSize: "18px"
  };

  const cardStyle = {
    background: "rgba(255,255,255,0.05)",
    padding: "24px",
    borderRadius: "16px",
    border: "1px solid rgba(255,255,255,0.08)",
    boxShadow: "0 10px 25px rgba(0,0,0,0.25)",
    marginBottom: "30px"
  };

  const controlsGrid = {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: "18px",
    marginTop: "18px"
  };

  const labelStyle = {
    fontSize: "14px",
    marginBottom: "8px",
    display: "block",
    opacity: 0.85
  };

  const selectStyle = {
    width: "100%",
    padding: "12px 14px",
    borderRadius: "10px",
    border: "1px solid rgba(255,255,255,0.15)",
    background: "#111827",
    color: "white",
    outline: "none"
  };

  const actionRow = {
    display: "flex",
    gap: "14px",
    marginTop: "18px",
    flexWrap: "wrap"
  };

  const buttonStyle = {
    padding: "12px 20px",
    borderRadius: "10px",
    border: "none",
    background: "#2563eb",
    color: "white",
    fontWeight: "600",
    cursor: "pointer"
  };

  const secondaryButtonStyle = {
    ...buttonStyle,
    background: "#374151"
  };

  const helperStyle = {
    marginTop: "12px",
    opacity: 0.8,
    lineHeight: "1.6"
  };

  const statGrid = {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
    gap: "16px",
    marginBottom: "28px"
  };

  const statCard = {
    background: "rgba(255,255,255,0.05)",
    padding: "18px",
    borderRadius: "14px",
    border: "1px solid rgba(255,255,255,0.08)"
  };

  const plotLayoutBase = {
    paper_bgcolor: "#111827",
    plot_bgcolor: "#111827",
    font: { color: "white" },
    margin: { l: 60, r: 30, t: 50, b: 60 },
    uirevision: "tadaa-v2"
  };

  const getColumnValues = (column) => {
    return rows.map((row) => row[column]);
  };

  const getNumericValues = (column) => {
    return rows
      .map((row) => row[column])
      .filter((v) => v !== null && v !== undefined && v !== "")
      .map((v) => Number(v))
      .filter((v) => !Number.isNaN(v));
  };

  const countCategories = (column) => {
    const counts = {};
    rows.forEach((row) => {
      const value =
        row[column] === null || row[column] === undefined || row[column] === ""
          ? "Missing"
          : String(row[column]);

      counts[value] = (counts[value] || 0) + 1;
    });

    return counts;
  };

  const countGroupedCategories = (xCol, groupCol) => {
    const xValues = new Set();
    const groupValues = new Set();

    rows.forEach((row) => {
      const xVal =
        row[xCol] === null || row[xCol] === undefined || row[xCol] === ""
          ? "Missing"
          : String(row[xCol]);

      const gVal =
        row[groupCol] === null || row[groupCol] === undefined || row[groupCol] === ""
          ? "Missing"
          : String(row[groupCol]);

      xValues.add(xVal);
      groupValues.add(gVal);
    });

    const xArray = Array.from(xValues);
    const groupArray = Array.from(groupValues);

    const traces = groupArray.map((group) => {
      const y = xArray.map((x) => {
        return rows.filter((row) => {
          const rowX =
            row[xCol] === null || row[xCol] === undefined || row[xCol] === ""
              ? "Missing"
              : String(row[xCol]);

          const rowG =
            row[groupCol] === null || row[groupCol] === undefined || row[groupCol] === ""
              ? "Missing"
              : String(row[groupCol]);

          return rowX === x && rowG === group;
        }).length;
      });

      return {
        type: "bar",
        x: xArray,
        y,
        name: group
      };
    });

    return traces;
  };

  const featureTypeMap = useMemo(() => {
    const map = {};
    numericColumns.forEach((col) => {
      map[col] = "numeric";
    });
    categoricalColumns.forEach((col) => {
      map[col] = "categorical";
    });
    return map;
  }, [numericColumns, categoricalColumns]);

  const primaryOptions = useMemo(() => {
    switch (chartType) {
      case "histogram":
      case "box":
        return numericColumns;
      case "bar":
        return categoricalColumns;
      case "scatter":
        return numericColumns;
      case "grouped_box":
        return categoricalColumns;
      case "grouped_bar":
        return categoricalColumns;
      case "feature_target":
        return allColumns.filter((col) => col !== targetColumn);
      case "heatmap":
        return [];
      default:
        return allColumns;
    }
  }, [chartType, numericColumns, categoricalColumns, allColumns, targetColumn]);

  const secondaryOptions = useMemo(() => {
    switch (chartType) {
      case "scatter":
        return numericColumns.filter((col) => col !== primaryFeature);
      case "grouped_box":
        return numericColumns;
      case "grouped_bar":
        return categoricalColumns.filter((col) => col !== primaryFeature);
      default:
        return [];
    }
  }, [chartType, numericColumns, categoricalColumns, primaryFeature]);

  const groupOptions = useMemo(() => {
    return categoricalColumns.filter((col) => col !== primaryFeature && col !== secondaryFeature);
  }, [categoricalColumns, primaryFeature, secondaryFeature]);

  useEffect(() => {
    if (chartType === "histogram" || chartType === "box") {
      setPrimaryFeature(numericColumns[0] || "");
      setSecondaryFeature("");
      setGroupFeature("");
    } else if (chartType === "bar") {
      setPrimaryFeature(categoricalColumns[0] || "");
      setSecondaryFeature("");
      setGroupFeature("");
    } else if (chartType === "scatter") {
      setPrimaryFeature(numericColumns[0] || "");
      setSecondaryFeature(numericColumns[1] || numericColumns[0] || "");
      setGroupFeature(targetColumn && categoricalColumns.includes(targetColumn) ? targetColumn : "");
    } else if (chartType === "grouped_box") {
      setPrimaryFeature(categoricalColumns[0] || "");
      setSecondaryFeature(numericColumns[0] || "");
      setGroupFeature("");
    } else if (chartType === "grouped_bar") {
      setPrimaryFeature(categoricalColumns[0] || "");
      setSecondaryFeature(categoricalColumns[1] || categoricalColumns[0] || "");
      setGroupFeature("");
    } else if (chartType === "feature_target") {
      const defaultFeature =
        allColumns.find((col) => col !== targetColumn) || "";
      setPrimaryFeature(defaultFeature);
      setSecondaryFeature("");
      setGroupFeature("");
    } else if (chartType === "heatmap") {
      setPrimaryFeature("");
      setSecondaryFeature("");
      setGroupFeature("");
    }
  }, [chartType, numericColumns, categoricalColumns, allColumns, targetColumn]);

  const renderFeatureTargetChart = () => {
    if (!targetColumn) {
      return <p style={helperStyle}>No target column selected.</p>;
    }

    const featureType = featureTypeMap[primaryFeature];
    const targetType = featureTypeMap[targetColumn];

    if (!primaryFeature || !featureType || !targetType) {
      return <p style={helperStyle}>Please select a valid feature.</p>;
    }

    if (featureType === "numeric" && targetType === "numeric") {
      return (
        <Plot
          data={[
            {
              x: getNumericValues(primaryFeature),
              y: getNumericValues(targetColumn),
              type: "scatter",
              mode: "markers",
              marker: { size: 9 }
            }
          ]}
          layout={{
            ...plotLayoutBase,
            title: `${primaryFeature} vs ${targetColumn}`,
            xaxis: { title: primaryFeature },
            yaxis: { title: targetColumn }
          }}
          style={{ width: "100%", height: "520px" }}
          useResizeHandler
        />
      );
    }

    if (featureType === "numeric" && targetType === "categorical") {
      const targetValues = Array.from(
        new Set(
          rows.map((row) =>
            row[targetColumn] === null || row[targetColumn] === undefined || row[targetColumn] === ""
              ? "Missing"
              : String(row[targetColumn])
          )
        )
      );

      const traces = targetValues.map((targetVal) => ({
        y: rows
          .filter((row) => {
            const val =
              row[targetColumn] === null || row[targetColumn] === undefined || row[targetColumn] === ""
                ? "Missing"
                : String(row[targetColumn]);
            return val === targetVal;
          })
          .map((row) => Number(row[primaryFeature]))
          .filter((v) => !Number.isNaN(v)),
        type: "box",
        name: targetVal
      }));

      return (
        <Plot
          data={traces}
          layout={{
            ...plotLayoutBase,
            title: `${primaryFeature} by ${targetColumn}`,
            yaxis: { title: primaryFeature },
            xaxis: { title: targetColumn }
          }}
          style={{ width: "100%", height: "520px" }}
          useResizeHandler
        />
      );
    }

    if (featureType === "categorical" && targetType === "numeric") {
      const categoryValues = Array.from(
        new Set(
          rows.map((row) =>
            row[primaryFeature] === null || row[primaryFeature] === undefined || row[primaryFeature] === ""
              ? "Missing"
              : String(row[primaryFeature])
          )
        )
      );

      const traces = categoryValues.map((catVal) => ({
        y: rows
          .filter((row) => {
            const val =
              row[primaryFeature] === null || row[primaryFeature] === undefined || row[primaryFeature] === ""
                ? "Missing"
                : String(row[primaryFeature]);
            return val === catVal;
          })
          .map((row) => Number(row[targetColumn]))
          .filter((v) => !Number.isNaN(v)),
        type: "box",
        name: catVal
      }));

      return (
        <Plot
          data={traces}
          layout={{
            ...plotLayoutBase,
            title: `${targetColumn} by ${primaryFeature}`,
            yaxis: { title: targetColumn },
            xaxis: { title: primaryFeature }
          }}
          style={{ width: "100%", height: "520px" }}
          useResizeHandler
        />
      );
    }

    if (featureType === "categorical" && targetType === "categorical") {
      const traces = countGroupedCategories(primaryFeature, targetColumn);

      return (
        <Plot
          data={traces}
          layout={{
            ...plotLayoutBase,
            title: `${primaryFeature} vs ${targetColumn}`,
            barmode: "group",
            xaxis: { title: primaryFeature },
            yaxis: { title: "Count" }
          }}
          style={{ width: "100%", height: "520px" }}
          useResizeHandler
        />
      );
    }

    return <p style={helperStyle}>Unable to render feature vs target chart.</p>;
  };

  const renderChart = () => {
    if (!rows.length) {
      return <p style={helperStyle}>No data available for visualization.</p>;
    }

    if (chartType === "heatmap") {
      if (numericColumns.length < 2 || !correlationMatrix || !Object.keys(correlationMatrix).length) {
        return <p style={helperStyle}>Need at least 2 numeric columns for correlation heatmap.</p>;
      }

      const x = numericColumns;
      const y = numericColumns;
      const z = y.map((rowCol) =>
        x.map((col) => correlationMatrix[rowCol]?.[col] ?? 0)
      );

      return (
        <Plot
          data={[
            {
              z,
              x,
              y,
              type: "heatmap",
              colorscale: "RdBu",
              zmin: -1,
              zmax: 1
            }
          ]}
          layout={{
            ...plotLayoutBase,
            title: "Correlation Heatmap"
          }}
          style={{ width: "100%", height: "560px" }}
          useResizeHandler
        />
      );
    }

    if (chartType === "histogram") {
      if (!primaryFeature) return <p style={helperStyle}>Select a numeric feature.</p>;

      return (
        <Plot
          data={[
            {
              x: getNumericValues(primaryFeature),
              type: "histogram"
            }
          ]}
          layout={{
            ...plotLayoutBase,
            title: `Distribution of ${primaryFeature}`,
            xaxis: { title: primaryFeature },
            yaxis: { title: "Count" }
          }}
          style={{ width: "100%", height: "520px" }}
          useResizeHandler
        />
      );
    }

    if (chartType === "box") {
      if (!primaryFeature) return <p style={helperStyle}>Select a numeric feature.</p>;

      return (
        <Plot
          data={[
            {
              y: getNumericValues(primaryFeature),
              type: "box",
              name: primaryFeature
            }
          ]}
          layout={{
            ...plotLayoutBase,
            title: `Box Plot of ${primaryFeature}`,
            yaxis: { title: primaryFeature }
          }}
          style={{ width: "100%", height: "520px" }}
          useResizeHandler
        />
      );
    }

    if (chartType === "bar") {
      if (!primaryFeature) return <p style={helperStyle}>Select a categorical feature.</p>;

      const counts = countCategories(primaryFeature);
      return (
        <Plot
          data={[
            {
              x: Object.keys(counts),
              y: Object.values(counts),
              type: "bar"
            }
          ]}
          layout={{
            ...plotLayoutBase,
            title: `Category Distribution of ${primaryFeature}`,
            xaxis: { title: primaryFeature },
            yaxis: { title: "Count" }
          }}
          style={{ width: "100%", height: "520px" }}
          useResizeHandler
        />
      );
    }

    if (chartType === "scatter") {
      if (!primaryFeature || !secondaryFeature) {
        return <p style={helperStyle}>Select both X and Y numeric features.</p>;
      }

      if (groupFeature) {
        const groups = Array.from(
          new Set(
            rows.map((row) =>
              row[groupFeature] === null || row[groupFeature] === undefined || row[groupFeature] === ""
                ? "Missing"
                : String(row[groupFeature])
            )
          )
        );

        const traces = groups.map((group) => ({
          x: rows
            .filter((row) => {
              const g =
                row[groupFeature] === null || row[groupFeature] === undefined || row[groupFeature] === ""
                  ? "Missing"
                  : String(row[groupFeature]);
              return g === group;
            })
            .map((row) => Number(row[primaryFeature]))
            .filter((v) => !Number.isNaN(v)),
          y: rows
            .filter((row) => {
              const g =
                row[groupFeature] === null || row[groupFeature] === undefined || row[groupFeature] === ""
                  ? "Missing"
                  : String(row[groupFeature]);
              return g === group;
            })
            .map((row) => Number(row[secondaryFeature]))
            .filter((v) => !Number.isNaN(v)),
          type: "scatter",
          mode: "markers",
          name: group,
          marker: { size: 9 }
        }));

        return (
          <Plot
            data={traces}
            layout={{
              ...plotLayoutBase,
              title: `${primaryFeature} vs ${secondaryFeature}`,
              xaxis: { title: primaryFeature },
              yaxis: { title: secondaryFeature }
            }}
            style={{ width: "100%", height: "520px" }}
            useResizeHandler
          />
        );
      }

      return (
        <Plot
          data={[
            {
              x: getColumnValues(primaryFeature).map((v) => Number(v)).filter((v) => !Number.isNaN(v)),
              y: getColumnValues(secondaryFeature).map((v) => Number(v)).filter((v) => !Number.isNaN(v)),
              type: "scatter",
              mode: "markers",
              marker: { size: 9 }
            }
          ]}
          layout={{
            ...plotLayoutBase,
            title: `${primaryFeature} vs ${secondaryFeature}`,
            xaxis: { title: primaryFeature },
            yaxis: { title: secondaryFeature }
          }}
          style={{ width: "100%", height: "520px" }}
          useResizeHandler
        />
      );
    }

    if (chartType === "grouped_box") {
      if (!primaryFeature || !secondaryFeature) {
        return <p style={helperStyle}>Select a categorical feature and a numeric feature.</p>;
      }

      const categories = Array.from(
        new Set(
          rows.map((row) =>
            row[primaryFeature] === null || row[primaryFeature] === undefined || row[primaryFeature] === ""
              ? "Missing"
              : String(row[primaryFeature])
          )
        )
      );

      const traces = categories.map((cat) => ({
        y: rows
          .filter((row) => {
            const value =
              row[primaryFeature] === null || row[primaryFeature] === undefined || row[primaryFeature] === ""
                ? "Missing"
                : String(row[primaryFeature]);
            return value === cat;
          })
          .map((row) => Number(row[secondaryFeature]))
          .filter((v) => !Number.isNaN(v)),
        type: "box",
        name: cat
      }));

      return (
        <Plot
          data={traces}
          layout={{
            ...plotLayoutBase,
            title: `${secondaryFeature} across ${primaryFeature}`,
            xaxis: { title: primaryFeature },
            yaxis: { title: secondaryFeature }
          }}
          style={{ width: "100%", height: "520px" }}
          useResizeHandler
        />
      );
    }

    if (chartType === "grouped_bar") {
      if (!primaryFeature || !secondaryFeature) {
        return <p style={helperStyle}>Select two categorical features.</p>;
      }

      const traces = countGroupedCategories(primaryFeature, secondaryFeature);

      return (
        <Plot
          data={traces}
          layout={{
            ...plotLayoutBase,
            title: `${primaryFeature} grouped by ${secondaryFeature}`,
            barmode: "group",
            xaxis: { title: primaryFeature },
            yaxis: { title: "Count" }
          }}
          style={{ width: "100%", height: "520px" }}
          useResizeHandler
        />
      );
    }

    if (chartType === "feature_target") {
      return renderFeatureTargetChart();
    }

    return <p style={helperStyle}>Select a chart type.</p>;
  };

  const getChartDescription = () => {
    switch (chartType) {
      case "histogram":
        return "Inspect the distribution and spread of a numeric feature.";
      case "box":
        return "Quickly identify median, spread, and possible outliers.";
      case "bar":
        return "Understand category counts and imbalance for a categorical feature.";
      case "scatter":
        return "Explore relationships and trends between two numeric features.";
      case "grouped_box":
        return "Compare how a numeric feature behaves across categories.";
      case "grouped_bar":
        return "Compare category counts across two categorical features.";
      case "heatmap":
        return "Analyze multicollinearity and numeric feature relationships.";
      case "feature_target":
        return "Smart comparison of the selected feature against the target column.";
      default:
        return "";
    }
  };

  if (!charts) return null;

  return (
    <div style={pageStyle}>
      <div style={headerStyle}>Interactive Dataset Visualization Dashboard</div>

      <div style={subtitleStyle}>
        Explore feature distributions, relationships, and target interactions with user-driven charts.
      </div>

      <div style={statGrid}>
        <div style={statCard}>
          <div style={{ opacity: 0.7, marginBottom: "6px" }}>Rows Visualized</div>
          <div style={{ fontSize: "28px", fontWeight: "700" }}>{rows.length}</div>
        </div>

        <div style={statCard}>
          <div style={{ opacity: 0.7, marginBottom: "6px" }}>Numeric Features</div>
          <div style={{ fontSize: "28px", fontWeight: "700" }}>{numericColumns.length}</div>
        </div>

        <div style={statCard}>
          <div style={{ opacity: 0.7, marginBottom: "6px" }}>Categorical Features</div>
          <div style={{ fontSize: "28px", fontWeight: "700" }}>{categoricalColumns.length}</div>
        </div>

        <div style={statCard}>
          <div style={{ opacity: 0.7, marginBottom: "6px" }}>Target Column</div>
          <div style={{ fontSize: "22px", fontWeight: "700" }}>
            {targetColumn || "Not Selected"}
          </div>
        </div>
      </div>

      <div style={cardStyle}>
        <h2 style={{ marginTop: 0 }}>Interactive Visual Explorer</h2>
        <p style={{ opacity: 0.8 }}>
          Choose chart type and features to explore the dataset the way you want.
        </p>

        <div style={controlsGrid}>
          <div>
            <label style={labelStyle}>Chart Type</label>
            <select
              style={selectStyle}
              value={chartType}
              onChange={(e) => setChartType(e.target.value)}
            >
              {chartOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {chartType !== "heatmap" && (
            <div>
              <label style={labelStyle}>Primary Feature</label>
              <select
                style={selectStyle}
                value={primaryFeature}
                onChange={(e) => setPrimaryFeature(e.target.value)}
              >
                {(primaryOptions.length ? primaryOptions : [""]).map((feature) => (
                  <option key={feature} value={feature}>
                    {feature || "No option"}
                  </option>
                ))}
              </select>
            </div>
          )}

          {secondaryOptions.length > 0 && chartType !== "feature_target" && (
            <div>
              <label style={labelStyle}>Secondary Feature</label>
              <select
                style={selectStyle}
                value={secondaryFeature}
                onChange={(e) => setSecondaryFeature(e.target.value)}
              >
                {secondaryOptions.map((feature) => (
                  <option key={feature} value={feature}>
                    {feature}
                  </option>
                ))}
              </select>
            </div>
          )}

          {chartType === "scatter" && groupOptions.length > 0 && (
            <div>
              <label style={labelStyle}>Group By (Optional)</label>
              <select
                style={selectStyle}
                value={groupFeature}
                onChange={(e) => setGroupFeature(e.target.value)}
              >
                <option value="">None</option>
                {groupOptions.map((feature) => (
                  <option key={feature} value={feature}>
                    {feature}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div style={helperStyle}>
          <strong>What this chart helps with:</strong> {getChartDescription()}
        </div>

        <div style={actionRow}>
          <button style={secondaryButtonStyle} onClick={() => setCharts(null)}>
            Return to Analysis
          </button>
        </div>
      </div>

      <div style={cardStyle}>
        {renderChart()}
      </div>
    </div>
  );
}

export default Dashboard;