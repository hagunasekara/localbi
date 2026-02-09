import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("electronAPI", {
  // Test functions
  ping: () => ipcRenderer.invoke("ping"),
  testDatabase: () => ipcRenderer.invoke("db:test"),

  // Dataset Management
  dataset: {
    upload: () => ipcRenderer.invoke("dataset:upload"),
    list: () => ipcRenderer.invoke("dataset:list"),
    get: (id) => ipcRenderer.invoke("dataset:get", id),
    delete: (id) => ipcRenderer.invoke("dataset:delete", id),
    previewData: (id, limit) =>
      ipcRenderer.invoke("dataset:preview-data", id, limit),
  },

  // Query Execution
  query: {
    execute: (sql) => ipcRenderer.invoke("query:execute", sql),
  },

  // AI Query Generation
  ai: {
    check: () => ipcRenderer.invoke("ai:check"),
    generate: (question, tableName, schema) =>
      ipcRenderer.invoke("ai:generate", question, tableName, schema),
  },

  // Dashboard Management
  dashboard: {
    save: (datasetId, config) =>
      ipcRenderer.invoke("dashboard:save", datasetId, config),
    load: (datasetId) => ipcRenderer.invoke("dashboard:load", datasetId),
    delete: (datasetId) => ipcRenderer.invoke("dashboard:delete", datasetId),
    exists: (datasetId) => ipcRenderer.invoke("dashboard:exists", datasetId),
    export: (datasetId, datasetName) =>
      ipcRenderer.invoke("dashboard:export", datasetId, datasetName),
    import: (datasetId) => ipcRenderer.invoke("dashboard:import", datasetId),
  },
});

console.log("Preload: IPC bridge initialized");
