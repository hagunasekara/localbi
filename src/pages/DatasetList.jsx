import { useState, useEffect } from "react";
function DatasetList({ onSelectDataset }) {
  const [datasets, setDatasets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  useEffect(() => {
    loadDatasets();
  }, []);
  async function loadDatasets() {
    setLoading(true);
    try {
      const result = await window.electronAPI.dataset.list();
      if (result.success) {
        setDatasets(result.data);
      } else {
        console.error("Failed to load datasets:", result.error);
        if (!result.error.includes("does not exist")) {
          alert(`Failed to load datasets: ${result.error}`);
        }
        setDatasets([]);
      }
    } catch (error) {
      console.error("Error loading datasets:", error);
      setDatasets([]);
    } finally {
      setLoading(false);
    }
  }
  async function handleUpload() {
    setUploading(true);
    try {
      const result = await window.electronAPI.dataset.upload();
      if (result.canceled) {
        setUploading(false);
        return;
      }
      if (result.success) {
        alert(
          `Dataset uploaded successfully!\n\n + Name: ${result.data.name}\n + Rows: ${result.data.rowCount.toLocaleString()}\n + Columns: ${result.data.columnCount},`,
        );
        loadDatasets();
      } else {
        alert(`Upload failed: ${result.error}`);
      }
    } catch (error) {
      console.error("Upload error:", error);
      alert(`Upload error: ${error.message}`);
    } finally {
      setUploading(false);
    }
  }
  async function handleDelete(datasetId, datasetName) {
    if (
      !confirm(
        `Are you sure you want to delete "${datasetName}"?\n\nThis action cannot be undone., `,
      )
    ) {
      return;
    }
    try {
      const result = await window.electronAPI.dataset.delete(datasetId);
      if (result.success) {
        alert("Dataset deleted successfully");
        loadDatasets();
      } else {
        alert(`Delete failed: ${result.error}`);
      }
    } catch (error) {
      alert(`Error: ${error.message}`);
    }
  }
  function formatBytes(bytes) {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i];
  }
  function formatDate(dateString) {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }
  return (
    <>
      {" "}
      <div className="toolbar">
        {" "}
        <button
          className="btn-primary"
          onClick={handleUpload}
          disabled={uploading}
        >
          {" "}
          {uploading ? "Uploading..." : "Upload CSV"}{" "}
        </button>{" "}
        <button
          className="btn-secondary"
          onClick={loadDatasets}
          disabled={loading}
        >
          {" "}
          Refresh{" "}
        </button>{" "}
      </div>{" "}
      {loading ? (
        <div className="loading">
          {" "}
          <div className="spinner"></div> <p>Loading datasets...</p>{" "}
        </div>
      ) : datasets.length === 0 ? (
        <div className="empty-state">
          {" "}
          <div className="empty-icon">📂</div> <h2>No datasets yet</h2>{" "}
          <p>Upload a CSV file to get started with your analytics</p>{" "}
          <button className="btn-primary" onClick={handleUpload}>
            {" "}
            Upload Your First CSV{" "}
          </button>{" "}
        </div>
      ) : (
        <div className="dataset-grid">
          {" "}
          {datasets.map((dataset) => (
            <div key={dataset.id} className="dataset-card">
              {" "}
              <div className="dataset-header">
                {" "}
                <h3>{dataset.name}</h3>{" "}
                <button
                  className="btn-delete"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(dataset.id, dataset.name);
                  }}
                  title="Delete dataset"
                >
                  {" "}
                  ❌{" "}
                </button>{" "}
              </div>{" "}
              <div className="dataset-info">
                {" "}
                <div className="info-row">
                  {" "}
                  <span className="label">Rows:</span>{" "}
                  <span className="value">
                    {" "}
                    {dataset.row_count?.toLocaleString()}{" "}
                  </span>{" "}
                </div>{" "}
                <div className="info-row">
                  {" "}
                  <span className="label">Columns:</span>{" "}
                  <span className="value">{dataset.column_count}</span>{" "}
                </div>{" "}
                <div className="info-row">
                  {" "}
                  <span className="label">Size:</span>{" "}
                  <span className="value">
                    {" "}
                    {formatBytes(dataset.file_size_bytes)}{" "}
                  </span>{" "}
                </div>{" "}
                <div className="info-row">
                  {" "}
                  <span className="label">Created:</span>{" "}
                  <span className="value">
                    {" "}
                    {formatDate(dataset.created_at)}{" "}
                  </span>{" "}
                </div>{" "}
              </div>{" "}
              <div className="dataset-actions">
                {" "}
                <button
                  className="btn-action"
                  onClick={() => onSelectDataset(dataset.id)}
                >
                  {" "}
                  View Dashboard{" "}
                </button>{" "}
              </div>{" "}
            </div>
          ))}{" "}
        </div>
      )}{" "}
    </>
  );
}
export default DatasetList;
