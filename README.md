# CloudOps Tracker

A cloud infrastructure task and incident management system built with the MERN stack (MongoDB, Express, React, Node.js).

CloudOps Tracker gives developers and cloud engineers one dashboard to log infrastructure tasks and operational incidents, set their priority and category, assign them, track their progress to resolution, and see the overall operational picture at a glance.

## Problem Statement

Cloud teams handle a steady stream of operational work: alarms that fire, keys that need rotating, failed deployments, and security fixes. When this work is spread across chat messages, spreadsheets and memory, it is hard to answer basic questions:

- What is open right now?
- Which incidents are critical?
- Who is working on what?
- When was something resolved?

CloudOps Tracker keeps all of this in one place, stored persistently in MongoDB, with a dashboard showing the current state.

## Features

- **Dashboard:** total, open, in-progress, resolved and open-critical counts; breakdowns by priority and category; the 5 most recently updated tasks.
- **Create, view, edit and delete** tasks and incidents. Deleting asks for confirmation in an accessible dialog.
- **Quick status updates** from the task list (dropdown per row) and from the task detail page.
- **Priority** (Low, Medium, High, Critical), **category** (AWS, DevOps, Networking, Monitoring, Security, General), **type** (Task or Incident) and **assignee** for every task.
- **Search** across title, description and assignee, debounced so the API isn't called on every keystroke.
- **Filters and sorting kept in the URL** (`/tasks?status=Open&priority=High`), so filtered views survive a refresh and can be shared.
- **Timestamps:** created, last updated, and resolved (set automatically when a task is resolved, cleared when it is reopened), shown in local time.
- **Validation** in the form and on the server, with error messages shown under the fields.
- **Clear feedback:** loading, empty and error states (with Retry); success and error notifications.
- **Responsive layout:** sidebar on desktop; top bar with a menu and card-style task list on phones.

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19.3, React Router 7.18, axios 1.22, Vite 8.4, plain CSS (CSS variables) |
| Backend | Node.js (22.12+; developed on 24.14), Express 5.3, cors, morgan, dotenv |
| Database | MongoDB (Atlas M0 or local), Mongoose 9.13 |
| Testing | `node:test`, supertest 7.3, mongodb-memory-server 12.0, oxlint 1.97 |
| Tooling | npm, nodemon, concurrently, Git |

## Architecture

```
React (Vite, :5173) ──/api──► Vite dev proxy ──► Express REST API (:5000) ──► Mongoose ──► MongoDB
```

- The React app calls the API through a small service layer (`client/src/services`).
- In development, Vite forwards every `/api` request to Express.
- Express routes each request to a controller, which uses the Mongoose `Task` model to read and write MongoDB.
- All errors go through one error-handling middleware and come back in a consistent JSON shape.

See [docs/architecture.md](docs/architecture.md) for the request lifecycle, validation layers, design decisions and trade-offs.

## Folder Structure

```
cloudops-tracker/
├── client/                 React frontend (Vite)
│   ├── public/             Static files (favicon)
│   └── src/
│       ├── components/     Reusable UI: layout, badges, form, table, dialog, states
│       ├── pages/          Dashboard, TaskList, TaskDetail, CreateTask, EditTask, NotFound
│       ├── services/       axios instance and API functions
│       ├── hooks/          useApi, useDebounce, useToast
│       ├── context/        Toast notifications
│       ├── utils/          Small helpers (date formatting)
│       ├── styles/         Global and component CSS
│       ├── constants.js    Allowed values and limits
│       ├── App.jsx         Routes
│       └── main.jsx        Entry point
├── server/                 Express REST API
│   ├── config/             MongoDB connection
│   ├── controllers/        Task and dashboard logic
│   ├── middleware/         ObjectId validation, 404, error handler
│   ├── models/             Mongoose Task model
│   ├── routes/             API routes
│   ├── tests/              Automated API tests
│   ├── utils/              Constants and helpers
│   ├── app.js              Express app
│   └── server.js           Starts the server
├── docs/                   Architecture, API, testing report, Code0 usage log
├── screenshots/            Application screenshots
├── package.json            Root scripts (run both apps, install, test)
└── README.md
```

## Prerequisites

- **Node.js 22.12 or newer** (required by Vite 8) and **npm**. Check with `node -v` and `npm -v`.
- **Git**.
- **MongoDB:** either a free [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) account, or MongoDB Community Server installed locally.

## Installation

```bash
git clone https://github.com/Arjxn404/cloudops-tracker.git
cd cloudops-tracker

npm install            # root tools (concurrently)
npm run install:all    # installs server/ and client/ dependencies
```

## Environment Configuration

### Server (required)

Copy the template and fill in your own values:

```bash
# macOS / Linux
cp server/.env.example server/.env

# Windows PowerShell
Copy-Item server/.env.example server/.env
```

| Variable | Example | Purpose |
| --- | --- | --- |
| `PORT` | `5000` | Port the API listens on. The Vite proxy expects 5000. |
| `MONGODB_URI` | `mongodb+srv://<username>:<password>@<cluster-host>/cloudops-tracker?retryWrites=true&w=majority` | MongoDB connection string. The `/cloudops-tracker` part is the database name. |
| `NODE_ENV` | `development` | In `production`, unexpected 500 errors return a generic message instead of the real one. |
| `CLIENT_ORIGIN` | `http://localhost:5173` | The only browser origin allowed by CORS. |

`server/.env` is ignored by Git. Never commit it or share your connection string.

### Client (optional)

`client/.env.example` contains `VITE_API_URL`. Leave it empty (or don't create `client/.env` at all) to use the Vite proxy in development. Set it only when the API runs at a different address, for example `https://api.example.com/api`.

## Database Setup

### Option A: MongoDB Atlas (free M0 cluster)

1. Sign in to MongoDB Atlas and create a project.
2. Create a cluster and choose the free **M0** tier.
3. Under **Database Access**, add a database user with a username and password. Use **Read and write to any database**, or limit it to the `cloudops-tracker` database.
4. Under **Network Access**, add your current IP address.
5. Click **Connect** → **Drivers** → **Node.js**, and copy the connection string.
6. Put the string in `MONGODB_URI` in `server/.env`:
   - replace `<username>` and `<password>` with the database user's details;
   - add `/cloudops-tracker` after the host, before the `?`;
   - URL-encode special characters in the password (for example `@` becomes `%40`).

### Option B: Local MongoDB

Install MongoDB Community Server, start it, and set:

```
MONGODB_URI=mongodb://127.0.0.1:27017/cloudops-tracker
```

The database and the `tasks` collection are created automatically when the first task is saved. No seed script is required.

## Running the App

From the project root, start both the API and the React app:

```bash
npm run dev
```

- Frontend: http://localhost:5173
- API: http://localhost:5000/api (health check: http://localhost:5000/api/health)

Or run them separately in two terminals:

```bash
cd server
npm run dev      # nodemon, restarts on changes (or: npm start)

cd client
npm run dev      # Vite dev server
```

Production build of the frontend:

```bash
cd client
npm run build    # outputs client/dist
npm run preview  # serves the build locally
```

## API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/api/health` | Server and database status |
| GET | `/api/tasks` | List tasks. Optional query: `search`, `status`, `priority`, `category`, `type`, `sort` (`newest`, `oldest`, `updated`, `priority`) |
| GET | `/api/tasks/:id` | Get one task |
| POST | `/api/tasks` | Create a task |
| PUT | `/api/tasks/:id` | Update a task |
| PATCH | `/api/tasks/:id/status` | Update only the status |
| DELETE | `/api/tasks/:id` | Delete a task |
| GET | `/api/dashboard/stats` | Dashboard statistics |

Every response is `{ "success": true, "data": ... }` or `{ "success": false, "error": { "message", "details"? } }`. Status codes: 200, 201, 400 (validation / invalid id / malformed JSON), 404, 413, 500.

Full request and response examples: [docs/api_documentation.md](docs/api_documentation.md).

## Screenshots

**Dashboard**

![Dashboard](screenshots/dashboard.png)

**Task list**

![Task list](screenshots/task-list.png)

**Create task**

![Create task form](screenshots/create-task.png)

**Task detail**

![Task detail](screenshots/task-detail.png)

**Mobile (375 px)**

<img src="screenshots/mobile.png" alt="Task list on a phone" width="320">

## Testing

```bash
npm test               # from the root: runs the server test suite
```

- **35 automated API tests** cover every endpoint, validation, invalid and nonexistent ids, malformed JSON, search, filters, sorting, dashboard statistics and an update racing a delete.
- The tests use an in-memory MongoDB (`mongodb-memory-server`), so they need no Atlas account and no `.env` file. The first run downloads a MongoDB binary.
- Frontend checks: `cd client`, then `npm run lint` and `npm run build`.

Manual Atlas tests, browser tests and the full results are in [docs/testing_report.md](docs/testing_report.md).

## Code0 AI Development Experience

Code0 (CodeZero) was used in VS Code for five activities across the project: understanding the codebase, reviewing the database schema, reviewing the REST API, building a React component and fixing a bug. It was most useful as a reviewer: it read the controller, routes and tests together and found a real race condition that the test suite did not cover. Every suggestion was checked independently with tests or scripts before it was accepted. One claim was disproved: Code0 said `mongoose.isValidObjectId` accepts any 12-character string, but on the installed Mongoose 9.13.4 it does not, so the id validator was left unchanged.

## Code0 Development Activities

Full prompts, responses and screenshots: [docs/code0_usage_log.md](docs/code0_usage_log.md).

| # | Task | What Code0 did | How it was verified | Outcome |
| --- | --- | --- | --- | --- |
| 1 | Understand the project structure and architecture | Read the repository and explained the MERN monorepo and the `/api` boundary | Compared with the folder structure, Vite proxy and Express routes | Matched the code; no changes |
| 2 | Review the Mongoose Task schema | Found no bugs; suggested indexes, a `resolvedAt` hook and `null` setters | Checked against the model and controller; `null` tests pass | Schema kept; suggestions noted as future improvements |
| 3 | Review the Express REST API controller | Found a 500-instead-of-404 race; flagged pagination and auth | Race confirmed with a script; the 12-character id claim tested and found false for Mongoose 9.13.4 | Race fixed in Activity 5; limitations documented |
| 4 | Build the FilterBar React component | Wrote `FilterBar.jsx` with four dropdowns, sort and Clear | Lint, build and 16 browser checks (15 passed; the Back-button failure was in `TaskList.jsx`, fixed and retested) | Committed as written |
| 5 | Debug: 500 instead of 404 when a task is deleted during an update | Mapped `DocumentNotFoundError` to 404 and added 2 tests | 35/35 tests; a real DELETE during PUT and PATCH returns 404 | Fixed |

## Known Limitations

- **No authentication or user accounts.** This is a single-user application.
- **No pagination:** the task list returns all matching tasks.
- **Priority sorting happens in memory** after the query, which is fine for small datasets.
- **No concurrent-edit protection:** the last save wins.
- **Not deployed:** it runs locally only.

## Future Improvements

- Authentication (JWT or sessions) with roles, such as engineer and lead.
- Pagination and server-side sorting for large task lists.
- Deployment: API on a cloud host, frontend as a static site, MongoDB Atlas in production.
- Comments or an activity history on each task.
- Automated frontend tests (React Testing Library, Playwright).

## Author

Arjun V
