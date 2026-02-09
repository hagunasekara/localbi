import { useState, useEffect } from "react";
import "./FilterBuilder.css";

function FilterBuilder({ tableName, schema, onFiltersChange }) {
  const [filters, setFilters] = useState([]);
  const [availableColumns, setAvailableColumns] = useState([]);

  useEffect(() => {
    const filterable = schema.filter((col) =>
      ["VARCHAR", "DATE", "TEXT", "TIMESTAMP"].includes(col.data_type),
    );
    setAvailableColumns(filterable);
  }, [schema]);

  const addFilter = () => {
    if (availableColumns.length === 0) return;
    const firstCol = availableColumns[0];
    const newFilter = {
      id: Date.now(),
      column: firstCol.column_name,
      type: firstCol.data_type === "DATE" ? "date" : "category",
      values: [],
      dateFrom: "",
      dateTo: "",
    };
    const updated = [...filters, newFilter];
    setFilters(updated);
    onFiltersChange?.(updated);
  };

  const removeFilter = (id) => {
    const updated = filters.filter((f) => f.id !== id);
    setFilters(updated);
    onFiltersChange?.(updated);
  };

  const clearAll = () => {
    setFilters([]);
    onFiltersChange?.([]);
  };

  return (
    <div className="fb-container">
      <div className="fb-header">
        <span className="fb-title">Active Filters ({filters.length})</span>
        <div className="fb-actions">
          {filters.length > 0 && (
            <button className="fb-btn-clear" onClick={clearAll}>
              Clear
            </button>
          )}
          <button className="fb-btn-add" onClick={addFilter}>
            + Filter
          </button>
        </div>
      </div>

      <div className="fb-list">
        {filters.length === 0 ? (
          <div className="fb-empty">No filters active</div>
        ) : (
          filters.map((f) => (
            <FilterRow
              key={f.id}
              filter={f}
              availableColumns={availableColumns}
              tableName={tableName}
              onRemove={() => removeFilter(f.id)}
              onUpdate={(upd) => {
                const updated = filters.map((item) =>
                  item.id === f.id ? { ...item, ...upd } : item,
                );
                setFilters(updated);
                onFiltersChange?.(updated);
              }}
            />
          ))
        )}
      </div>
    </div>
  );
}

function FilterRow({
  filter,
  availableColumns,
  tableName,
  onRemove,
  onUpdate,
}) {
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (filter.type === "category") loadOptions();
  }, [filter.column]);

  async function loadOptions() {
    setLoading(true);
    const result = await window.electronAPI.query.execute(`
      SELECT DISTINCT "${filter.column}" as v FROM "${tableName}" 
      WHERE "${filter.column}" IS NOT NULL LIMIT 50
    `);
    if (result.success) setOptions(result.data.map((r) => r.v));
    setLoading(false);
  }

  const toggleValue = (val) => {
    const newValues = filter.values.includes(val)
      ? filter.values.filter((v) => v !== val)
      : [...filter.values, val];
    onUpdate({ values: newValues });
  };

  return (
    <div className="fb-row">
      <div className="fb-row-top">
        <select
          className="fb-select-col"
          value={filter.column}
          onChange={(e) => {
            const col = availableColumns.find(
              (c) => c.column_name === e.target.value,
            );
            onUpdate({
              column: e.target.value,
              type: col.data_type === "DATE" ? "date" : "category",
              values: [],
            });
          }}
        >
          {availableColumns.map((c) => (
            <option key={c.column_name}>{c.column_name}</option>
          ))}
        </select>
        <button className="fb-btn-remove" onClick={onRemove}>
          &times;
        </button>
      </div>

      <div className="fb-row-content">
        {filter.type === "date" ? (
          <div className="fb-date-grid">
            <input
              type="date"
              value={filter.dateFrom}
              onChange={(e) => onUpdate({ dateFrom: e.target.value })}
            />
            <input
              type="date"
              value={filter.dateTo}
              onChange={(e) => onUpdate({ dateTo: e.target.value })}
            />
          </div>
        ) : (
          <div className="fb-category-wrapper">
            {loading ? (
              <span className="fb-loading">Loading...</span>
            ) : (
              <div className="fb-pills">
                {options.map((opt) => (
                  <button
                    key={opt}
                    className={`fb-pill ${filter.values.includes(opt) ? "active" : ""}`}
                    onClick={() => toggleValue(opt)}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default FilterBuilder;
