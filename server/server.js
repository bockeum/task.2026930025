'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const {
  QUIZ_KEY,
  SHEET_HEADERS,
  validateAndGradePayload,
  createSubmissionProcessor,
  sendJson
} = require('../api/_lib/submissionCore');

const ROOT_DIR = path.resolve(__dirname, '..');

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

loadEnvFile(path.join(ROOT_DIR, '.env'));
loadEnvFile(path.join(__dirname, '.env'));

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

function createAppHandler(options = {}) {
  const processor = createSubmissionProcessor({
    sheetsClient: options.sheetsClient,
    rootDir: ROOT_DIR
  });

  function isSafePublicAsset(urlPath) {
    if (urlPath === '/' || urlPath === '/index.html') return 'index.html';
    if (urlPath === '/styles.css') return 'styles.css';
    if (urlPath.startsWith('/js/') && !urlPath.includes('..')) {
      return urlPath.slice(1);
    }
    if (urlPath.startsWith('/assets/') && !urlPath.includes('..')) {
      return urlPath.slice(1);
    }
    return null;
  }

  function serveStatic(req, res, urlPath) {
    const relPath = isSafePublicAsset(urlPath);
    if (!relPath) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }

    const fullPath = path.resolve(ROOT_DIR, relPath);
    if (!fullPath.startsWith(ROOT_DIR)) {
      res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Forbidden');
      return;
    }

    fs.readFile(fullPath, (err, content) => {
      if (err) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not Found');
        return;
      }
      const ext = path.extname(fullPath).toLowerCase();
      res.writeHead(200, {
        'Content-Type': MIME_TYPES[ext] || 'application/octet-stream'
      });
      res.end(content);
    });
  }

  return function requestHandler(req, res) {
    const parsedUrl = new URL(req.url, 'http://localhost');
    const pathname = parsedUrl.pathname;

    if (req.method === 'GET' && pathname === '/api/health') {
      sendJson(res, 200, {
        ok: true,
        sheetsConfigured: processor.sheetsConfigured
      });
      return;
    }

    if (req.method === 'POST' && pathname === '/api/submissions') {
      return processor.handleSubmission(req, res);
    }

    if (req.method === 'GET' || req.method === 'HEAD') {
      serveStatic(req, res, pathname);
      return;
    }

    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Method Not Allowed');
  };
}

if (require.main === module) {
  const port = Number(process.env.PORT || 3000);
  const server = http.createServer(createAppHandler());
  server.listen(port, () => {
    console.log(`Server listening on http://localhost:${port}`);
  });
}

module.exports = {
  createAppHandler,
  validateAndGradePayload,
  QUIZ_KEY,
  SHEET_HEADERS
};
