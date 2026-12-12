import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '..', 'data');
const DATA_FILE = path.join(DATA_DIR, 'tasks.json');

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
  const tasks = await readData();
  return tasks.filter((task) =>
    Object.entries(filters).every(
      ([field, value]) => String(task[field]).toLowerCase() === String(value).toLowerCase()
    )
  );
}

export async function getById(id) {
  const tasks = await readData();
  return tasks.find((task) => task.id === id) ?? null;
}

export async function create(data) {
  const tasks = await readData();
  const task = { id: randomUUID(), ...data };
  tasks.push(task);
  await writeData(tasks);
  return task;
}

export async function update(id, changes) {
  const tasks = await readData();
  const index = tasks.findIndex((task) => task.id === id);
  if (index === -1) return null;
  tasks[index] = { ...tasks[index], ...changes };
  await writeData(tasks);
  return tasks[index];
}
