import { useState, useEffect } from "react";
import "./AIQueryBox.css";

function AIQueryBox({ tableName, schema, onResults }) {
  const [question, setQuestion] = useState("");
  const [generating, setGenerating] = useState(false);
  const [result, setResult] = useState(null);
  const [ollamaStatus, setOllamaStatus] = useState(null);
  const [showSQL, setShowSQL] = useState(false);

  useEffect(() => {
    checkOllama();
  }, []);

  async function checkOllama() {
    try {
      const status = await window.electronAPI.ai.check();
      setOllamaStatus(status);
    } catch (error) {
      setOllamaStatus({
        success: false,
        available: false,
        error: error.message,
      });
    }
  }

  async function handleAskQuestion() {
    if (!question.trim()) {
      alert("Please enter a question");
      return;
    }

    if (!ollamaStatus?.available) {
      alert("Ollama is not running. Please start Ollama and try again.");
      return;
    }

    setGenerating(true);
    setResult(null);

    try {
      const aiResult = await window.electronAPI.ai.generate(
        question,
        tableName,
        schema,
      );

      setResult(aiResult);

      if (aiResult.success && onResults) {
        onResults(aiResult.data);
      }
    } catch (error) {
      console.error("AI query error:", error);
      setResult({
        success: false,
        error: error.message,
      });
    } finally {
      setGenerating(false);
    }
  }

  function handleKeyPress(e) {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      handleAskQuestion();
    }
  }

  const suggestedQuestions = [
    "Show total sales by region",
    "What are the top 10 products by revenue?",
    "Calculate average quantity by category",
    "Show me all records from last month",
  ];

  return (
    <div className="ai-query-box">
      <div className="ai-header">
        <div className="ai-title">
          <h3>AI Assistant</h3>
          <span
            className={`ai-status ${ollamaStatus?.available ? "online" : "offline"}`}
          >
            {ollamaStatus?.available ? "● Online" : "● Offline"}
          </span>
        </div>
        {!ollamaStatus?.available && (
          <button className="btn-check-ollama" onClick={checkOllama}>
            Check Status
          </button>
        )}
      </div>

      {!ollamaStatus?.available ? (
        <div className="ai-offline">
          <p className="offline-message">
            Ollama is not running or not accessible
          </p>
          <div className="offline-help">
            <strong>To use AI features:</strong>
            <ol>
              <li>
                Install Ollama:{" "}
                <a
                  href="https://ollama.ai"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  ollama.ai
                </a>
              </li>
              <li>
                Run: <code>ollama pull llama3:latest</code>
              </li>
              <li>
                Start: <code>ollama serve</code>
              </li>
              <li>Click "Check Status" above</li>
            </ol>
          </div>
        </div>
      ) : (
        <>
          <div className="suggested-questions">
            <span className="label">Try asking:</span>
            {suggestedQuestions.map((q, idx) => (
              <button
                key={idx}
                className="btn-suggested-question"
                onClick={() => setQuestion(q)}
              >
                {q}
              </button>
            ))}
          </div>

          <div className="ai-input-section">
            <textarea
              className="ai-input"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={handleKeyPress}
              placeholder="Ask a question in plain English... (e.g., 'Show total sales by region')"
              rows={3}
              disabled={generating}
            />
            <button
              className="btn-ask"
              onClick={handleAskQuestion}
              disabled={generating || !question.trim()}
            >
              {generating ? "Thinking..." : "Ask AI (Ctrl+Enter)"}
            </button>
          </div>

          {result && (
            <div
              className={`ai-result ${result.success ? "success" : "error"}`}
            >
              {result.success ? (
                <div className="result-success">
                  <div className="result-header">
                    <span className="result-icon">OK</span>
                    <span className="result-text">
                      Query successful: {result.rowCount} rows in{" "}
                      {result.executionTime}ms
                    </span>
                    <button
                      className="btn-toggle-sql"
                      onClick={() => setShowSQL(!showSQL)}
                    >
                      {showSQL ? "Hide SQL" : "Show SQL"}
                    </button>
                  </div>
                  {showSQL && (
                    <div className="generated-sql">
                      <strong>Generated SQL:</strong>
                      <pre>{result.sql}</pre>
                    </div>
                  )}
                </div>
              ) : (
                <div className="result-error">
                  <div className="result-header">
                    <span className="result-icon">ER</span>
                    <span className="result-text">Query failed</span>
                  </div>
                  <div className="error-message">{result.error}</div>
                  {result.sql && (
                    <div className="generated-sql">
                      <strong>Generated SQL (invalid):</strong>
                      <pre>{result.sql}</pre>
                    </div>
                  )}
                  {result.errors && result.errors.length > 0 && (
                    <ul className="error-list">
                      {result.errors.map((err, idx) => (
                        <li key={idx}>{err}</li>
                      ))}
                    </ul>
                  )}
                  <button className="btn-retry" onClick={handleAskQuestion}>
                    Retry
                  </button>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default AIQueryBox;
