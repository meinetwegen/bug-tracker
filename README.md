# Study Planner

Study planner built with plain Node.js. Tasks (homework, exams, projects) are grouped by subject and deadline.

## Run

```bash
npm start              # http://localhost:3000
PORT=4000 npm start    # another port
npm run dev            # restarts on file changes
```

## Routes

| Method | Path | Response | Status |
| --- | --- | --- | --- |
| GET | `/` | `public/index.html` | 200 |
| GET | `/style.css`, `/app.js` | static file | 200 |
| GET | `/api/tasks` | all tasks (JSON array) | 200 |
| GET | `/api/tasks?priority=high` | filtered tasks, `[]` if none (also `done=true`, `subject=Physics`) | 200 |
| GET | `/api/tasks/:id` | one task | 200, 404 if not found |
| POST | `/api/tasks` | creates a task from a JSON body | 201, 400 if invalid |
| PATCH | `/api/tasks/:id` | marks a task done or not done, body `{ "done": true }` | 200, 400 if invalid, 404 if not found |
| any | other path under `/api` | JSON error | 404 |
| any | any other path | HTML "Not Found" page | 404 |

Errors are JSON: `{ "error": "message" }`. A wrong method on a known path returns 405 with an `Allow` header; an unexpected error returns 500 `Internal Server Error` (details only in the terminal).

## Task fields

`id` (made by the server), `title`, `subject`, `deadline` (`YYYY-MM-DD`), `priority` (low, medium, high), `done` (boolean, default false), `tags`, `estimateHours`. A new task needs `title`, `subject`, `deadline` and `priority`.

## Page

Board with To do and Done columns, filters by priority and progress, a Create task dialog, and a button on each card to mark it as done or return it to work.

## Structure

```
server.js            creates the server, connects the modules
modules/router.js    routing and responses
modules/storage.js   reads and writes data/tasks.json
modules/validator.js validation of new tasks
modules/logger.js    request log
data/tasks.json      data (10 tasks)
public/              index.html, style.css, app.js
logs/requests.log    one line per request: [time] METHOD URL status Nms
```
