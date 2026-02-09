import { useState, useEffect } from "react";
import "./DatasetDetail.css";
import SQLEditor from "../components/SQLEditor";
import QueryResults from "../components/QueryResults";
import ChartBuilder from "../components/ChartBuilder";
import AIQueryBox from "../components/AIQueryBox";
import DashboardView from "../components/DashboardView";

function DatasetDetail({ datasetId, onBack }) {
  const [dataset, setDataset] = useState(null);
  const [previewData, setPreviewData] = useState([]);
  const [queryResults, setQueryResults] = useState([]);
  const [aiResults, setAIResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("dashboard");
  const [headerVisible, setHeaderVisible] = useState(true);

  useEffect(() => {
    loadDatasetDetails();
  }, [datasetId]);

  async function loadDatasetDetails() {
    setLoading(true);
    try {
      const metaResult = await window.electronAPI.dataset.get(datasetId);

      if (!metaResult.success) {
        alert(`Failed to load dataset: ${metaResult.error}`);
        onBack();
        return;
      }

      setDataset(metaResult.data);

      const dataResult = await window.electronAPI.dataset.previewData(
        datasetId,
        100,
      );

      if (dataResult.success) setPreviewData(dataResult.data);
    } catch (error) {
      console.error("Error loading dataset:", error);
      alert(`Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  }

  function getColumnType(columnName) {
    if (!dataset || !dataset.schema) return "unknown";
    const schemaField = dataset.schema.find(
      (s) => s.column_name.toLowerCase() === columnName.toLowerCase(),
    );
    return schemaField ? schemaField.data_type : "unknown";
  }

  function formatValue(value) {
    if (value === null || value === undefined) return "-";
    if (typeof value === "number") return value.toLocaleString();
    return String(value);
  }

  if (loading) {
    return (
      <div className="dataset-detail">
        <div className="loading">
          <div className="spinner"></div>
          <p>Loading dataset...</p>
        </div>
      </div>
    );
  }

  if (!dataset) {
    return (
      <div className="dataset-detail">
        <div className="error">Dataset not found</div>
      </div>
    );
  }

  const columns = previewData.length > 0 ? Object.keys(previewData[0]) : [];

  return (
    <div className="dataset-detail">
      {/* ===== Header Toggle Button ===== */}
      <div className="header-toggle">
        <button className="btn-back" onClick={onBack}>
          ← Back
        </button>
      </div>

      {/* ===== Content Layout ===== */}
      <div className="content-layout">
        {/* Sidebar Tabs */}
        <div className="sidebar-tabs">
          {[
            { key: "dashboard", label: "Dashboard" },
            { key: "data", label: "Data Preview" },
            { key: "ai", label: "AI Assistant" },
            { key: "charts", label: "Charts" },
            { key: "query", label: "SQL Query" },
            { key: "schema", label: "Schema" },
          ].map((tab) => (
            <button
              key={tab.key}
              className={`tab ${activeTab === tab.key ? "active" : ""}`}
              onClick={() => setActiveTab(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Main Tab Content */}
        <div className="tab-content">
          {activeTab === "dashboard" && (
            <DashboardView
              datasetId={dataset.id}
              datasetName={dataset.name}
              tableName={dataset.table_name}
              schema={dataset.schema}
            />
          )}
          {activeTab === "data" && (
            <div className="data-preview">
              <div className="preview-info">
                Showing first {previewData.length} rows
              </div>
              <div className="table-container">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th className="row-number">#</th>
                      {columns.map((col) => (
                        <th key={col}>
                          <div className="column-header">
                            <span className="column-name">{col}</span>
                            <span className="column-type">
                              {getColumnType(col)}
                            </span>
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {previewData.map((row, idx) => (
                      <tr key={idx}>
                        <td className="row-number">{idx + 1}</td>
                        {columns.map((col) => (
                          <td key={col}>{formatValue(row[col])}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          {activeTab === "ai" && (
            <div className="ai-view">
              <AIQueryBox
                tableName={dataset.table_name}
                schema={dataset.schema}
                onResults={(results) => setAIResults(results)}
              />
              <QueryResults data={aiResults} />
            </div>
          )}
          {activeTab === "charts" && (
            <ChartBuilder
              tableName={dataset.table_name}
              schema={dataset.schema}
            />
          )}
          {activeTab === "query" && (
            <div className="query-view">
              <SQLEditor
                tableName={dataset.table_name}
                onResults={(results) => setQueryResults(results)}
              />
              <QueryResults data={queryResults} />
            </div>
          )}
          {activeTab === "schema" && (
            <div className="schema-view">
              <div className="schema-table">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Column Name</th>
                      <th>Data Type</th>
                      <th>SQL Type</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dataset.schema?.map((col, idx) => (
                      <tr key={idx}>
                        <td>
                          <strong>{col.column_name}</strong>
                        </td>
                        <td>
                          <span
                            className={`type-badge type-${col.data_type.toLowerCase()}`}
                          >
                            {col.data_type}
                          </span>
                        </td>
                        <td className="sql-type">{col.data_type}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default DatasetDetail;
