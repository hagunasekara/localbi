import { useState, useEffect, useCallback } from "react";
import "./DashboardView.css";
import ChartBuilder from "./ChartBuilder";
import EditableLabel from "./EditableLabel";

function DashboardView({ datasetId, datasetName, tableName, schema }) {
  const [dashboard, setDashboard] = useState(null);
  const [charts, setCharts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false); // New state
  const [lastSaved, setLastSaved] = useState(null);
  const [headerVisible, setHeaderVisible] = useState(true);
  const [expandedCharts, setExpandedCharts] = useState({});

  useEffect(() => {
    loadDashboard();
  }, [datasetId]);

  // Auto-save logic (Debounced)
  useEffect(() => {
    if (charts.length > 0 && !loading) {
      setHasUnsavedChanges(true);
      const timer = setTimeout(() => handleSave(), 5000); // 5s auto-save
      return () => clearTimeout(timer);
    }
  }, [charts]);

  async function loadDashboard() {
    setLoading(true);
    try {
      const result = await window.electronAPI.dashboard.load(datasetId);
      if (result.success && result.data) {
        setDashboard(result.data);
        setCharts(result.data.charts || []);
        setLastSaved(new Date(result.data.updatedAt));
      } else {
        setCharts([]);
      }
    } catch (error) {
      console.error("Failed to load dashboard:", error);
    } finally {
      setLoading(false);
      setHasUnsavedChanges(false);
    }
  }

  async function handleSave() {
    setSaving(true);
    try {
      const config = {
        datasetName,
        dashboardName: `${datasetName} Dashboard`,
        charts,
        updatedAt: new Date().toISOString(),
        createdAt: dashboard?.createdAt || new Date().toISOString(),
      };
      const result = await window.electronAPI.dashboard.save(datasetId, config);
      if (result.success) {
        setLastSaved(new Date());
        setHasUnsavedChanges(false);
      }
    } catch (error) {
      console.error("Failed to save dashboard:", error);
    } finally {
      setSaving(false);
    }
  }

  function addChart() {
    const id = `chart_${Date.now()}`;
    const newChart = {
      id,
      title: "New Chart",
      type: "bar",
      dimension: "",
      measure: "",
      aggregation: "sum",
      filters: [],
    };
    setCharts([...charts, newChart]);
    setExpandedCharts((prev) => ({ ...prev, [id]: true }));
  }

  function updateChart(chartId, updates) {
    setCharts((prev) =>
      prev.map((c) => (c.id === chartId ? { ...c, ...updates } : c)),
    );
  }

  return (
    <div className="dashboard-view">
      <div className="header-toggle">
        <button
          className="toggle-btn"
          onClick={() => setHeaderVisible(!headerVisible)}
        >
          {headerVisible ? "Hide Header" : "Show Header"}
        </button>
      </div>

      <div
        className={`dashboard-header ${headerVisible ? "visible" : "collapsed"}`}
      >
        <div className="dashboard-title">
          <h2>{datasetName} Dashboard</h2>
          <div className="save-status">
            <span
              className={`status-dot ${hasUnsavedChanges ? "unsaved" : "saved"}`}
            ></span>
            {saving
              ? "Saving..."
              : hasUnsavedChanges
                ? "Unsaved changes"
                : `Saved at ${lastSaved?.toLocaleTimeString()}`}
          </div>
        </div>

        <div className="dashboard-actions">
          <button
            className={`btn-action btn-save ${hasUnsavedChanges ? "pulse" : ""}`}
            onClick={handleSave}
            disabled={saving}
          >
            {saving ? "..." : "Save Now"}
          </button>

          <button className="btn-action" onClick={addChart}>
            + Add Chart
          </button>

          <button
            className="btn-action btn-outline"
            onClick={() =>
              window.electronAPI.dashboard.export(datasetId, datasetName)
            }
          >
            Export
          </button>
        </div>
      </div>

      <div className="dashboard-grid">
        {charts.map((chart) => (
          <div key={chart.id} className="dashboard-chart-card">
            <div className="chart-card-header">
              <div className="chart-card-title-area">
                <EditableLabel
                  value={chart.title || "Untitled Chart"}
                  onChange={(val) => updateChart(chart.id, { title: val })}
                />
              </div>
              <div className="chart-card-actions">
                <button
                  className="btn-icon"
                  onClick={() =>
                    setExpandedCharts((p) => ({
                      ...p,
                      [chart.id]: !p[chart.id],
                    }))
                  }
                >
                  {expandedCharts[chart.id] ? "Toggle" : "Toggle"}
                </button>
                <button
                  className="btn-icon"
                  onClick={() =>
                    setCharts(charts.filter((c) => c.id !== chart.id))
                  }
                >
                  ❌
                </button>
              </div>
            </div>

            <div className="chart-card-content">
              {expandedCharts[chart.id] && (
                <div className="chart-config-overlay">
                  <ChartBuilder
                    tableName={tableName}
                    schema={schema}
                    initialConfig={chart}
                    onConfigChange={(config) => updateChart(chart.id, config)}
                    compact
                  />
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default DashboardView;
