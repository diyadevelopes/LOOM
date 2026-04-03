import axios from "axios";
import { useState } from "react";

function UploadSection({ setFile, setDatasetDecision }) {

  const [selectedFile, setSelectedFile] = useState(null);
  const [datasetInfo, setDatasetInfo] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    setSelectedFile(file);
    setFile(file);
  };

  const handleUpload = async () => {

    if (!selectedFile) {
      alert("Please select a file first.");
      return;
    }

    const formData = new FormData();
    formData.append("file", selectedFile);

    try {

      setLoading(true);

      const response = await axios.post(
        "http://127.0.0.1:8000/analyze-dataset",
        formData
      );

      setDatasetDecision(response.data);
      setDatasetInfo(response.data);

    } catch (error) {
      console.error(error);
      alert("Error analyzing dataset.");

    } finally {
      setLoading(false);
    }
  };

  const card = {
    background:"rgba(255,255,255,0.05)",
    padding:"20px",
    borderRadius:"12px",
    marginTop:"25px",
    border:"1px solid rgba(255,255,255,0.08)"
  };

  return (
    <div style={{ marginTop: "40px" }}>

      <h2>Upload Dataset</h2>

      <input type="file" accept=".csv" onChange={handleFileChange} />
      <br/><br/>

      <button onClick={handleUpload} disabled={loading}>
        {loading ? "Analyzing..." : "Analyze Dataset"}
      </button>

      {/* Dataset Overview */}
      {datasetInfo && (
        <div style={card}>
          <h3>Dataset Overview</h3>
          <p>Rows: {datasetInfo.dataset_summary.n_rows}</p>
          <p>Columns: {datasetInfo.dataset_summary.n_features}</p>
        </div>
      )}

      {/* Dataset Preview */}
      {datasetInfo?.preview_rows && (
        <div style={card}>
          <h3>Dataset Preview</h3>

          <div style={{overflowX:"auto"}}>
            <table>

              <thead>
                <tr>
                  {Object.keys(datasetInfo.preview_rows[0]).map(col => (
                    <th key={col}>{col}</th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {datasetInfo.preview_rows.map((row,i)=>(
                  <tr key={i}>
                    {Object.values(row).map((val,j)=>(
                      <td key={j}>{val}</td>
                    ))}
                  </tr>
                ))}
              </tbody>

            </table>
          </div>
        </div>
      )}

      {/* Column Summary */}
      {datasetInfo?.column_summary && (
        <div style={card}>
          <h3>Column Summary</h3>

          <table>
            <thead>
              <tr>
                <th>Column</th>
                <th>Type</th>
                <th>Missing</th>
                <th>Unique</th>
              </tr>
            </thead>

            <tbody>
              {datasetInfo.column_summary.map((col,i)=>(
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
      )}

    </div>
  );
}

export default UploadSection;