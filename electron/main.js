// Visia para Windows: janela Electron que carrega o mesmo visual (web/) e
// captura o som do sistema (loopback), sem precisar instalar driver.
const { app, BrowserWindow, session, desktopCapturer, protocol, net, ipcMain } = require("electron");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

const WEB_ROOT = path.join(__dirname, "..", "web");

// app://visia/... serve os arquivos de web/ como origem segura (módulos ES, fetch, captura)
protocol.registerSchemesAsPrivileged([
  { scheme: "app", privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } },
]);

let logFile;
function log(msg) {
  try {
    fs.appendFileSync(logFile, `${msg}\n`);
  } catch {}
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 720,
    title: "Visia",
    backgroundColor: "#04060a",
    autoHideMenuBar: true,
    icon: path.join(__dirname, "..", "build", "icon.png"),
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      sandbox: true,
    },
  });

  // getDisplayMedia → tela principal + áudio do sistema (loopback do Windows)
  session.defaultSession.setDisplayMediaRequestHandler((_req, callback) => {
    desktopCapturer
      .getSources({ types: ["screen"] })
      .then((sources) => callback({ video: sources[0], audio: "loopback" }))
      .catch((e) => {
        log(`captura falhou: ${e.message}`);
        callback({});
      });
  });

  // F = tela cheia, Esc sai da tela cheia, Q = sair (as outras teclas o visual resolve)
  win.webContents.on("before-input-event", (event, input) => {
    if (input.type !== "keyDown" || input.control || input.alt || input.meta) return;
    const k = input.key.toLowerCase();
    if (k === "f") {
      win.setFullScreen(!win.isFullScreen());
      event.preventDefault();
    } else if (k === "escape" && win.isFullScreen()) {
      win.setFullScreen(false);
      event.preventDefault();
    } else if (k === "q") {
      app.quit();
    }
  });

  win.loadURL("app://visia/index.html");
}

app.whenReady().then(() => {
  logFile = path.join(app.getPath("logs"), "visia.log");
  fs.mkdirSync(path.dirname(logFile), { recursive: true });
  fs.writeFileSync(logFile, `-- boot ${new Date().toISOString()} --\n`);
  ipcMain.on("visia-log", (_e, msg) => log(`js: ${msg}`));

  protocol.handle("app", (req) => {
    const rel = decodeURIComponent(new URL(req.url).pathname);
    const file = path.normalize(path.join(WEB_ROOT, rel));
    if (!file.startsWith(WEB_ROOT)) return new Response("not found", { status: 404 });
    return net.fetch(pathToFileURL(file).toString());
  });

  createWindow();
});

app.on("window-all-closed", () => app.quit());
