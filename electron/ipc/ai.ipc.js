import { ipcMain } from "electron";
import { checkOllamaHealth, generateSQL } from "../../core/ai/ollama.js";
import { buildSystemPrompt, buildUserPrompt } from "../../core/ai/prompt.js";
import { executeValidatedQuery } from "../../core/duckdb/query.js";

export function registerAIHandlers() {
  ipcMain.handle("ai:check", async () => {
    try {
      const health = await checkOllamaHealth();
      return {
        success: true,
        ...health,
      };
    } catch (error) {
      return {
        success: false,
        available: false,
        error: error.message,
      };
    }
  });

  ipcMain.handle("ai:generate", async (event, question, tableName, schema) => {
    try {
      console.log("AI Query:", question);

      // Build prompts
      const systemPrompt = buildSystemPrompt(tableName, schema);
      const userPrompt = buildUserPrompt(question);

      // Generate SQL
      const result = await generateSQL(userPrompt, systemPrompt);

      if (!result.success) {
        return {
          success: false,
          error: result.error,
        };
      }

      let sql = result.sql;

      // Clean up AI response
      sql = cleanAIResponse(sql);

      console.log("Generated SQL:", sql);

      const executeResult = await executeValidatedQuery(sql);

      return {
        success: executeResult.success,
        sql: sql,
        data: executeResult.data,
        rowCount: executeResult.rowCount,
        executionTime: executeResult.executionTime,
        error: executeResult.error,
        errors: executeResult.errors,
      };
    } catch (error) {
      console.error("AI generation error:", error);
      return {
        success: false,
        error: error.message,
      };
    }
  });

  console.log("AI IPC handlers registered");
}

function cleanAIResponse(sql) {
  // Remove markdown code blocks
  sql = sql.replace(/```sql\n?/gi, "");
  sql = sql.replace(/```\n?/g, "");

  // Remove comments
  sql = sql.replace(/--.*$/gm, "");
  sql = sql.replace(/\/\*[\s\S]*?\*\//g, "");

  // Remove extra whitespace
  sql = sql.trim();

  // Remove trailing semicolon
  sql = sql.replace(/;$/, "");

  return sql;
}
