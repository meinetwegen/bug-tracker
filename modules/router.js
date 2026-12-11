import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getAll, getById, create } from './storage.js';
import { validateBug } from './validator.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, '..', 'public');
const MAX_BODY_SIZE = 1024 * 1024; // 1 MB

const STATIC_FILES = {
  '/': { file: 'index.html', type: 'text/html; charset=utf-8' },
  '/style.css': { file: 'style.css', type: 'text/css; charset=utf-8' },
  '/app.js': { file: 'app.js', type: 'text/javascript; charset=utf-8' },
};

const FILTER_FIELDS = ['status', 'severity'];

function sendJson(res, status, data, extraHeaders = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', ...extraHeaders });
  res.end(JSON.stringify(data));
}

function sendError(res, status, message, extraHeaders = {}) {
  sendJson(res, status, { error: message }, extraHeaders);
}

function sendMethodNotAllowed(res, allowed) {
  sendError(res, 405, `Method not allowed. Allowed methods: ${allowed.join(', ')}`, {
    Allow: allowed.join(', '),
  });
}

function sendHtmlNotFound(res) {
  res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end('<!DOCTYPE html><html><head><title>Not Found</title></head><body><h1>404 Not Found</h1><p><a href="/">Back to Bug Tracker</a></p></body></html>');
}

async function readBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY_SIZE) {
      const error = new Error('Request body is too large');
      error.statusCode = 413;
      throw error;
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf-8');
}

async function serveStatic(res, route) {
  const content = await readFile(path.join(PUBLIC_DIR, route.file));
  res.writeHead(200, { 'Content-Type': route.type });
  res.end(content);
}

async function listBugs(res, searchParams) {
  const filters = {};
  for (const field of FILTER_FIELDS) {
    const value = searchParams.get(field);
    if (value) filters[field] = value;
  }
  sendJson(res, 200, await getAll(filters));
}

async function getBug(res, id) {
  const bug = await getById(id);
  if (!bug) {
    return sendError(res, 404, `Bug with id ${id} not found`);
  }
  sendJson(res, 200, bug);
}

async function createBug(req, res) {
  let raw;
  try {
    raw = await readBody(req);
  } catch (error) {
    if (error.statusCode === 413) return sendError(res, 413, error.message);
    throw error;
  }

  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return sendError(res, 400, 'Request body is not valid JSON');
  }

  const { errors, value } = validateBug(body);
  if (errors) {
    return sendError(res, 400, `Validation failed: ${errors.join('; ')}`);
  }

  const bug = await create(value);
  sendJson(res, 201, bug, { Location: `/api/bugs/${bug.id}` });
}

export async function handleRequest(req, res) {
  const { pathname, searchParams } = new URL(req.url, 'http://localhost');
  const method = req.method;

  if (pathname === '/api/bugs') {
    if (method === 'GET') return listBugs(res, searchParams);
    if (method === 'POST') return createBug(req, res);
    return sendMethodNotAllowed(res, ['GET', 'POST']);
  }

  const idMatch = pathname.match(/^\/api\/bugs\/([^/]+)$/);
  if (idMatch) {
    if (method === 'GET') return getBug(res, decodeURIComponent(idMatch[1]));
    return sendMethodNotAllowed(res, ['GET']);
  }

  if (pathname === '/api' || pathname.startsWith('/api/')) {
    return sendError(res, 404, `Route ${method} ${pathname} not found`);
  }

  const route = STATIC_FILES[pathname];
  if (route) {
    if (method === 'GET') return serveStatic(res, route);
    return sendMethodNotAllowed(res, ['GET']);
  }

  sendHtmlNotFound(res);
}