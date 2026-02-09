import { app, BrowserWindow } from "electron";
import path from "path";
import { fileURLToPath } from "url";
import { initDatabase, closeDatabase } from "../core/duckdb/connection.js";
import { registerTestHandlers } from "./ipc/test.ipc.js";
import { registerDatasetHandlers } from "./ipc/dataset.ipc.js";
import { registerAIHandlers } from "./ipc/ai.ipc.js";
import { registerDashboardHandlers } from "./ipc/dashboard.ipc.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false,
    },
  });

  mainWindow.maximize();

  const isDev = !app.isPackaged;

  if (isDev) {
    mainWindow.loadURL("http://localhost:5173");
  }

  console.log("Electron window created");
  console.log("Press F12 to open DevTools");
}

app.whenReady().then(async () => {
  try {
    // Initialize DuckDB first
    await initDatabase();
    console.log("DuckDB ready");

    // Register IPC handlers
    registerTestHandlers();
    registerDatasetHandlers();
    registerAIHandlers();
    registerDashboardHandlers();
    console.log("IPC handlers registered");

    // Then create window
    createWindow();

    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
      }
    });
  } catch (error) {
    console.error("Initialization error:", error);
    app.quit();
  }
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("quit", async () => {
  // Close DuckDB gracefully on quit
  await closeDatabase();
});
