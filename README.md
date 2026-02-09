Just shipped LocalBI – an offline-first BI tool that's fundamentally different from the cloud alternatives.

Here's what actually happens under the hood:

** Dashboard & Chart Persistence**
Every dashboard you build gets saved as JSON to your local filesystem. Switch between datasets, close the app, come back weeks later – your entire dashboard configuration persists exactly as you left it. Multiple chart types (bar, line, pie, table) with independent filters on each chart. No API calls, no cloud sync delays.

** 100% Local AI Queries**
Type "Show me sales by region for Q4" and it converts to SQL instantly – but here's the key: Ollama runs on your machine with Llama 3.1. Your question never touches OpenAI, Anthropic, or any external API. The LLM sees your table schema and generates SQL that runs directly against DuckDB. Context isolation at the architecture level.

** Real-time SQL Execution**
Every query (AI-generated or manually written) runs against DuckDB – a columnar database optimized for analytics. No network roundtrips. No database server uptime dependencies. Sub-100ms query times on datasets with millions of rows. The whitelist validator ensures only SELECT queries execute.

** Complete Data Residency**
You import a CSV. It becomes a table in `storage/analytics.duckdb`. Every dashboard, every filter, every chart configuration lives in `storage/dashboards/{datasetId}.json`. Your data never leaves your machine. Not even for analytics. Not even for backup.

The stack:
• **Electron** – Desktop app, no browser required
• **React 18** – Smooth, responsive UI
• **DuckDB** – Local OLAP database (in-process)
• **Ollama** – Local LLM inference (Llama 3.1:7b)
• **Recharts** – Interactive chart library

Why this matters:
 Zero external dependencies (works completely offline)
 No per-seat licensing
 No API rate limits or costs
 Data privacy by architecture, not policy
 Sub-second query performance

For data teams that need control, speed, and privacy – not marketing promises.
