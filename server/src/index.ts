import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cookieParser from 'cookie-parser';
import { initDatabase } from './db.js';
import { createChildRouter } from './routes/child.js';
import { createParentRouter } from './routes/parent.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function createApp(dbPath?: string) {
  const db = initDatabase(dbPath);
  const app = express();

  app.disable('x-powered-by');
  app.use(express.json({ limit: '256kb' }));
  app.use(cookieParser());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
  });

  app.use('/api', createChildRouter(db));
  app.use('/api', createParentRouter(db));

  // Serve built React frontend if present (works both in dev tsx and compiled dist)
  const candidateClientDirs = [
    path.resolve(process.cwd(), 'client', 'dist'),
    path.resolve(__dirname, '../../../client/dist'),
    path.resolve(__dirname, '../../../../client/dist'),
  ];
  const clientDistDir = candidateClientDirs.find((dir) =>
    fs.existsSync(path.join(dir, 'index.html'))
  );

  if (clientDistDir) {
    app.use(express.static(clientDistDir, { maxAge: '1d', index: false }));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) {
        next();
        return;
      }
      res.sendFile(path.join(clientDistDir, 'index.html'));
    });
  }

  return { app, db };
}

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  const port = Number(process.env.PORT || 3000);
  const { app } = createApp();
  app.listen(port, '0.0.0.0', () => {
    console.log(`[dactylo] Serveur démarré sur http://localhost:${port}`);
  });
}
