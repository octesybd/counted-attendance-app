import { doc, serverTimestamp, setDoc, updateDoc } from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "../firebase";
import type { OfflineQueueItem } from "../types";

const QUEUE_KEY = "belasync_offline_queue_v1";

export async function generateIntegrityHash(input: string): Promise<string> {
  try {
    if (typeof crypto !== "undefined" && crypto.subtle) {
      const encoder = new TextEncoder();
      const data = encoder.encode(input);
      const hashBuffer = await crypto.subtle.digest("SHA-256", data);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      return (
        "sha256_" +
        hashArray
          .slice(0, 8)
          .map((b) => b.toString(16).padStart(2, "0"))
          .join("")
      );
    }
  } catch {
    // Fallback deterministic hash if WebCrypto is unavailable
  }
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `sha256_${(h >>> 0).toString(16).padStart(8, "0")}`;
}

export function getOfflineQueue(): OfflineQueueItem[] {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function enqueueOfflineItem(item: OfflineQueueItem): OfflineQueueItem[] {
  const current = getOfflineQueue();
  const next = [...current, item];
  localStorage.setItem(QUEUE_KEY, JSON.stringify(next));
  return next;
}

export function clearOfflineQueue(): void {
  localStorage.removeItem(QUEUE_KEY);
}

export async function flushOfflineQueue(): Promise<{
  synced: number;
  remaining: OfflineQueueItem[];
}> {
  const queue = getOfflineQueue();
  if (queue.length === 0) return { synced: 0, remaining: [] };

  const remaining: OfflineQueueItem[] = [];
  let synced = 0;

  for (const item of queue) {
    try {
      const ref = doc(db, item.collection, item.docId);
      if (item.action === "create") {
        await setDoc(ref, {
          ...item.payload,
          syncedOffline: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(ref, {
          ...item.payload,
          syncedOffline: true,
          updatedAt: serverTimestamp(),
        });
      }
      synced += 1;
    } catch (error) {
      remaining.push(item);
      if (
        error instanceof Error &&
        error.message.includes("Missing or insufficient permissions")
      ) {
        handleFirestoreError(
          error,
          OperationType.WRITE,
          `${item.collection}/${item.docId}`,
        );
      }
    }
  }

  localStorage.setItem(QUEUE_KEY, JSON.stringify(remaining));
  return { synced, remaining };
}

export function downloadAutoStartScript(
  platform: "windows" | "mac" | "linux" | "electron",
  appUrl: string,
): void {
  let filename = "Counted-Startup.bat";
  let content = "";

  if (platform === "windows") {
    filename = "Counted-Desktop-Startup.bat";
    content = `@echo off\r\n:: Counted - Every One. Every hour. (Powered by Octesy)\r\n:: Place in shell:startup to launch Clock ON automatically on Windows login\r\nstart "" msedge --app="${appUrl}?mode=desktop&autostart=1"\r\n`;
  } else if (platform === "mac") {
    filename = "com.octesy.counted.plist";
    content = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
  <dict>
    <key>Label</key>
    <string>com.octesy.counted</string>
    <key>ProgramArguments</key>
    <array>
      <string>/usr/bin/open</string>
      <string>-a</string>
      <string>Google Chrome</string>
      <string>--args</string>
      <string>--app=${appUrl}?mode=desktop&amp;autostart=1</string>
    </array>
    <key>RunAtLoad</key>
    <true/>
  </dict>
</plist>
`;
  } else if (platform === "electron") {
    filename = "main.cjs";
    content = `// Counted Desktop Shell (.exe) — Powered by Octesy
// Embedded server, zero auto-DevTools, Tray & PowerMonitor IPC, GitHub Releases autoUpdater
const { app, BrowserWindow, Tray, Menu, powerMonitor, nativeImage, ipcMain, shell } = require('electron');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

let autoUpdater = null;
try { ({ autoUpdater } = require('electron-updater')); } catch {}

let mainWindow = null;
let tray = null;
let localServer = null;

function createWindow() {
  const preloadPath = path.join(__dirname, 'preload.cjs');
  mainWindow = new BrowserWindow({
    width: 1380,
    height: 860,
    minWidth: 1024,
    minHeight: 680,
    title: 'Counted — Every One. Every hour.',
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      ...(fs.existsSync(preloadPath) ? { preload: preloadPath } : {}),
    },
  });
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('http://') || url.startsWith('mailto:')) shell.openExternal(url);
    return { action: 'deny' };
  });

  const distIndex = path.join(__dirname, 'dist', 'index.html');
  if (app.isPackaged && fs.existsSync(distIndex)) {
    const server = http.createServer((req, res) => {
      const p = (req.url || '/').split('?')[0];
      const file = p === '/' ? distIndex : path.join(__dirname, 'dist', p);
      fs.createReadStream(fs.existsSync(file) && !fs.statSync(file).isDirectory() ? file : distIndex).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      localServer = server;
      mainWindow.loadURL('http://127.0.0.1:' + server.address().port);
    });
  } else {
    mainWindow.loadURL('${appUrl}');
  }

  setInterval(() => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('counted:os-idle', { idleSeconds: powerMonitor.getSystemIdleTime(), locked: false });
    }
  }, 5000);
  powerMonitor.on('lock-screen', () => mainWindow?.webContents.send('counted:os-idle', { idleSeconds: 9999, locked: true }));
  powerMonitor.on('unlock-screen', () => mainWindow?.webContents.send('counted:os-idle', { idleSeconds: 0, locked: false }));
}

app.whenReady().then(() => {
  if (app.isPackaged) app.setLoginItemSettings({ openAtLogin: true });
  createWindow();
  tray = new Tray(nativeImage.createEmpty());
  tray.setToolTip('Counted — Powered by Octesy');
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Clock ON Terminal', click: () => { mainWindow?.show(); mainWindow?.webContents.send('counted:tray-action', 'clock-in'); } },
    { label: 'Clock OUT Shift', click: () => { mainWindow?.show(); mainWindow?.webContents.send('counted:tray-action', 'clock-out'); } },
    { type: 'separator' },
    { label: 'Quit', click: () => app.quit() },
  ]));
  if (autoUpdater && app.isPackaged) autoUpdater.checkForUpdatesAndNotify().catch(() => {});
});
app.on('window-all-closed', () => { localServer?.close(); if (process.platform !== 'darwin') app.quit(); });
`;
  } else {
    filename = "counted-desktop.desktop";
    content = `[Desktop Entry]
Type=Application
Name=Counted Desktop Attendance
Comment=Every One. Every hour. — Powered by Octesy
Exec=google-chrome --app=${appUrl}?mode=desktop&autostart=1
Terminal=false
X-GNOME-Autostart-enabled=true
`;
  }

  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
