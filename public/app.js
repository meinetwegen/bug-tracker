const board = document.getElementById('board');
const countEl = document.getElementById('count');
const listError = document.getElementById('list-error');
const filterPriority = document.getElementById('filter-priority');
const filterDone = document.getElementById('filter-done');
const createDialog = document.getElementById('create-dialog');
const form = document.getElementById('task-form');
const formError = document.getElementById('form-error');
const toast = document.getElementById('toast');

const PRIORITY_ICONS = { high: '▲', medium: '◆', low: '▼' };
let toastTimer;

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function show(node, text) {
  node.textContent = text;
  node.hidden = false;
}

function hide(node) {
  node.hidden = true;
  node.textContent = '';
}

function showToast(text) {
  toast.textContent = text;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.hidden = true;
  }, 3000);
}

function todayString() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function formatDate(day) {
  return new Date(`${day}T00:00:00`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

async function setDone(task, done) {
  hide(listError);
  try {
    const response = await fetch(`/api/tasks/${encodeURIComponent(task.id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ done }),
    });
    const result = await response.json();
    if (!response.ok) {
      show(listError, result.error || 'Could not update the task');
      return;
    }
    showToast(done ? `"${result.title}" marked as done.` : `"${result.title}" moved back to To do.`);
    await loadTasks();
  } catch {
    show(listError, 'Could not reach the server. Is it running?');
  }
}

function renderCard(task) {
  const overdue = !task.done && task.deadline < todayString();
  const card = el('article', `card prio-${task.priority}${task.done ? ' is-done' : ''}`);

  card.append(el('div', 'card-title', task.title));

  const labels = el('div', 'labels');
  labels.append(el('span', 'lozenge lozenge-subject', task.subject));
  (task.tags || []).forEach((tag) => labels.append(el('span', 'lozenge', tag)));
  card.append(labels);

  const foot = el('div', 'card-foot');
  const left = el('div', 'card-left');
  const icon = el('span', `prio-icon prio-icon-${task.priority}`, PRIORITY_ICONS[task.priority]);
  icon.title = `Priority: ${task.priority}`;
  left.append(icon, el('span', 'card-key', `SP-${task.id.slice(0, 4).toUpperCase()}`));
  foot.append(left);

  const right = el('div', 'card-right');
  if (task.estimateHours != null) right.append(el('span', 'estimate', `${task.estimateHours}h`));
  right.append(el('span', `due${overdue ? ' due-overdue' : ''}`, formatDate(task.deadline)));
  foot.append(right);
  card.append(foot);

  const action = el('button', task.done ? 'card-action' : 'card-action card-action-done', task.done ? 'Return to work' : 'Mark as done');
  action.type = 'button';
  action.addEventListener('click', () => setDone(task, !task.done));
  card.append(action);
  return card;
}

function renderColumn(title, tasks) {
  const column = el('section', 'column');
  const head = el('div', 'column-head');
  head.append(el('h2', 'column-title', title), el('span', 'column-count', String(tasks.length)));
  column.append(head);

  const body = el('div', 'column-body');
  if (tasks.length === 0) {
    body.append(el('p', 'empty', 'No tasks match the selected filters.'));
  }
  tasks.forEach((task) => body.append(renderCard(task)));
  column.append(body);
  return column;
}

function renderBoard(tasks) {
  const byDeadline = (a, b) => a.deadline.localeCompare(b.deadline);
  const todo = tasks.filter((task) => !task.done).sort(byDeadline);
  const done = tasks.filter((task) => task.done).sort(byDeadline);

  board.replaceChildren(renderColumn('To do', todo), renderColumn('Done', done));
  countEl.textContent = `${tasks.length} ${tasks.length === 1 ? 'task' : 'tasks'}`;
}

async function loadTasks() {
  hide(listError);
  const params = new URLSearchParams();
  if (filterPriority.value) params.set('priority', filterPriority.value);
  if (filterDone.value) params.set('done', filterDone.value);

  const query = params.toString();
  try {
    const response = await fetch(`/api/tasks${query ? `?${query}` : ''}`);
    const data = await response.json();
    if (!response.ok) {
      show(listError, data.error || 'Failed to load tasks');
      return;
    }
    renderBoard(data);
  } catch {
    show(listError, 'Could not reach the server. Is it running?');
  }
}

function openCreate() {
  hide(formError);
  createDialog.showModal();
  form.elements.title.focus();
}

function closeCreate() {
  createDialog.close();
  form.reset();
  hide(formError);
}

document.getElementById('open-create').addEventListener('click', openCreate);
createDialog.querySelectorAll('[data-close]').forEach((button) => {
  button.addEventListener('click', closeCreate);
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  hide(formError);

  const data = new FormData(form);
  const payload = {
    title: data.get('title'),
    subject: data.get('subject'),
    deadline: data.get('deadline'),
    priority: data.get('priority'),
    done: data.get('done') === 'on',
  };

  const estimate = data.get('estimateHours');
  if (estimate !== '') payload.estimateHours = Number(estimate);

  const tags = String(data.get('tags'))
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean);
  if (tags.length) payload.tags = tags;

  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;

  try {
    const response = await fetch('/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const result = await response.json();

    if (!response.ok) {
      show(formError, result.error || 'Something went wrong');
      return;
    }

    closeCreate();
    showToast(`Task "${result.title}" was added.`);
    await loadTasks();
  } catch {
    show(formError, 'Could not reach the server. Is it running?');
  } finally {
    button.disabled = false;
  }
});

filterPriority.addEventListener('change', loadTasks);
filterDone.addEventListener('change', loadTasks);

loadTasks();
