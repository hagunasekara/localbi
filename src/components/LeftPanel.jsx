export default function LeftPanel({
  fields,
  config,
  setConfig,
  legendValues,
  colors,
  setColors,
}) {
  return (
    <div className="panel">
      <h4>Dimension</h4>
      <select
        onChange={(e) =>
          setConfig((c) => ({ ...c, dimension: e.target.value }))
        }
      >
        {fields.map((f) => (
          <option key={f}>{f}</option>
        ))}
      </select>

      <h4>Measure</h4>
      <select
        onChange={(e) => setConfig((c) => ({ ...c, measure: e.target.value }))}
      >
        {fields.map((f) => (
          <option key={f}>{f}</option>
        ))}
      </select>

      <h4>Legend</h4>
      <select
        onChange={(e) => setConfig((c) => ({ ...c, legend: e.target.value }))}
      >
        <option value="">None</option>
        {fields.map((f) => (
          <option key={f}>{f}</option>
        ))}
      </select>

      <h4>Aggregation</h4>
      <select
        onChange={(e) => setConfig((c) => ({ ...c, agg: e.target.value }))}
      >
        <option value="sum">SUM</option>
        <option value="avg">AVG</option>
        <option value="count">COUNT</option>
      </select>

      <h4>Legend Colors</h4>
      {legendValues.map((l) => (
        <div key={l}>
          {l}
          <input
            type="color"
            value={colors[l]}
            onChange={(e) => setColors((c) => ({ ...c, [l]: e.target.value }))}
          />
        </div>
      ))}
    </div>
  );
}
