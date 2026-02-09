import { ipcMain } from "electron";
import {
  saveDashboard,
  loadDashboard,
  deleteDashboard,
  dashboardExists,
} from "../../core/dashboard/store.js";
import {
  exportDashboard,
  importDashboard,
} from "../../core/dashboard/export.js";

export function registerDashboardHandlers() {
  ipcMain.handle("dashboard:save", async (event, datasetId, config) => {
    try {
      const result = saveDashboard(datasetId, config);
      return {
        success: true,
        ...result,
      };
    } catch (error) {
      console.error("Save dashboard error:", error);
      return {
        success: false,
        error: error.message,
      };
    }
  });

  ipcMain.handle("dashboard:load", async (event, datasetId) => {
    try {
      const dashboard = loadDashboard(datasetId);
      return {
        success: true,
        data: dashboard,
        exists: dashboard !== null,
      };
    } catch (error) {
      console.error("Load dashboard error:", error);
      return {
        success: false,
        error: error.message,
      };
    }
  });

  ipcMain.handle("dashboard:delete", async (event, datasetId) => {
    try {
      deleteDashboard(datasetId);
      return {
        success: true,
      };
    } catch (error) {
      console.error("Delete dashboard error:", error);
      return {
        success: false,
        error: error.message,
      };
    }
  });

  ipcMain.handle("dashboard:exists", async (event, datasetId) => {
    try {
      const exists = dashboardExists(datasetId);
      return {
        success: true,
        exists: exists,
      };
    } catch (error) {
      return {
        success: false,
        exists: false,
      };
    }
  });

  ipcMain.handle("dashboard:export", async (event, datasetId, datasetName) => {
    try {
      const result = await exportDashboard(datasetId, datasetName);
      return result;
    } catch (error) {
      console.error("Export dashboard error:", error);
      return {
        success: false,
        error: error.message,
      };
    }
  });

  ipcMain.handle("dashboard:import", async (event, datasetId) => {
    try {
      const result = await importDashboard(datasetId);
      return result;
    } catch (error) {
      console.error("Import dashboard error:", error);
      return {
        success: false,
        error: error.message,
      };
    }
  });

  console.log("Dashboard IPC handlers registered");
}
