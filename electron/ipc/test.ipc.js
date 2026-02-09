import { ipcMain } from "electron";
import { executeQuery } from "../../core/duckdb/connection.js";

export function registerTestHandlers() {
  ipcMain.handle("ping", async () => {
    console.log("IPC: Received ping");
    return {
      success: true,
      message: "pong",
      timestamp: new Date().toISOString(),
    };
  });

  ipcMain.handle("db:test", async () => {
    try {
      console.log("IPC: Testing database query");

      const result = await executeQuery(`
        SELECT 
          'DuckDB is working!' as message,
          42 as answer,
          CURRENT_TIMESTAMP as timestamp
      `);

      console.log("IPC: Database query successful");

      return {
        success: true,
        data: result[0],
      };
    } catch (error) {
      console.error("IPC: Database query failed:", error);
      return {
        success: false,
        error: error.message,
      };
    }
  });

  console.log("Test IPC handlers registered");
}
