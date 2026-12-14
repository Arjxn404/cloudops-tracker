# Testing Report

This report lists only tests that were actually run, with their real results. All testing was done on 14 December 2026.

## Test Environment

| Item | Value |
| --- | --- |
| OS | Windows 11 Home (10.0.26200) |
| Node.js | v24.14.0 |
| npm | 11.9.0 |
| Backend | Express 5.3.0, Mongoose 9.13.4 |
| Frontend | React 19.3.1, Vite 8.4.2, React Router 7.18.7, axios 1.22.0 |
| Database for manual tests | MongoDB Atlas M0 cluster, database `cloudops-tracker` |
| Database for automated tests | `mongodb-memory-server` 12.0.0 (a throwaway MongoDB started per test file) |
| Test tools | `node:test`, `supertest` 7.3.2, `curl`, the Claude desktop app's built-in browser, `oxlint` 1.97.0 |

## How to Run the Tests

```bash
# from the project root
npm test                 # runs the server test suite

# or inside server/
npm test

# frontend checks (inside client/)
npm run lint
npm run build
```

The automated tests do not need Atlas or a `.env` file. Each test file starts its own in-memory MongoDB and empties it before every test.

## Automated API Tests

**Result: 35 tests, 35 passed, 0 failed** (`npm test`, about 5 seconds).

| Group | Test | Result |
| --- | --- | --- |
| Health | `GET /api/health` returns ok | Pass |
| Health | Unknown route returns 404 JSON | Pass |
| POST /api/tasks | Creates a task with defaults and timestamps (201) | Pass |
| POST /api/tasks | Missing title returns 400 with `details.title` | Pass |
| POST /api/tasks | Too-short title returns 400 | Pass |
| POST /api/tasks | Invalid enum values return 400 | Pass |
| POST /api/tasks | `null` enum values return 400 instead of being saved | Pass |
| POST /api/tasks | Malformed JSON returns 400 | Pass |
| POST /api/tasks | Ignores fields that are not editable (`_id`, `createdAt`, `resolvedAt`, unknown keys) | Pass |
| POST /api/tasks | Creating with status Resolved sets `resolvedAt` | Pass |
| GET /api/tasks | Lists all tasks newest first with a count | Pass |
| GET /api/tasks | Returns an empty list when there are no tasks | Pass |
| GET /api/tasks | Filters by status, priority, category and type (single and combined) | Pass |
| GET /api/tasks | Searches title, description and assignee, ignoring case | Pass |
| GET /api/tasks | Search with regex special characters (`(`, `(build)`, `.*`, `[`, `a+b?`) does not crash and matches literally | Pass |
| GET /api/tasks | Sorts by priority (Critical first) | Pass |
| GET /api/tasks | Invalid filter/sort value or repeated parameter returns 400 | Pass |
| GET /api/tasks/:id | Returns a task (200) | Pass |
| GET /api/tasks/:id | Invalid id returns 400 | Pass |
| GET /api/tasks/:id | Valid but nonexistent id returns 404 | Pass |
| PUT /api/tasks/:id | Updates fields, and `updatedAt` moves forward (200) | Pass |
| PUT /api/tasks/:id | Sets `resolvedAt` when resolved, clears it when reopened | Pass |
| PUT /api/tasks/:id | Invalid data returns 400 | Pass |
| PUT /api/tasks/:id | `null` status or type returns 400 and leaves the task unchanged | Pass |
| PUT /api/tasks/:id | Invalid id returns 400; nonexistent id returns 404 | Pass |
| PATCH /api/tasks/:id/status | Resolved sets `resolvedAt`; reopening clears it | Pass |
| PATCH /api/tasks/:id/status | Invalid status returns 400 | Pass |
| PATCH /api/tasks/:id/status | Missing status returns 400 | Pass |
| PATCH /api/tasks/:id/status | Invalid id returns 400; nonexistent id returns 404 | Pass |
| Update racing a delete | PUT returns 404 (not 500) when the task is deleted between loading and saving | Pass |
| Update racing a delete | PATCH status returns 404 (not 500) when the task is deleted between loading and saving | Pass |
| DELETE /api/tasks/:id | Deletes a task (200), then GET returns 404 | Pass |
| DELETE /api/tasks/:id | Invalid id returns 400; nonexistent id returns 404 | Pass |
| Dashboard | Stats are zero-filled when there are no tasks | Pass |
| Dashboard | Stats count tasks correctly (6 tasks across statuses, priorities, categories, types) | Pass |

## Manual API Tests Against MongoDB Atlas

The server was run with `node server.js` against the Atlas database, and each request was sent with `curl`.

| # | Request | Status | Result |
| --- | --- | --- | --- |
| 1 | POST "EC2 CPU alarm firing on api-prod" (Incident, AWS, Critical) | 201 | Created; status Open, `resolvedAt` null |
| 2 | POST "Rotate IAM access keys" (Task, Security, High) | 201 | Created |
| 3 | POST "Nginx 502 errors after deploy" (Incident, Networking, Medium, In Progress) | 201 | Created |
| 4 | GET /api/tasks | 200 | count 3, newest first |
| 5 | GET /api/tasks?search=iam | 200 | count 1 |
| 6 | GET /api/tasks?type=Incident&priority=Critical | 200 | count 1 |
| 7 | PATCH EC2 task status → Resolved | 200 | `resolvedAt` set |
| 8 | GET /api/dashboard/stats | 200 | total 3; Open 1, In Progress 1, Resolved 1; Incident 2, Task 1; openCritical 0 |
| 9 | DELETE the Nginx task | 200 | Returns the deleted id |
| 10 | GET the deleted id | 404 | "Task not found" |
| 11 | GET /api/tasks?sort=priority | 200 | 2 tasks left, Critical first |

Extra checks:

- A request body larger than 100 kB returns 413 with a JSON error.
- Starting the server without `MONGODB_URI` exits with code 1 and a clear message (the URI is never printed).

## Frontend Browser Tests

These were run in the Claude desktop app's built-in browser against the real Atlas data, with `node server.js` and the Vite dev server running. `npm run lint` (oxlint) passed with 0 warnings, and `npm run build` passed.

| # | Check | Result |
| --- | --- | --- |
| 1 | Lint (`npm run lint`) | Pass, 0 warnings |
| 2 | Production build (`npm run build`) | Pass |
| 3 | Dashboard loads real Atlas statistics | Pass |
| 4 | Task list shows the seed tasks with a count | Pass |
| 5 | Submitting an empty form shows "Title is required"; a 2-character title shows "Title must be at least 3 characters"; no request is sent | Pass (no POST in the network log) |
| 6 | Create a task through the form | Pass: 201, toast, detail page opens; the task appears in the list and the dashboard total goes up |
| 7 | Edit a task | Pass: title and priority saved, toast, `updatedAt` changed from 06:22:09.764Z to 06:22:56.002Z |
| 8 | Change status from the list dropdown | Pass: toast, and the API confirms the new status |
| 9 | Change status from the detail page buttons | Pass |
| 10 | Delete through the confirmation dialog | Pass: focus starts on Cancel, Esc closes it, Confirm deletes, toast, back to /tasks |
| 11 | `/tasks/000000000000000000000000` | Pass: "Task not found" |
| 12 | `/tasks/abc` | Pass: "Invalid task id" |
| 13 | Unknown page (`/nope/page`) | Pass: "Page not found" |
| 14 | Search and filters through the URL | Pass: `?search=nginx` gives 1 result, `?priority=Critical&type=Incident` gives 2, `?status=Open&category=DevOps` shows the "No matching tasks" message with Clear filters; searching "rotate (iam" works |
| 15 | API stopped | Pass: Dashboard and Tasks show "Network error - is the API running?" with Retry; after restarting the API, Retry loads the data |
| 16 | Data persists across page reloads and an API restart | Pass |
| 17 | Layout at 375 px width | Pass: no horizontal scrolling, the table becomes cards, the Menu button opens and closes the navigation |
| 18 | Browser console | Pass: no JavaScript errors; only the network messages for the 400/404/502 responses caused on purpose |

## Assessment Checklist

| # | Requirement | Evidence | Status |
| --- | --- | --- | --- |
| 1 | Application starts successfully | `npm run dev` / separate starts; browser tests | Pass |
| 2 | Frontend loads | Browser tests 3–4 | Pass |
| 3 | Backend starts | Server log "Server listening on http://localhost:5000" | Pass |
| 4 | MongoDB connection succeeds | Server log "MongoDB connected (database: cloudops-tracker)"; health shows `db: connected` | Pass |
| 5 | Task creation works | Automated POST tests; manual 1–3; browser 6 | Pass |
| 6 | Task listing works | Automated GET list tests; manual 4; browser 4 | Pass |
| 7 | Task editing works | Automated PUT tests; browser 7 | Pass |
| 8 | Task deletion works | Automated DELETE tests; manual 9–10; browser 10 | Pass |
| 9 | Status update works | Automated PATCH tests; manual 7; browser 8–9 | Pass |
| 10 | Search works | Automated search tests; manual 5; browser 14 | Pass |
| 11 | Filtering works | Automated filter tests; manual 6; browser 14 (URL filters) | Pass. FilterBar browser checks: 15 of 16 passed. The failed check (Back did not return to the previous filters) was fixed in commit ed184c9 and retested: Pass. |
| 12 | Invalid form submissions are handled | Browser 5 | Pass |
| 13 | Invalid API requests are handled | Automated 400 tests (validation, malformed JSON, invalid filters, `null` values); 413 check | Pass |
| 14 | Invalid IDs are handled | Automated invalid-id tests; browser 12 | Pass |
| 15 | Nonexistent records return appropriate errors | Automated 404 tests; manual 10; browser 11 | Pass |
| 16 | Database errors are handled | Validation and cast errors → 400 (automated); missing `MONGODB_URI` → clear exit; API unavailable → error state with Retry (browser 15) | Partly tested. **Not executed:** losing the database connection while the server is running. |
| 17 | Refreshing preserves stored data | Browser 16 | Pass |
| 18 | Responsive layout works | Browser 17; `screenshots/mobile.png` | Pass |

## Bugs Found and Fixed

1. **The test script failed on Node 24.** `node --test tests/` treated the folder as a single file. Changed to `node --test "tests/**/*.test.js"`.
2. **`null` values bypassed enum validation.** Mongoose skips the `enum` check for `null`, so `PUT { "status": null }` or `POST { "category": null }` would have saved `null`. The fix makes `type`, `category`, `priority` and `status` `required` (defaults still apply when a field is left out). Two regression tests were added and pass.
3. **The task title column was too narrow at 1024 px.** Titles wrapped onto four lines. Fixed with a minimum width for the title column and no wrapping for the date column.
4. **Lint warning `set-state-in-effect` on the dashboard.** The data-loading code was moved into a reusable `useApi` hook. Lint now reports 0 warnings.
5. **The Back button skipped filter changes.** Every filter change replaced the current browser history entry, so Back left the task list instead of returning to the previous filters. Dropdown, sort and Clear changes now add a history entry; typing in the search box still replaces it. Fixed in commit ed184c9 and retested in the browser.
6. **An update racing a delete returned 500.** If a task was deleted between the update handler loading it and saving it, Mongoose threw `DocumentNotFoundError`, which the error handler did not map, so the client got a 500. The error handler now returns 404 "Task not found" (Code0 Activity 5). Two regression tests were added and pass, and a separate check that sends a real DELETE request in the middle of a PUT and a PATCH also returns 404.

## Open Observations

- **A one-time 10-second hang on the Edit page.** On the first visit to `/tasks/:id/edit`, the request for the task did not finish within axios's 10-second timeout, and the page showed the network error with Retry. Retry worked, and three later visits loaded normally. The server log showed one of the two requests ending without a response (`- - ms`). It could not be reproduced:
  - Three more visits to the Edit page loaded normally.
  - A probe script sent 30 requests (15 through the Vite proxy, 15 directly to Express), with pauses of 0–7 seconds, including several right around Node's 5-second keep-alive timeout. All 30 returned 200 in 47–186 ms.

  The likely cause is a temporary stall between the dev proxy and Express, or between Express and Atlas, rather than application logic. The app handled it correctly: it showed an error state with Retry instead of hanging forever. Server startup now gives up after 10 seconds (`serverSelectionTimeoutMS`) when MongoDB cannot be reached, so a database that can't be reached fails quickly with a clear message.

## Known Limitations of the Testing

- There are no automated frontend tests (component or end-to-end). The frontend was checked manually in the browser.
- Losing the database connection while the server is running was not tested.
- Performance and load were not tested; there is no pagination (see `architecture.md`).
