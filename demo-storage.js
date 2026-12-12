import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getAll, getById, create } from './modules/storage.js';

const DATA_FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), 'data', 'tasks.json');
const backup = await readFile(DATA_FILE, 'utf-8');

try {
  const all = await getAll();
  console.log(`getAll()   -> ${all.length} records`);

  const first = await getById(all[0].id);
  console.log(`getById()  -> "${first.title}"`);

  console.log('getById("nope") ->', await getById('nope'));

  const created = await create({
    title: 'Demo task from demo-storage.js',
    subject: 'Demo',
    deadline: '2026-12-31',
    priority: 'low',
    done: false,
  });
  console.log(`create()   -> new id ${created.id}`);
  console.log(`getAll()   -> ${(await getAll()).length} records after create`);
} finally {
  await writeFile(DATA_FILE, backup, 'utf-8');
  console.log('data/tasks.json restored');
}
