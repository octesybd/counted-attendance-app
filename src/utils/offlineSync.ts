import { doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type { OfflineQueueItem } from '../types';

const QUEUE_KEY = 'belasync_offline_queue_v1';

export async function generateIntegrityHash(input: string): Promise<string> {
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      const encoder = new TextEncoder();
      const data = encoder.encode(input);
      const hashBuffer = await crypto.subtle.digest('SHA-256', data);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      return (
        'sha256_' +
        hashArray
          .slice(0, 8)
          .map((b) => b.toString(16).padStart(2, '0'))
          .join('')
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
  return `sha256_${(h >>> 0).toString(16).padStart(8, '0')}`;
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

export async function flushOfflineQueue(): Promise<{ synced: number; remaining: OfflineQueueItem[] }> {
  const queue = getOfflineQueue();
  if (queue.length === 0) return { synced: 0, remaining: [] };

  const remaining: OfflineQueueItem[] = [];
  let synced = 0;

  for (const item of queue) {
    try {
      const ref = doc(db, item.collection, item.docId);
      if (item.action === 'create') {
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
      if (error instanceof Error && error.message.includes('Missing or insufficient permissions')) {
        handleFirestoreError(error, OperationType.WRITE, `${item.collection}/${item.docId}`);
      }
    }
  }

  localStorage.setItem(QUEUE_KEY, JSON.stringify(remaining));
  return { synced, remaining };
}

export function downloadAutoStartScript(platform: 'windows' | 'mac' | 'linux' | 'electron', appUrl: string): void {
  let filename = 'Counted-Startup.bat';
  let content = '';

  if (platform === 'windows') {
    filename = 'Counted-Desktop-Startup.bat';
    content = `@echo off\r\n:: Counted - Every One. Every hour. (Powered by Octesy)\r\n:: Place in shell:startup to launch Clock ON automatically on Windows login\r\nstart "" msedge --app="${appUrl}?mode=desktop&autostart=1"\r\n`;
  } else if (platform === 'mac') {
    filename = 'com.octesy.counted.plist';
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
  } else if (platform === 'electron') {
    filename = 'counted-electron-main.cjs';
    content = `// Counted — Every One. Every hour. (Powered by Octesy)
// Electron wrapper entry point to package Counted into a standalone Windows .exe / macOS .dmg
// Run: npm i -D electron electron-builder && npx electron-builder --win nsis
const { app, BrowserWindow, powerMonitor } = require('electron');
const path = require('path');

app.setLoginItemSettings({ openAtLogin: true });

function createWindow() {
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    title: 'Counted — Every One. Every hour.',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  win.loadFile(path.join(__dirname, 'dist', 'index.html'));

  powerMonitor.on('suspend', () => win.webContents.send('system-idle', true));
  powerMonitor.on('resume', () => win.webContents.send('system-idle', false));
}

app.whenReady().then(createWindow);
`;
  } else {
    filename = 'counted-desktop.desktop';
    content = `[Desktop Entry]
Type=Application
Name=Counted Desktop Attendance
Comment=Every One. Every hour. — Powered by Octesy
Exec=google-chrome --app=${appUrl}?mode=desktop&autostart=1
Terminal=false
X-GNOME-Autostart-enabled=true
`;
  }

  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
