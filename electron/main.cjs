// main.cjs — Counted Desktop Wrapper (Root folder, alongside package.json)
const { app, BrowserWindow, shell } = require('electron');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const DEV_PORT = Number(process.env.PORT) || 3000;
const DEV_URL = `http://127.0.0.1:${DEV_PORT}`;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
};

let mainWindow = null;
let localServer = null;

function resolveDistDir() {
  const candidates = [
    path.join(__dirname, 'dist'),
    path.join(__dirname, '..', 'dist'),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, 'index.html'))) {
      return dir;
    }
  }
  return null;
}

function isUrlReachable(url, timeoutMs = 1200) {
  return new Promise((resolve) => {
    const req = http.get(`${url}/api/health`, (res) => {
      res.resume();
      resolve(res.statusCode >= 200 && res.statusCode < 500);
    });
    req.setTimeout(timeoutMs, () => {
      req.destroy();
      resolve(false);
    });
    req.on('error', () => resolve(false));
  });
}

async function waitForDevServer(url, maxWaitMs = 10000) {
  const started = Date.now();
  while (Date.now() - started < maxWaitMs) {
    if (await isUrlReachable(url, 800)) {
      return true;
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  return false;
}

function startStaticProductionServer(distDir) {
  return new Promise((resolve, reject) => {
    const server = http.createServer(async (req, res) => {
      try {
        const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
        const pathname = decodeURIComponent(reqUrl.pathname);

        if (req.method === 'GET' && pathname === '/api/health') {
          res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ ok: true, app: 'Counted', poweredBy: 'Octesy' }));
          return;
        }

        if (req.method === 'POST' && pathname === '/api/notify/slack') {
          const chunks = [];
          for await (const chunk of req) chunks.push(chunk);
          let payload = {};
          try {
            payload = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
          } catch {
            payload = {};
          }
          const { webhookUrl, text } = payload;
          if (
            !webhookUrl ||
            typeof webhookUrl !== 'string' ||
            !webhookUrl.startsWith('https://hooks.slack.com/')
          ) {
            res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ ok: false, error: 'Invalid Slack webhook URL.' }));
            return;
          }
          if (!text || typeof text !== 'string') {
            res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ ok: false, error: 'Message text is required.' }));
            return;
          }
          const upstream = await fetch(webhookUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: text.slice(0, 3000) }),
          });
          res.writeHead(upstream.ok ? 200 : 502, {
            'Content-Type': 'application/json; charset=utf-8',
          });
          res.end(JSON.stringify({ ok: upstream.ok, status: upstream.status }));
          return;
        }

        const safeRelPath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
        let filePath = path.resolve(distDir, safeRelPath);

        if (!filePath.startsWith(path.resolve(distDir) + path.sep) && filePath !== path.resolve(distDir, 'index.html')) {
          filePath = path.join(distDir, 'index.html');
        }

        if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
          filePath = path.join(distDir, 'index.html');
        }

        const ext = path.extname(filePath).toLowerCase();
        res.writeHead(200, {
          'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
        });
        fs.createReadStream(filePath).pipe(res);
      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end(err instanceof Error ? err.message : 'Internal server error');
      }
    });

    server.on('error', reject);
    // Use port 0 so Electron always binds a free local port even if 3000 is busy
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, url: `http://127.0.0.1:${addr.port}` });
    });
  });
}

function getSetupErrorDataUrl() {
  const html = `<!doctype html>
  <html>
    <body style="font-family:system-ui,sans-serif;background:#09090b;color:#f4f4f5;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;padding:24px;">
      <div style="max-width:460px;background:#18181b;border:1px solid #27272a;border-radius:14px;padding:24px;">
        <h2 style="margin:0 0 8px;color:#2dd4bf;">Counted server not running</h2>
        <p style="margin:0 0 14px;color:#a1a1aa;font-size:14px;line-height:1.5;">
          Could not connect to <strong>http://localhost:${DEV_PORT}</strong> and no <strong>dist/</strong> build was found.
        </p>
        <p style="margin:0;color:#d4d4d8;font-size:13px;line-height:1.6;">
          Run <code>npm run dev</code> in Terminal 1 before starting Electron, or run <code>npm run build</code> first.
        </p>
      </div>
    </body>
  </html>`;
  return `data:text/html;charset=utf-8,${encodeURIComponent(html)}`;
}

async function createWindow() {
  const iconCandidates = [
    path.join(__dirname, 'public', 'pwa-512x512.png'),
    path.join(__dirname, 'dist', 'pwa-512x512.png'),
  ];
  const iconPath = iconCandidates.find((p) => fs.existsSync(p));

  mainWindow = new BrowserWindow({
    width: 1366,
    height: 860,
    minWidth: 1024,
    minHeight: 680,
    title: 'Counted — Every One. Every hour.',
    autoHideMenuBar: true,
    show: false,
    ...(iconPath ? { icon: iconPath } : {}),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  // Never auto-open DevTools; open external links (WhatsApp, Gmail, Google Maps) in OS browser
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http://127.0.0.1') || url.startsWith('http://localhost')) {
      return { action: 'allow' };
    }
    if (url.startsWith('https://') || url.startsWith('http://') || url.startsWith('mailto:')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  const distDir = resolveDistDir();
  const useDevServer = !app.isPackaged && process.env.ELECTRON_WAIT_DEV === '1';

  if (!app.isPackaged) {
    const devReady = useDevServer
      ? await waitForDevServer(DEV_URL, 10000)
      : await isUrlReachable(DEV_URL, 800);

    if (devReady) {
      await mainWindow.loadURL(DEV_URL);
      return;
    }
  }

  if (distDir) {
    const started = await startStaticProductionServer(distDir);
    localServer = started.server;
    await mainWindow.loadURL(started.url);
    return;
  }

  await mainWindow.loadURL(getSetupErrorDataUrl());
  mainWindow.show();
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(createWindow);

  app.on('window-all-closed', () => {
    if (localServer) {
      localServer.close();
      localServer = null;
    }
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });
}
