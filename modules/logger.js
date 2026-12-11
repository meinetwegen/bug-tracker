import { appendFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LOG_DIR = path.join(__dirname, '..', 'logs');
const LOG_FILE = path.join(LOG_DIR, 'requests.log');

export async function logRequest(req, res, durationMs) {
  const line = `[${new Date().toISOString()}] ${req.method} ${req.url} ${res.statusCode} ${durationMs}ms`;
  console.log(line);

  try {
    await mkdir(LOG_DIR, { recursive: true });
    await appendFile(LOG_FILE, line + '\n', 'utf-8');
  } catch (error) {
    console.error('Could not write to log file:', error.message);
  }
}