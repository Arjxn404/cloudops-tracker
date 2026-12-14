# Architecture

## Overview

CloudOps Tracker is a MERN application for tracking cloud infrastructure tasks and operational incidents.

- **Frontend:** React 19 single-page app built with Vite 8, React Router 7 and axios. Plain CSS.
- **Backend:** Node.js with Express 5, exposing a JSON REST API under `/api`.
- **Database:** MongoDB (Atlas M0 in development), accessed through Mongoose 9.

The frontend and backend are separate npm projects (`client/` and `server/`). A root `package.json` runs them together.

## Request Path

```
 Browser (React app, http://localhost:5173)
   │  axios: GET /api/tasks?status=Open
   ▼
 Vite dev server proxy  ── forwards every /api/* request ──┐
                                                           ▼
                                   Express API (http://localhost:5000)
                                   cors → express.json → morgan → router
                                   → validateObjectId → controller
                                                           │  Mongoose
                                                           ▼
                                   MongoDB Atlas (database "cloudops-tracker",
                                                  collection "tasks")
```

In development the browser only talks to the Vite server (port 5173), and Vite forwards `/api` calls to Express (port 5000). Because the browser sees a single origin, the dev setup needs no cross-origin configuration. Express still restricts CORS to `CLIENT_ORIGIN` for deployments where the client calls the API directly (set `VITE_API_URL` in the client for that).

## Folder Structure

```
cloudops-tracker/
├── package.json            Root scripts: dev (both apps), install:all, test
├── client/                 React frontend (Vite)
│   ├── public/             Static files served as-is (favicon)
│   ├── vite.config.js      Dev server and /api proxy
│   └── src/
│       ├── components/     Reusable UI pieces (layout, badges, form, table, dialog, states)
│       ├── pages/          One component per route (Dashboard, TaskList, TaskDetail, CreateTask, EditTask, NotFound)
│       ├── services/       API access: axios instance (api.js) and one function per endpoint (taskService.js)
│       ├── hooks/          Custom hooks: useApi, useDebounce, useToast
│       ├── context/        Toast notification provider
│       ├── utils/          Small helpers: formatDate, slug
│       ├── styles/         Global CSS variables and component styles
│       ├── assets/         Images (currently empty)
│       ├── constants.js    Allowed values, field limits, default filters
│       ├── App.jsx         Route table
│       └── main.jsx        Entry point: router + toast provider
├── server/                 Express REST API
│   ├── config/db.js        MongoDB connection
│   ├── models/             Mongoose schemas (Task)
│   ├── controllers/        Request handlers with the business logic
│   ├── routes/             URL → controller mapping
│   ├── middleware/         ObjectId validation, 404 handler, central error handler
│   ├── utils/              Constants, ApiError, escapeRegex, sendSuccess
│   ├── tests/              node:test + supertest + in-memory MongoDB
│   ├── app.js              Builds the Express app (no network or DB side effects)
│   └── server.js           Loads .env, connects to MongoDB, starts listening
├── docs/                   Architecture, API, testing report, Code0 usage log
└── screenshots/            Application screenshots used in the README
```

## Data Model

One collection, `tasks`, defined in `server/models/Task.js`.

| Field | Type | Validation | Default |
| --- | --- | --- | --- |
| `title` | String | required, trimmed, 3–120 characters | – |
| `description` | String | trimmed, max 2000 characters | `''` |
| `type` | String | required, one of `Task`, `Incident` | `Task` |
| `category` | String | required, one of `AWS`, `DevOps`, `Networking`, `Monitoring`, `Security`, `General` | `General` |
| `priority` | String | required, one of `Low`, `Medium`, `High`, `Critical` | `Medium` |
| `status` | String | required, one of `Open`, `In Progress`, `Resolved` | `Open` |
| `assignedTo` | String | trimmed, max 80 characters | `''` |
| `resolvedAt` | Date or null | set by the server | `null` |
| `createdAt`, `updatedAt` | Date | managed by Mongoose `timestamps: true` | – |

Indexes: `status`, `priority`, `category` (the fields used for filtering).

The allowed values live in `server/utils/constants.js`. The client keeps a copy in `client/src/constants.js`, and the two must be updated together.

## Request Lifecycle Example

`PATCH /api/tasks/6b1f…/status` with body `{ "status": "Resolved" }`, sent when a user clicks **Resolved** on the task detail page:

1. **React.** `TaskDetail.jsx` calls `updateTaskStatus(id, 'Resolved')` from `services/taskService.js`.
2. **axios.** `api.patch('/tasks/6b1f…/status', { status })` sends the request to `/api/...` on the Vite server.
3. **Vite proxy.** It forwards the request to `http://localhost:5000/api/tasks/6b1f…/status`.
4. **Express middleware.** `cors()` adds the CORS headers. `express.json()` parses the body into `req.body`. `morgan` logs the request.
5. **Router.** `routes/taskRoutes.js` matches `/:id/status`. The request first passes through `validateObjectId`, which returns 400 for a malformed id.
6. **Controller.** `updateTaskStatus` checks that `status` is present and allowed (otherwise 400), then loads the task (404 if it doesn't exist). `applyStatus()` sets `status` and `resolvedAt`.
7. **Model.** `task.save()` runs the schema validators, updates `updatedAt` and writes the document to MongoDB.
8. **Response.** `sendSuccess(res, 200, task, 'Status updated')` returns `{ success: true, data: task, message }`.
9. **React.** The page replaces its task data with the response and shows a success toast.

If any step throws, Express 5 forwards the error to the central error handler (next section). The React side receives `{ success: false, error: { message } }`, and the axios interceptor turns that into an `Error` that the page shows as a toast or an error state.

## Error Handling Design

- **One response shape.** Successes return `{ success: true, data, message? }`. Errors return `{ success: false, error: { message, details? } }`.
- **No try/catch in controllers.** Express 5 automatically passes a rejected promise from an async handler to the error middleware.
- **`ApiError(statusCode, message)`** is thrown for expected problems (400 bad filter, 404 not found).
- **`middleware/errorHandler.js`** maps every error to an HTTP status:
  - Mongoose `ValidationError` → 400, with `details` holding one message per field
  - `CastError` → 400
  - Duplicate key (11000) → 409
  - Malformed JSON body → 400
  - Other client errors such as 413 (body too large) → their own status
  - Anything else → 500, logged on the server. In production the client only sees "Internal server error".
- **`middleware/notFound.js`** returns 404 JSON for unknown routes.
- **Client side.** The axios interceptor turns errors into `Error` objects with `message`, `status` and `details`. A request that never reaches Express gets status `0` and the message "Network error - is the API running?". Pages show `ErrorState` (with Retry), the "Invalid task id" / "Task not found" screens, or a toast.

## Validation Layers

| Layer | Where | What it catches |
| --- | --- | --- |
| Client form | `components/TaskForm.jsx` | Required title, 3–120 characters, description ≤ 2000, assignee ≤ 80. Invalid forms send no request. |
| Query validation | `controllers/taskController.js` (`getTasks`) | Unknown filter or sort values, repeated parameters → 400 |
| ObjectId check | `middleware/validateObjectId.js` | Malformed ids such as `/api/tasks/abc` → 400, before the database is queried |
| Field whitelist | `pickEditable()` in the task controller | Ignores fields clients must not set (`_id`, `createdAt`, `resolvedAt`, unknown keys) |
| Mongoose schema | `models/Task.js` | The source of truth: required fields, lengths, allowed values, no `null` for enum fields |

The client checks exist for fast feedback; the server never relies on them.

## Design Decisions and Trade-offs

- **Express 5 async error handling.** It removes repetitive try/catch blocks and keeps controllers short. Express 5 is still newer than Express 4, so some older tutorials and examples do not apply.
- **`findById` + `save()` for updates (not `findByIdAndUpdate`).** The controller needs the task's current status to decide whether `resolvedAt` should be set, kept or cleared. `save()` runs all schema validators and updates `updatedAt`. The cost is two database round trips (read, then write) per update.
- **Priority sort in JavaScript.** Priority names don't sort alphabetically in a useful order, so `sort=priority` fetches the matching tasks newest first, then sorts them in memory with a rank table (Critical, High, Medium, Low). This is simple and fine for this data size. For large collections it should become a database-side sort (for example an `$addFields` rank in an aggregation).
- **Dashboard stats in one aggregation.** `$facet` computes the totals, the group counts and the recent list in one round trip. Missing groups are zero-filled, so the UI always gets every key.
- **URL-based filters.** List filters live in the query string (`/tasks?status=Open&priority=High`), read with `useSearchParams`. Refreshing keeps the filters, a filtered view can be bookmarked or shared, and the Back button works. The search box is debounced (300 ms) before calling the API.
- **`useApi` hook.** One hook handles loading, error, retry and local updates for every API call, so pages don't repeat that code. It also satisfies the React linter rule against setting state synchronously inside an effect.
- **Plain CSS with CSS variables.** There is no UI library, to keep the dependency list short and the styling easy to explain. Colours and spacing are defined once in `styles/global.css`. On screens under 768 px the sidebar becomes a top bar and the task table becomes stacked cards.
- **`app.js` separate from `server.js`.** Tests import the Express app without opening a port or connecting to Atlas. They use an in-memory MongoDB (`mongodb-memory-server`) instead.

## Known Limitations

- **No authentication or authorization.** Anyone who can reach the API can read and change every task. The app is single-user by design.
- **No pagination.** `GET /api/tasks` returns every matching task.
- **The priority sort happens in memory** after the query (see above).
- **No concurrency control.** If two people edit the same task, the last save wins.
- **Duplicated constants.** The client's list of allowed values is a copy of the server's, so they must be kept in sync by hand.
- **Not deployed.** The project runs locally only; there is no production build configuration for hosting.
