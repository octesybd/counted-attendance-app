const { app, BrowserWindow, Tray, Menu, powerMonitor } = require("electron");
const path = require("path");
const fs = require("fs");
const express = require("express");

let mainWindow = null;
let tray = null;
let server = null;

function startEmbeddedServer() {
  return new Promise((resolve) => {
    const srv = express();
    srv.use(express.json({ limit: "1mb" }));

    srv.get("/api/health", (_req, res) => {
      res.json({
        ok: true,
        app: "Counted",
        poweredBy: "Octesy",
        runtime: "electron",
      });
    });

    srv.post("/api/notify/slack", async (req, res) => {
      const { webhookUrl, text } = req.body || {};
      if (
        !webhookUrl ||
        !String(webhookUrl).startsWith("https://hooks.slack.com/")
      ) {
        return res
          .status(400)
          .json({ ok: false, error: "Invalid Slack webhook URL." });
      }
      try {
        const r = await fetch(webhookUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: String(text || "").slice(0, 3000) }),
        });
        res.status(r.ok ? 200 : 502).json({ ok: r.ok, status: r.status });
      } catch (e) {
        res.status(502).json({ ok: false, error: e.message });
      }
    });

    const distDir = path.join(__dirname, "..", "dist");
    srv.use(express.static(distDir));
    srv.get("*", (_req, res) => {
      const idx = path.join(distDir, "index.html");
      if (fs.existsSync(idx)) res.sendFile(idx);
      else res.status(404).send("Run npm run build first.");
    });

    server = srv.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve(addr.port);
    });
  });
}

async function createWindow() {
  const port = await startEmbeddedServer();
  const iconPath = path.join(__dirname, "..", "public", "pwa-192x192.png");

  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    title: "Counted — Every One. Every hour.",
    icon: iconPath,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.setMenuBarVisibility(false);
  await mainWindow.loadURL(`http://127.0.0.1:${port}`);

  // Native System Tray
  tray = new Tray(iconPath);
  tray.setToolTip("Counted — Powered by Octesy");
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: "Open Counted", click: () => mainWindow.show() },
      { type: "separator" },
      { label: "Quit", click: () => app.quit() },
    ]),
  );
  tray.on("double-click", () => mainWindow.show());

  // Optional OS Idle Hook monitor
  setInterval(() => {
    const idleSec = powerMonitor.getSystemIdleTime();
    if (idleSec >= 300 && mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.executeJavaScript(
        `window.dispatchEvent(new CustomEvent('counted-os-idle', { detail: { seconds: ${idleSec} } }))`,
      );
    }
  }, 30000);
}

app.whenReady().then(createWindow);
app.on("window-all-closed", () => {
  if (server) server.close();
  if (process.platform !== "darwin") app.quit();
});
