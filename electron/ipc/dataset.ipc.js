import { ipcMain, dialog } from "electron";
import { importCSV, getDatasetSchema } from "../../core/duckdb/importer.js";
import { executeQuery } from "../../core/duckdb/connection.js";
import { executeValidatedQuery } from "../../core/duckdb/query.js";
import fs from "fs";
import { parse } from "csv-parse";

export function registerDatasetHandlers() {
  ipcMain.handle("dataset:upload", async () => {
    try {
      const result = await dialog.showOpenDialog({
        properties: ["openFile"],
        filters: [
          { name: "CSV Files", extensions: ["csv"] },
          { name: "All Files", extensions: ["*"] },
        ],
      });

      if (result.canceled || result.filePaths.length === 0) {
        return { success: false, canceled: true };
      }

      const filePath = result.filePaths[0];
      const fileName = filePath.split(/[\\/]/).pop().replace(".csv", "");

      const rows = [];
      const parser = fs
        .createReadStream(filePath)
        .pipe(parse({ columns: true, skip_empty_lines: true }));

      for await (const row of parser) {
        rows.push(row);
      }

      const processRow = async (row) => {
        return row;
      };

      const chunkSize = 500;
      for (let i = 0; i < rows.length; i += chunkSize) {
        const chunk = rows.slice(i, i + chunkSize);
        await Promise.all(chunk.map((row) => processRow(row)));
      }

      const importResult = await importCSV(filePath, fileName);

      return { success: true, data: importResult };
    } catch (error) {
      console.error("Dataset upload error:", error);
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle("dataset:list", async () => {
    try {
      const datasets = await executeQuery(`
        SELECT id, name, table_name, created_at, row_count, column_count, file_size_bytes
        FROM _metadata_datasets
        ORDER BY created_at DESC
      `);
      return { success: true, data: datasets };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle("dataset:get", async (event, datasetId) => {
    try {
      const dataset = await executeQuery(
        "SELECT * FROM _metadata_datasets WHERE id = ?",
        [datasetId],
      );
      if (!dataset?.length) throw new Error("Dataset not found");
      const schema = await getDatasetSchema(dataset[0].table_name);
      return { success: true, data: { ...dataset[0], schema } };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle("dataset:delete", async (event, datasetId) => {
    try {
      const dataset = await executeQuery(
        "SELECT table_name FROM _metadata_datasets WHERE id = ?",
        [datasetId],
      );
      if (!dataset?.length) throw new Error("Dataset not found");
      const tableName = dataset[0].table_name;
      await executeQuery(`DROP TABLE IF EXISTS "${tableName}"`);
      await executeQuery("DELETE FROM _metadata_datasets WHERE id = ?", [
        datasetId,
      ]);
      return { success: true, message: "Dataset deleted successfully" };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle(
    "dataset:preview-data",
    async (event, datasetId, limit = 100) => {
      try {
        const dataset = await executeQuery(
          "SELECT table_name FROM _metadata_datasets WHERE id = ?",
          [datasetId],
        );
        if (!dataset?.length) throw new Error("Dataset not found");
        const data = await executeQuery(
          `SELECT * FROM "${dataset[0].table_name}" LIMIT ?`,
          [limit],
        );
        return { success: true, data };
      } catch (error) {
        return { success: false, error: error.message };
      }
    },
  );

  ipcMain.handle("query:execute", async (event, sql) => {
    try {
      const result = await executeValidatedQuery(sql);
      return result;
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  console.log("Dataset IPC handlers registered");
}
