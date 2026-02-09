import { useState } from "react";
import "./SQLEditor.css";

function SQLEditor({ tableName, onResults }) {
  const [sql, setSQL] = useState(`SELECT * FROM "${tableName}" LIMIT 100`);
  const [executing, setExecuting] = useState(false);
  const [result, setResult] = useState(null);

  const suggestedQueries = [
    {
      name: "View All Data",
      sql: `SELECT * FROM "${tableName}" LIMIT 100`,
    },
    {
      name: "Count Rows",
      sql: `SELECT COUNT(*) as total_rows FROM "${tableName}"`,
    },
    {
      name: "Sample Data",
      sql: `SELECT * FROM "${tableName}" LIMIT 10`,
    },
  ];

  async function handleExecute() {
    if (!sql.trim()) {
      alert("Please enter a SQL query");
      return;
    }

    setExecuting(true);
    setResult(null);

    try {
      const queryResult = await window.electronAPI.query.execute(sql);

      setResult(queryResult);

      if (queryResult.success && onResults) {
        onResults(queryResult.data);
      }
    } catch (error) {
      console.error("Query error:", error);
      setResult({
        success: false,
        error: error.message,
      });
    } finally {
      setExecuting(false);
    }
  }

  function handleKeyPress(e) {
    // Ctrl+Enter or Cmd+Enter to execute
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      handleExecute();
    }
  }

  function useSuggestedQuery(suggestedSQL) {
    setSQL(suggestedSQL);
    setResult(null);
  }

  return (
    <div className="sql-editor">
      <div className="editor-header">
        <h3>SQL Query Editor</h3>
        <div className="editor-actions">
          <button
            className="btn-execute"
            onClick={handleExecute}
            disabled={executing}
          >
            {executing ? "Executing..." : "▶Execute (Ctrl+Enter)"}
          </button>
        </div>
      </div>

      <div className="suggested-queries">
        <span className="label">Quick queries:</span>
        {suggestedQueries.map((query, idx) => (
          <button
            key={idx}
            className="btn-suggested"
            onClick={() => useSuggestedQuery(query.sql)}
          >
            {query.name}
          </button>
        ))}
      </div>

      <textarea
        className="sql-input"
        value={sql}
        onChange={(e) => setSQL(e.target.value)}
        onKeyDown={handleKeyPress}
        placeholder="Enter SQL query (SELECT only)..."
        spellCheck={false}
      />

      {result && (
        <div className={`query-result ${result.success ? "success" : "error"}`}>
          {result.success ? (
            <div className="result-success">
              <div className="result-header">
                <span className="result-icon">OK</span>
                <span className="result-text">
                  Query successful: {result.rowCount} rows returned in{" "}
                  {result.executionTime}ms
                </span>
              </div>
            </div>
          ) : (
            <div className="result-error">
              <div className="result-header">
                <span className="result-icon">ER</span>
                <span className="result-text">Query failed</span>
              </div>
              <div className="error-message">{result.error}</div>
              {result.errors && result.errors.length > 0 && (
                <ul className="error-list">
                  {result.errors.map((err, idx) => (
                    <li key={idx}>{err}</li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      )}

      <div className="editor-help">
        <strong>Tips:</strong>
        <ul>
          <li>Only SELECT queries are allowed</li>
          <li>Blocked: DROP, DELETE, UPDATE, INSERT, CREATE</li>
          <li>Press Ctrl+Enter to execute</li>
          <li>Use LIMIT to prevent large result sets</li>
        </ul>
      </div>
    </div>
  );
}

export default SQLEditor;
