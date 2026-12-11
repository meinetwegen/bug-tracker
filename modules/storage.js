import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '..', 'data');
const DATA_FILE = path.join(DATA_DIR, 'bugs.json');

async function readData() {
  let raw;
  try {
    raw = await readFile(DATA_FILE, 'utf-8');
  } catch (error) {
    if (error.code === 'ENOENT') {
      await writeData([]);
      return [];
    }
    throw error;
  }

  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    throw new Error(`Data file ${DATA_FILE} contains invalid JSON`);
  }

  if (!Array.isArray(data)) {
    throw new Error(`Data file ${DATA_FILE} must contain a JSON array`);
  }
  return data;
}

async function writeData(data) {
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(DATA_FILE, JSON.stringify(data, null, 2), 'utf-8');
}

export async function getAll(filters = {}) {
  const bugs = await readData();
  return bugs.filter((bug) =>
    Object.entries(filters).every(
      ([field, value]) => String(bug[field]).toLowerCase() === String(value).toLowerCase()
    )
  );
}

export async function getById(id) {
  const bugs = await readData();
  return bugs.find((bug) => bug.id === id) ?? null;
}

export async function create(data) {
  const bugs = await readData();
  const bug = { id: randomUUID(), ...data };
  bugs.push(bug);
  await writeData(bugs);
  return bug;
}
