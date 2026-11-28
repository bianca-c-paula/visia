// ponte mínima entre o visual (web/app.js) e o app Electron
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("visia", {
  platform: "electron",
  log: (msg) => ipcRenderer.send("visia-log", String(msg)),
});
