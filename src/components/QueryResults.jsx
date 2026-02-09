import "./QueryResults.css";

function QueryResults({ data }) {
  if (!data || data.length === 0) {
    return (
      <div className="query-results">
        <div className="no-results">
          No results to display. Execute a query to see results here.
        </div>
      </div>
    );
  }

  const columns = Object.keys(data[0]);

  function formatValue(value) {
    if (value === null || value === undefined) return "-";
    if (typeof value === "number") return value.toLocaleString();
    if (typeof value === "boolean") return value ? "✓" : "✗";
    return String(value);
  }

  return (
    <div className="query-results">
      <div className="results-header">
        <h3>Query Results</h3>
        <span className="row-count">{data.length} rows</span>
      </div>

      <div className="results-table-container">
        <table className="results-table">
          <thead>
            <tr>
              <th className="row-num">#</th>
              {columns.map((col) => (
                <th key={col}>{col}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((row, idx) => (
              <tr key={idx}>
                <td className="row-num">{idx + 1}</td>
                {columns.map((col) => (
                  <td key={col}>{formatValue(row[col])}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default QueryResults;
