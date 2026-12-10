import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, app: 'Counted', poweredBy: 'Octesy' });
});

app.post('/api/notify/slack', async (req, res) => {
  const { webhookUrl, text } = (req.body || {}) as { webhookUrl?: string; text?: string };
  if (
    !webhookUrl ||
    typeof webhookUrl !== 'string' ||
    !webhookUrl.startsWith('https://hooks.slack.com/')
  ) {
    res.status(400).json({
      ok: false,
      error: 'Webhook URL must begin with https://hooks.slack.com/',
    });
    return;
  }
  if (!text || typeof text !== 'string') {
    res.status(400).json({ ok: false, error: 'Message text is required.' });
    return;
  }

  try {
    const upstream = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: text.slice(0, 3000) }),
    });
    res.status(upstream.ok ? 200 : 502).json({
      ok: upstream.ok,
      status: upstream.status,
    });
  } catch (err) {
    res.status(502).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to reach Slack webhook.',
    });
  }
});

async function startServer() {
  const port = Number(process.env.PORT) || 3000;
  const isProduction = process.env.NODE_ENV === 'production';

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build.');
      }
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Counted server listening on http://0.0.0.0:${port}`);
  });
}

void startServer();
