import { useState, useEffect } from "react";
import "./ChartBuilder.css";

import FilterBuilder from "./FilterBuilder";
import EditableLabel from "./EditableLabel";

import BarChartComponent from "./charts/BarChartComponent";
import LineChartComponent from "./charts/LineChartComponent";
import PieChartComponent from "./charts/PieChartComponent";
import DataTableComponent from "./charts/DataTableComponent";

function ChartBuilder({ tableName, schema, initialConfig, onConfigChange }) {
  const dimensions = schema.filter(
    (c) => c.data_type === "VARCHAR" || c.data_type === "DATE",
  );

  const measures = schema.filter(
    (c) =>
      c.data_type === "INTEGER" ||
      c.data_type === "DOUBLE" ||
      c.data_type === "BIGINT",
  );

  const [collapsed, setCollapsed] = useState(false);

  // Initialize from props to ensure saved data loads back into the UI
  const [dimension, setDimension] = useState(initialConfig?.dimension || null);
  const [measure, setMeasure] = useState(initialConfig?.measure || null);
  const [legend, setLegend] = useState(initialConfig?.legend || null);
  const [aggregation, setAggregation] = useState(
    initialConfig?.aggregation || "sum",
  );
  const [chartType, setChartType] = useState(initialConfig?.chartType || "bar");
  const [filters, setFilters] = useState(initialConfig?.filters || []);
  const [xLabel, setXLabel] = useState(initialConfig?.xLabel || "Dimension");
  const [yLabel, setYLabel] = useState(initialConfig?.yLabel || "Value");
  const [legendColors, setLegendColors] = useState(
    initialConfig?.legendColors || {},
  );

  const [chartData, setChartData] = useState([]);
  const [loading, setLoading] = useState(false);

  // Broadcaster: Notify DashboardView whenever ANY local state changes
  useEffect(() => {
    if (onConfigChange) {
      onConfigChange({
        dimension,
        measure,
        legend,
        aggregation,
        chartType,
        filters,
        xLabel,
        yLabel,
        legendColors,
      });
    }

    if (dimension && measure) {
      generateChart();
    }
  }, [
    dimension,
    measure,
    legend,
    aggregation,
    filters,
    chartType,
    xLabel,
    yLabel,
    legendColors,
  ]);

  async function generateChart() {
    if (!dimension || !measure) return;
    setLoading(true);

    const whereClause = buildWhereClause(filters);
    const selectLegend = legend ? `, "${legend.column_name}" as legend` : "";
    const groupLegend = legend ? `, "${legend.column_name}"` : "";

    const sql = `
      SELECT 
        "${dimension.column_name}" as dimension
        ${selectLegend},
        ${aggregation.toUpperCase()}("${measure.column_name}") as value
      FROM "${tableName}"
      ${whereClause ? `WHERE ${whereClause}` : ""}
      GROUP BY "${dimension.column_name}" ${groupLegend}
      ORDER BY value DESC
      LIMIT 50
    `;

    try {
      const result = await window.electronAPI.query.execute(sql);
      setChartData(result.success ? result.data : []);
    } catch (err) {
      console.error("Chart Query Error:", err);
    } finally {
      setLoading(false);
    }
  }

  function buildWhereClause(filters) {
    if (!filters || filters.length === 0) return "";
    const clauses = filters.map((f) => {
      if (f.type === "category") {
        if (!f.values || f.values.length === 0) return "1=1";
        const valuesList = f.values
          .map((v) => `'${String(v).replace(/'/g, "''")}'`)
          .join(", ");
        return `"${f.column}" IN (${valuesList})`;
      }
      if (f.type === "date") {
        if (!f.dateFrom || !f.dateTo) return "1=1";
        return `"${f.column}" BETWEEN '${f.dateFrom}' AND '${f.dateTo}'`;
      }
      return "1=1";
    });
    return clauses.join(" AND ");
  }

  function renderChart() {
    if (loading) return <div className="chart-status">Loading…</div>;
    if (!chartData.length)
      return <div className="chart-status">No data available</div>;

    const props = {
      data: chartData,
      dimensionField: "dimension",
      valueField: "value",
      legendField: legend ? "legend" : null,
      legendColors,
      xLabel,
      yLabel,
    };

    switch (chartType) {
      case "line":
        return <LineChartComponent {...props} />;
      case "pie":
        return <PieChartComponent {...props} />;
      case "table":
        return <DataTableComponent {...props} />;
      default:
        return <BarChartComponent {...props} />;
    }
  }

  return (
    <div className={`chart-layout ${collapsed ? "collapsed" : ""}`}>
      <div className="left-panel">
        <button
          className="collapse-btn"
          onClick={() => setCollapsed(!collapsed)}
        >
          {collapsed ? "➡" : "⬅"}
        </button>

        {!collapsed && (
          <>
            <Panel title="Filters">
              <FilterBuilder
                tableName={tableName}
                schema={schema}
                onFiltersChange={setFilters}
              />
            </Panel>

            <Panel title="Chart Type">
              <div className="chart-type-compact">
                {["bar", "line", "pie", "table"].map((t) => (
                  <button
                    key={t}
                    className={chartType === t ? "active" : ""}
                    onClick={() => setChartType(t)}
                  >
                    {t.toUpperCase()}
                  </button>
                ))}
              </div>
            </Panel>

            <Panel title="Dimensions">
              {dimensions.map((c) => (
                <FieldItem
                  key={c.column_name}
                  label={c.column_name}
                  active={dimension?.column_name === c.column_name}
                  onClick={() => setDimension(c)}
                />
              ))}
            </Panel>

            <Panel title="Measures">
              {measures.map((c) => (
                <FieldItem
                  key={c.column_name}
                  label={c.column_name}
                  active={measure?.column_name === c.column_name}
                  onClick={() => setMeasure(c)}
                />
              ))}
            </Panel>

            <Panel title="Legend (Optional)">
              {dimensions.map((c) => (
                <FieldItem
                  key={c.column_name}
                  label={c.column_name}
                  active={legend?.column_name === c.column_name}
                  onClick={() => setLegend(c)}
                />
              ))}
            </Panel>

            <Panel title="Aggregation">
              <div className="agg-pills">
                {["sum", "avg", "count", "min", "max"].map((a) => (
                  <button
                    key={a}
                    className={aggregation === a ? "active" : ""}
                    onClick={() => setAggregation(a)}
                  >
                    {a.toUpperCase()}
                  </button>
                ))}
              </div>
            </Panel>
          </>
        )}
      </div>

      <div className="right-panel">
        <div className="chart-header">
          <EditableLabel value={xLabel} onChange={setXLabel} />
          <span>vs</span>
          <EditableLabel value={yLabel} onChange={setYLabel} />
        </div>
        <div className="chart-area">{renderChart()}</div>
        {legend && (
          <LegendColorEditor
            data={chartData}
            colors={legendColors}
            onChange={setLegendColors}
          />
        )}
      </div>
    </div>
  );
}

// Helper Components
function Panel({ title, children }) {
  return (
    <div className="panel-box">
      <div className="panel-title">{title}</div>
      {children}
    </div>
  );
}

function FieldItem({ label, active, onClick }) {
  return (
    <div className={`field-item ${active ? "active" : ""}`} onClick={onClick}>
      {label}
    </div>
  );
}

function LegendColorEditor({ data, colors, onChange }) {
  const values = [...new Set(data.map((d) => d.legend))].filter(Boolean);
  return (
    <div className="legend-editor">
      {values.map((v) => (
        <div key={v} className="legend-row">
          <span>{v}</span>
          <input
            type="color"
            value={colors[v] || "#3b82f6"}
            onChange={(e) => onChange({ ...colors, [v]: e.target.value })}
          />
        </div>
      ))}
    </div>
  );
}

export default ChartBuilder;
