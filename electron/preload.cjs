// electron/preload.cjs — Secure IPC bridge between Electron Main Process and Counted React UI
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("countedDesktop", {
  isElectron: true,
  platform: process.platform,
  getAppVersion: () => ipcRenderer.invoke("counted:get-version"),
  checkForUpdates: () => ipcRenderer.invoke("counted:check-updates"),
  installUpdate: () => ipcRenderer.invoke("counted:install-update"),
  onTrayAction: (callback) => {
    if (typeof callback !== "function") return () => {};
    const handler = (_event, action) => callback(action);
    ipcRenderer.on("counted:tray-action", handler);
    return () => ipcRenderer.removeListener("counted:tray-action", handler);
  },
  onOsIdleUpdate: (callback) => {
    if (typeof callback !== "function") return () => {};
    const handler = (_event, payload) => callback(payload);
    ipcRenderer.on("counted:os-idle", handler);
    return () => ipcRenderer.removeListener("counted:os-idle", handler);
  },
  onUpdateStatus: (callback) => {
    if (typeof callback !== "function") return () => {};
    const handler = (_event, status) => callback(status);
    ipcRenderer.on("counted:updater-status", handler);
    return () => ipcRenderer.removeListener("counted:updater-status", handler);
  },
});
