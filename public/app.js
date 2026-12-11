const form = document.getElementById('bug-form');
const formError = document.getElementById('form-error');
const formSuccess = document.getElementById('form-success');
const listError = document.getElementById('list-error');
const bugList = document.getElementById('bug-list');
const countEl = document.getElementById('count');
const filterStatus = document.getElementById('filter-status');
const filterSeverity = document.getElementById('filter-severity');

function show(el, text) {
  el.textContent = text;
  el.hidden = false;
}

function hide(el) {
  el.hidden = true;
  el.textContent = '';
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function renderBug(bug) {
  const card = el('article', `bug sev-${bug.severity}${bug.resolved ? ' is-resolved' : ''}`);

  const top = el('div', 'bug-top');
  top.append(el('div', 'bug-title', bug.title));

  const badges = el('div', 'badges');
  badges.append(
    el('span', `badge severity-${bug.severity}`, bug.severity),
    el('span', `badge status-${bug.status}`, bug.status.replace('-', ' '))
  );
  top.append(badges);
  card.append(top);

  const hours = bug.estimateHours != null ? ` · ~${bug.estimateHours}h` : '';
  card.append(
    el('div', 'bug-meta', `Assignee: ${bug.assignee} · Created ${formatDate(bug.createdAt)}${hours}`)
  );

  if (bug.tags?.length) {
    const tags = el('div', 'tags');
    bug.tags.forEach((tag) => tags.append(el('span', 'tag', `#${tag}`)));
    card.append(tags);
  }
  return card;
}

function renderList(bugs) {
  bugList.replaceChildren();
  countEl.textContent = `(${bugs.length})`;

  if (bugs.length === 0) {
    bugList.append(el('p', 'empty', 'No bugs match the selected filters.'));
    return;
  }
  [...bugs]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .forEach((bug) => bugList.append(renderBug(bug)));
}

async function loadBugs() {
  hide(listError);
  const params = new URLSearchParams();
  if (filterStatus.value) params.set('status', filterStatus.value);
  if (filterSeverity.value) params.set('severity', filterSeverity.value);

  const query = params.toString();
  try {
    const response = await fetch(`/api/bugs${query ? `?${query}` : ''}`);
    const data = await response.json();
    if (!response.ok) {
      show(listError, data.error || 'Failed to load bugs');
      return;
    }
    renderList(data);
  } catch {
    show(listError, 'Could not reach the server. Is it running?');
  }
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  hide(formError);
  hide(formSuccess);

  const data = new FormData(form);
  const payload = {
    title: data.get('title'),
    severity: data.get('severity'),
    status: data.get('status'),
    assignee: data.get('assignee'),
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
    const response = await fetch('/api/bugs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const result = await response.json();

    if (!response.ok) {
      show(formError, result.error || 'Something went wrong');
      return;
    }

    show(formSuccess, `Bug "${result.title}" was added.`);
    form.reset();
    await loadBugs();
  } catch {
    show(formError, 'Could not reach the server. Is it running?');
  } finally {
    button.disabled = false;
  }
});

filterStatus.addEventListener('change', loadBugs);
filterSeverity.addEventListener('change', loadBugs);

loadBugs();
