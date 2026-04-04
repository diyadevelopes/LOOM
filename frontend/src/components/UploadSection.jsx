import axios from "axios";
import { useState } from "react";

function UploadSection({ setFile, setDatasetDecision }) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [datasetInfo, setDatasetInfo] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    setSelectedFile(file);
    setFile(file);
    setError(null);
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      setError("Choose a CSV file first.");
      return;
    }

    const formData = new FormData();
    formData.append("file", selectedFile);

    try {
      setLoading(true);
      setError(null);

      const response = await axios.post(
        "http://127.0.0.1:8000/analyze-dataset",
        formData
      );

      setDatasetDecision(response.data);
      setDatasetInfo(response.data);
    } catch (err) {
      console.error(err);
      setError(
        err.response?.data?.detail ||
          "Could not analyze the dataset. Is the API running on port 8000?"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="section">
      <h2>Upload dataset</h2>

      <div className="field" style={{ marginBottom: "0.5rem" }}>
        <input type="file" accept=".csv" onChange={handleFileChange} />
      </div>

      <div className="btn-group" style={{ marginTop: 0 }}>
        <button
          type="button"
          className="btn btn--primary"
          onClick={handleUpload}
          disabled={loading}
        >
          {loading ? "Analyzing…" : "Analyze dataset"}
        </button>
      </div>

      {error && (
        <div className="alert alert--error" role="alert">
          {error}
        </div>
      )}

      {datasetInfo && (
        <div className="card card--flush-top">
          <h3 className="card__title">Dataset overview</h3>
          <p>
            <strong style={{ color: "var(--text)" }}>Rows:</strong>{" "}
            {datasetInfo.dataset_summary.n_rows}
          </p>
          <p>
            <strong style={{ color: "var(--text)" }}>Columns:</strong>{" "}
            {datasetInfo.dataset_summary.n_features}
          </p>
        </div>
      )}

      {datasetInfo?.preview_rows && (
        <div className="card">
          <h3 className="card__title">Preview</h3>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  {Object.keys(datasetInfo.preview_rows[0]).map((col) => (
                    <th key={col}>{col}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {datasetInfo.preview_rows.map((row, i) => (
                  <tr key={i}>
                    {Object.values(row).map((val, j) => (
                      <td key={j}>{String(val)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {datasetInfo?.column_summary && (
        <div className="card">
          <h3 className="card__title">Column summary</h3>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Column</th>
                  <th>Type</th>
                  <th>Missing</th>
                  <th>Unique</th>
                </tr>
              </thead>
              <tbody>
                {datasetInfo.column_summary.map((col, i) => (
                  <tr key={i}>
                    <td>{col.column}</td>
                    <td>{col.dtype}</td>
                    <td>{col.missing}</td>
                    <td>{col.unique}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}

export default UploadSection;
