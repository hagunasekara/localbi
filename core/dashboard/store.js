import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const STORAGE_DIR = path.join(__dirname, "../../storage");
const DASHBOARDS_DIR = path.join(STORAGE_DIR, "dashboards");

function ensureDashboardsDir() {
  if (!fs.existsSync(DASHBOARDS_DIR)) {
    fs.mkdirSync(DASHBOARDS_DIR, { recursive: true });
    console.log("Created dashboards directory");
  }
}

function getDashboardPath(datasetId) {
  return path.join(DASHBOARDS_DIR, `${datasetId}.json`);
}

export function saveDashboard(datasetId, dashboardConfig) {
  try {
    ensureDashboardsDir();

    const config = {
      ...dashboardConfig,
      datasetId: datasetId,
      updatedAt: new Date().toISOString(),
    };

    if (!dashboardConfig.createdAt) {
      config.createdAt = new Date().toISOString();
    }

    const filePath = getDashboardPath(datasetId);
    fs.writeFileSync(filePath, JSON.stringify(config, null, 2), "utf8");

    console.log(`Dashboard saved: ${datasetId}`);

    return {
      success: true,
      path: filePath,
    };
  } catch (error) {
    console.error("Failed to save dashboard:", error);
    throw new Error(`Failed to save dashboard: ${error.message}`);
  }
}

export function loadDashboard(datasetId) {
  try {
    const filePath = getDashboardPath(datasetId);

    if (!fs.existsSync(filePath)) {
      return null;
    }

    const data = fs.readFileSync(filePath, "utf8");
    const config = JSON.parse(data);

    console.log(`Dashboard loaded: ${datasetId}`);

    return config;
  } catch (error) {
    console.error("Failed to load dashboard:", error);
    throw new Error(`Failed to load dashboard: ${error.message}`);
  }
}

export function deleteDashboard(datasetId) {
  try {
    const filePath = getDashboardPath(datasetId);

    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      console.log(`Dashboard deleted: ${datasetId}`);
    }

    return { success: true };
  } catch (error) {
    console.error("Failed to delete dashboard:", error);
    throw new Error(`Failed to delete dashboard: ${error.message}`);
  }
}

export function dashboardExists(datasetId) {
  const filePath = getDashboardPath(datasetId);
  return fs.existsSync(filePath);
}

export function listDashboards() {
  try {
    ensureDashboardsDir();

    const files = fs.readdirSync(DASHBOARDS_DIR);
    const dashboards = files
      .filter((f) => f.endsWith(".json"))
      .map((f) => {
        const filePath = path.join(DASHBOARDS_DIR, f);
        const data = fs.readFileSync(filePath, "utf8");
        return JSON.parse(data);
      });

    return dashboards;
  } catch (error) {
    console.error("Failed to list dashboards:", error);
    return [];
  }
}

export function getDashboardsDir() {
  return DASHBOARDS_DIR;
}
