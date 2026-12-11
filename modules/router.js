import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getAll } from './storage.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, '..', 'public');

const STATIC_FILES = {
  '/': { file: 'index.html', type: 'text/html; charset=utf-8' },
  '/style.css': { file: 'style.css', type: 'text/css; charset=utf-8' },
  '/app.js': { file: 'app.js', type: 'text/javascript; charset=utf-8' },
};

function sendJson(res, status, data, extraHeaders = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', ...extraHeaders });
  res.end(JSON.stringify(data));
}

function sendHtmlNotFound(res) {
  res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end('<!DOCTYPE html><html><head><title>Not Found</title></head><body><h1>404 Not Found</h1><p><a href="/">Back to Bug Tracker</a></p></body></html>');
}

async function serveStatic(res, route) {
  const content = await readFile(path.join(PUBLIC_DIR, route.file));
  res.writeHead(200, { 'Content-Type': route.type });
  res.end(content);
}

export async function handleRequest(req, res) {
  const { pathname } = new URL(req.url, 'http://localhost');

  if (pathname === '/api/bugs' && req.method === 'GET') {
    return sendJson(res, 200, await getAll());
  }

  const route = STATIC_FILES[pathname];
  if (req.method === 'GET' && route) {
    return serveStatic(res, route);
  }

  sendHtmlNotFound(res);
}
