import fs from "fs";
import { dialog } from "electron";
import { loadDashboard, saveDashboard } from "./store.js";

export async function exportDashboard(datasetId, datasetName) {
  try {
    const dashboard = loadDashboard(datasetId);

    if (!dashboard) {
      throw new Error("No dashboard found to export");
    }

    const result = await dialog.showSaveDialog({
      title: "Export Dashboard",
      defaultPath: `${datasetName.replace(/[^a-z0-9]/gi, "_")}_dashboard.json`,
      filters: [
        { name: "JSON Files", extensions: ["json"] },
        { name: "All Files", extensions: ["*"] },
      ],
    });

    if (result.canceled) {
      return { success: false, canceled: true };
    }

    fs.writeFileSync(
      result.filePath,
      JSON.stringify(dashboard, null, 2),
      "utf8",
    );

    console.log(`Dashboard exported to: ${result.filePath}`);

    return {
      success: true,
      path: result.filePath,
    };
  } catch (error) {
    console.error("Export failed:", error);
    throw new Error(`Export failed: ${error.message}`);
  }
}

export async function importDashboard(targetDatasetId) {
  try {
    const result = await dialog.showOpenDialog({
      title: "Import Dashboard",
      filters: [
        { name: "JSON Files", extensions: ["json"] },
        { name: "All Files", extensions: ["*"] },
      ],
      properties: ["openFile"],
    });

    if (result.canceled || result.filePaths.length === 0) {
      return { success: false, canceled: true };
    }

    const filePath = result.filePaths[0];

    const data = fs.readFileSync(filePath, "utf8");
    const dashboard = JSON.parse(data);

    if (!dashboard.charts || !Array.isArray(dashboard.charts)) {
      throw new Error("Invalid dashboard format: missing charts array");
    }

    dashboard.datasetId = targetDatasetId;
    dashboard.importedAt = new Date().toISOString();

    saveDashboard(targetDatasetId, dashboard);

    console.log(`Dashboard imported from: ${filePath}`);

    return {
      success: true,
      dashboard: dashboard,
    };
  } catch (error) {
    console.error("Import failed:", error);
    throw new Error(`Import failed: ${error.message}`);
  }
}
