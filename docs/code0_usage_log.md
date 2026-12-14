# Code0 Usage Log

> Prompts and responses are copied from the Code0 (CodeZero) sessions in VS Code: Activities 2-4 word for word from the full session text, Activities 1 and 5 from the screenshots (only the visible part). Each Code0 suggestion was checked against the code with tests and scripts; some of those checks were run with Claude Code.

## Activity 1

### Development task

Understand the project structure and architecture

### Exact prompt entered into Code0

> Activity 1: explain the project's structure and architecture.

### Code0's actual response

~~~~text
Thought
Listed files in cloudops-tracker
Found files matching **/*.{js,jsx,ts,tsx,json,md,py,yml,yaml,sql,css…
Ran Power shell git ls-files
Thought
Read 18 files
Thought
Read 3 files
Thought
CloudOps Tracker is a MERN app (MongoDB, Express, React, Node) for tracking cloud infrastructure tasks and incidents. It's a monorepo with a separate `client/` and `server/`, and the two talk only over a JSON REST API under `/api`. I read this from your local checkout, because CodeZero hasn't indexed this repository.
~~~~

(Transcribed from the screenshot; the visible part of the reply is reproduced above.)

### How it helped

It gave a quick map of the codebase before any review work: a MERN monorepo with separate `client/` and `server/` folders that only talk to each other through a JSON REST API under `/api`. That made the later schema, API and component activities easier to scope.

### How I verified it

The visible part of the explanation was compared with the repository. `client/` and `server/` are separate packages, the client calls the API through `/api` (the Vite dev server proxies it to Express), and Express mounts its routes under `/api/tasks`, `/api/dashboard` and `/api/health`. The visible explanation matched the code.

### Final outcome

No code changes. Used as orientation for Activities 2-5.

### Evidence

screenshots/code0/activity-1.png

## Activity 2

### Development task

Review the Mongoose Task schema (database design)

### Exact prompt entered into Code0

> review the schema in server/models/Task.js

### Code0's actual response

~~~~text
Thought
ReadTask.js
Searched forTask\.(find|create|update|delete|aggregate|coun…
Let me check the controller to see how the queries line up with the indexes.
ReadtaskController.js
Readconstants.js
Thought
Searched for\.(description|assignedTo)\b
Searched fordescription|assignedTo|initial|useState
ReadTaskForm.jsx
Thought
I reviewed `server/models/Task.js` and found no bugs. The validation is solid. My suggestions are about indexing and about where one rule is enforced. To check how the schema is used, I also read the task controller, `utils/constants.js` and the client form.
What's working well

* Allowed values are listed once. The model, the controllers and the tests all import them from `utils/constants.js`, so they can't drift apart.
* The `required` trick on the four list fields is correct, and the comment explains it well. Mongoose skips the allowed-values check for `null`, so without `required` a request like `{ status: null }` would be saved. A field that's simply left out still gets its default. Tests cover this (`tasks.test.js:74`, `:237`).
* Trimming happens before the length checks. So a title of `" "` is rejected as missing, not saved as three spaces.
* Clients can't set `resolvedAt` themselves. It isn't in `EDITABLE_FIELDS`, and writes go through `save()`/`create()`, so validation always runs.

Suggestions, most useful first
1. The indexes don't match the queries the app actually runs. `Task.js:68-70`

* Every list request sorts by `createdAt` or `updatedAt`, and neither is indexed. Even the unfiltered default list does a full scan plus an in-memory sort.
* `status` has 3 possible values and `priority` has 4. Indexes on fields with so few values rarely help on their own, and the dashboard's `status: { $ne: 'Resolved' }` filter can't make good use of them.
* `type` can be filtered on but has no index.

A better fit for the real queries:

```
jstaskSchema.index({ createdAt: -1 });
taskSchema.index({ updatedAt: -1 });
taskSchema.index({ status: 1, createdAt: -1 }); // also serves status-only filters
```

At this app's size it makes no practical difference, so treat it as tidying up rather than a fix.
2. The `resolvedAt` rule lives in the controller, not the model. `Task.js:59`, `taskController.js:31-35, 94`
The "set `resolvedAt` when Resolved, clear it otherwise" logic is written twice: once in `applyStatus` and once in `createTask`. Every current write path goes through it, but a future `findByIdAndUpdate`, seed script or migration would skip it silently. A `pre('validate')` hook in the model would enforce it in one place:

```
jstaskSchema.pre('validate', function () {
  if (!this.isModified('status')) return;
  if (this.status !== 'Resolved') this.resolvedAt = null;
  else if (!this.resolvedAt) this.resolvedAt = new Date();
});
```

The `else if` keeps the current behaviour of not resetting the timestamp when a task that's already Resolved is saved again.
3. Sorting by priority happens in JavaScript. `taskController.js:76-80`
Priority is stored as a word, so the database can't sort it in rank order. The controller loads all matching tasks and sorts them in JavaScript. That's fine now, but it blocks adding pages to the list later. Two ways out: store a numeric rank alongside the word, or do the sort in a database query that ranks the four values itself.
4. Small nits

* `description` and `assignedTo` default to `''` but still accept `null`, because only the list fields are `required`. The client copes (`TaskForm.jsx:33` falls back to empty strings), but stored data can end up with both `''` and `null` for the same meaning. Either change `null` to `''` with a setter, or accept it as is.
* `assignedTo` is free text, not a link to a user record. That's reasonable while the app has no logins, but filtering "my tasks" will depend on exact spelling.
* Mongoose's internal version field (`__v`) appears in every API response. If you'd rather hide it, add `versionKey: false` or a `toJSON` transform.

None of these are blocking. If you want any of them done, #1 and #2 are each a few lines; #2 would also need a test that writes outside the controller.
38s · 4.7k tokens · 7 tools
~~~~

### How it helped

Code0 reviewed `server/models/Task.js` and found no bugs. It confirmed that `required` on the four list fields stops `null` from being saved, and suggested indexes on `createdAt`/`updatedAt`, a `pre('validate')` hook for `resolvedAt`, and a setter that turns `null` into `''` for `description` and `assignedTo`.

### How I verified it

Each point was checked against `Task.js` and `taskController.js`. The `null` protection on the list fields is covered by the existing POST and PUT `null` tests, which pass. The index, hook and setter suggestions are valid, but none is needed at this data size.

### Final outcome

The schema was kept as it is. The suggestions are possible future improvements.

### Evidence

screenshots/code0/activity-2.png

## Activity 3

### Development task

Review the Express REST API controller

### Exact prompt entered into Code0

> review the API in server/controllers/taskController.js

### Code0's actual response

~~~~text
Thought
I'll read the controller and its routes myself, and hand a full review to the PR Reviewer agent at the same time.
ReadtaskController.js
Searched for files 3 times
Brought in a specialist
Asked PR Reviewer: Review the REST API controller at C:\Users\ARJUN V\Documents\cloudops-tracker\server\controllers\taskController.js (Express 5 + Mongoose, ES modules). Read it …
Read 5 files
Thought
Readapp.js
Found files matchingserver/{tests,test,__tests__}/**/*.js
Received the findings

```
{
  "id": "s1797237252331466"
}
```


```
PR Reviewer (helper s1797237252331466) is still working (1m 4s so far). Don't wait on it: carry on with other work, or end your turn. Its report comes back to you by itself when it finishes.

6,940 of this message's 2,000,000 tokens used.
```

Thought
Searched forit\(|test\(
Thought
PR Reviewer finished · 1m 16s
I've reviewed it myself. The PR Reviewer agent is still doing a second pass, and I'll add anything new and verified from it when it reports.
Review: `server/controllers/taskController.js`
Overall: solid, with no bugs found. Input is checked at each boundary. Clients can only set fields listed in `EDITABLE_FIELDS`. Search terms are regex-escaped. Array and object query params are rejected by the `typeof` checks. Bad ids are caught by `validateObjectId` before they reach Mongo. Mongoose errors become 400s in `errorHandler.js`. `tasks.test.js` covers every route, including the `resolvedAt` changes, null enum values and regex special characters.
Worth fixing (risks)

1. The list has no limit (`taskController.js:74`). `GET /api/tasks` returns every matching document, and `?search=` scans titles, descriptions and assignees across the whole collection with no index. Fine for a demo, but it gets slow as tasks pile up. Smallest fix: add `limit`/`page` (or a hard cap such as `.limit(500)`).
2. Priority sort runs in memory (`taskController.js:78-80`). It works only because everything is loaded first. Adding a limit would break it: you'd sort one page instead of the full result. Sort by rank in the database instead (an aggregation with `$addFields: { rank: { $indexOfArray: [PRIORITIES, '$priority'] } }`), or store a numeric rank on the document.
3. There's no authentication. Anyone who can reach the server can create, edit or delete tasks. The CORS setting only restricts browsers, not other clients. Acceptable if this stays local or a portfolio project; otherwise it's the biggest gap.

Minor (nits)

* `PRIORITY_RANK` repeats the order in `PRIORITIES` (`:18`). You could derive it: `Object.fromEntries(PRIORITIES.map(...))`. Note that `PRIORITIES` runs Low→Critical, so you'd need to reverse it. If a stored priority were ever missing from the map, the sort comparator would get `NaN`.
* `PUT` works as a partial update (`:100-107`): fields left out are kept, not reset. That's really PATCH behaviour. It's fine as long as the API docs and client expect it; otherwise rename it or document it.
* Whitespace-only search (`:61-63`): `?search=%20%20` becomes an empty regex after `trim()`, which matches everything. Harmless, but it does a regex query for nothing. Check for an empty string after trimming.
* Updates can overwrite each other (`:101-105`). `updateTask` reads the task, changes it and saves it. Two clients editing the same field at once means the last save wins, with no version check. Low priority for this app.
* `__v` is returned in responses. Add `versionKey: false` or a `toJSON` transform if you want a cleaner API.

Tests that could be added

* A PUT with a `status` change plus an invalid other field. This should confirm `resolvedAt` isn't saved, since validation fails before save. I believe that's correct today, but no test covers it.
* Repeated query params (`?status=Open&status=Resolved`) should return 400.
* A PUT that sets `Resolved` on a task that's already Resolved should keep the original `resolvedAt`.

No changes made. Tell me which of these you want fixed. Items 1 and 2 go together, and adding pagination is a new API option, so I'd plan that before building it.
1m 32s · 5.8k tokens · 14 tools
Results from a helper: Review the REST API controller at C:\Users\ARJUN V\Document…
What the agent was sent
Thought
Searched for"version"
Searched forDocumentNotFoundError\(|function isValidObjectI…
Thought
The PR Reviewer has finished its second pass. It found nothing that changes my overall verdict, but it raised four issues I hadn't. I checked the first two against the code and the Mongoose source (v9.13.4); the third is standard Mongoose behaviour and I didn't test it.
New points:

1. Bug: a PUT or PATCH that races a DELETE returns 500 instead of 404. `taskController.js:105` and `:120` load the task and then call `task.save()`. If someone deletes the task in between, Mongoose throws `DocumentNotFoundError` (`mongoose/lib/model.js:557`). `errorHandler.js` has no case for that error, so the client gets a 500 and a stack trace is logged. Fix: one line in `normalize()`, before the generic fallback: `if (err instanceof mongoose.Error.DocumentNotFoundError) return { status: 404, message: 'Task not found' };`. This is the only item I'd fix soon.
2. Small: some ids that aren't real ObjectIds get through `validateObjectId`. `mongoose.isValidObjectId` accepts any 12-character string; Mongoose's own docs say so (`mongoose.js:1136-1138`). So `GET /api/tasks/abcdefghijkl` returns 404 instead of 400 "Invalid task id". Nothing breaks; the status code is just inconsistent. Fix: use `mongoose.isObjectIdOrHexString` in `validateObjectId.js:7`.
3. Small: an explicit `null` is saved for `description` and `assignedTo`. Schema defaults only apply when a field is left out, so `{ description: null }` is stored as `null` instead of `''`. Fix: add a setter on both fields: `set: v => v ?? ''`.
4. Small: sorts have no tiebreaker. Tasks created in the same millisecond can come back in a different order on each request. Fix: add `_id` to the sort, e.g. `{ createdAt: -1, _id: -1 }`.

It also adds two details to points I'd already made:

* No limit on the list: there's no index on `createdAt` or `updatedAt`, so the default sorts also make MongoDB scan every task.
* Priority sort: `PRIORITY_RANK` (`taskController.js:18`) can be computed from `PRIORITIES` in `constants.js`. Then adding a new priority can't break the sort.

More tests to add, besides the ones I listed:

* A PUT that tries to set `resolvedAt`, `_id` or `createdAt` (today only POST checks that these are ignored).
* `sort=oldest` and `sort=updated`.
* Whitespace-only search.
* A request body over 100 KB, which should return 413.
* An id that is 12 characters but not hex.
* The PUT-races-DELETE case above.

It agreed with the rest of my review: field whitelisting, query checks, error mapping, `resolvedAt` handling and response shapes are all fine.
I haven't changed anything. Points 1–4 together are about a dozen lines, and I can make them straight away if you want. Adding pagination would add new query options to the API, so I'd plan that first.
16s · 1.6k tokens · 2 tools
~~~~

### How it helped

Code0 (with its PR Reviewer helper) found a real bug: if a task is deleted between `findById` and `save()` in an update, the API returns 500 instead of 404. It also pointed out that the list has no pagination, that priority sorting happens in memory and that there is no authentication.

### How I verified it

A script against an in-memory MongoDB confirmed the bug: `save()` after a delete throws `DocumentNotFoundError`, and the error handler returned 500. Code0 also claimed that `mongoose.isValidObjectId` accepts any 12-character string. Tested on Mongoose 9.13.4, `isValidObjectId('abcdefghijkl')` is `false` and `GET /api/tasks/abcdefghijkl` returns 400, so that claim does not apply to this version.

### Final outcome

The race bug became Activity 5. Pagination, in-memory priority sorting and authentication are listed as known limitations in the README. `validateObjectId` was not changed.

### Evidence

screenshots/code0/activity-3.png

## Activity 4

### Development task

Build the FilterBar React component

### Exact prompt entered into Code0

> have it help you build client/src/components/FilterBar.jsx. It needs dropdowns for status, priority, category, type and sort, plus a Clear button. The TODO in the file lists the props.

### Code0's actual response

~~~~text
Thought
ReadFilterBar.jsx
Found files matchingclient/src/**/*.{jsx,js,css}
Thought
Readconstants.js
ReadTaskList.jsx
Searched forfilter-|\.field|\.btn
Readglobal.css
Thought
This fits in one file, the props are already defined, and the styles already exist, so I'm writing it myself rather than handing it to a helper. Next I'll replace the placeholder in `FilterBar.jsx`.
WroteFilterBar.jsx+61−0
@@ -1,0 +1,61 @@
+import { CATEGORIES, DEFAULT_FILTERS, PRIORITIES, SORTS, STATUSES, TYPES } from '../constants.js';
+ 
+// Props contract (TaskList keeps every filter in the URL query string):
+//   filters  = { search, status, priority, category, type, sort }  – current values
+//   onChange(name, value)  – call with e.g. ('status', 'Open'); '' removes a filter
+//   onReset()              – clears all filters
+ 
+const SELECT_FILTERS = [
+  { name: 'status', label: 'Status', all: 'All statuses', options: STATUSES },
+  { name: 'priority', label: 'Priority', all: 'All priorities', options: PRIORITIES },
+  { name: 'category', label: 'Category', all: 'All categories', options: CATEGORIES },
+  { name: 'type', label: 'Type', all: 'All types', options: TYPES },
+];
+ 
+export default function FilterBar({ filters, onChange, onReset }) {
+  const isDefault = Object.entries(DEFAULT_FILTERS).every(([key, fallback]) => filters[key] === fallback);
+ 
+  return (
+    <div className="filter-bar" role="search">
+      <label className="field filter-search">
+        <span className="field-label">Search</span>
+        <input
+          type="search"
+          value={filters.search}
+          placeholder="Search title, description or assignee"
+          onChange={(event) => onChange('search', event.target.value)}
+        />
+      </label>
+ 
+      {SELECT_FILTERS.map(({ name, label, all, options }) => (
+        <label key={name} className="field">
+          <span className="field-label">{label}</span>
+          <select value={filters[name]} onChange={(event) => onChange(name, event.target.value)}>
+            <option value="">{all}</option>
+            {options.map((option) => (
+              <option key={option} value={option}>
+                {option}
+              </option>
+            ))}
+          </select>
+        </label>
+      ))}
+ 
+      <label className="field">
+        <span className="field-label">Sort by</span>
+        <select value={filters.sort} onChange={(event) => onChange('sort', event.target.value)}>
+          {SORTS.map(({ value, label }) => (
+            <option key={value} value={value}>
+              {label}
+            </option>
+          ))}
+        </select>
+      </label>
+ 
+      <button type="button" className="button" onClick={onReset} disabled={isDefault}>
+        Clear
+      </button>
+    </div>
+  );
+}
+ 

```
The file C:\Users\ARJUN V\Documents\cloudops-tracker\client\src\components\FilterBar.jsx has been updated successfully. (file state is current in your context — no need to Read it back)
```

Thought
Ran Power shellcd client; npm run lint --silent; npm run build…
Thought
I built the filter bar in `client/src/components/FilterBar.jsx` myself instead of handing it to a helper: it's one file, the TODO already lists the props, and the styles were already in place. Lint and the production build both pass. I haven't run the app in a browser to try the filters.
What it has:

* Search works the same as before.
* Status, Priority, Category and Type are dropdowns. Each starts with an "All …" option, which sends `''` so that filter is removed. The choices come from the lists in `constants.js`, so they match the server.
* Sort by shows the four sort options from `constants.js`, with "Newest first" as the default.
* Clear calls `onReset()`. It's greyed out when every filter is already at its default.

Every change goes through `onChange(name, value)`, so `TaskList` updates the filters in the URL exactly as it already did. Nothing in `TaskList.jsx` or the CSS needed to change.
I took out the TODO and the eslint-disable line, since all three props are now used.
The two untracked screenshots in `screenshots/code0/` are untouched, and nothing is committed yet.
41s · 3.7k tokens · 8 tools
~~~~

### How it helped

Code0 wrote `client/src/components/FilterBar.jsx` from the props listed in the TODO: a search box, Status, Priority, Category and Type dropdowns with an "All ..." option, a Sort select and a Clear button that is disabled when every filter is at its default.

### How I verified it

`npm run lint` and `npm run build` passed. 16 browser checks were run (each dropdown, the four sorts, combined filters with search, Clear, refresh, the empty state, 375 px and 1280 px layouts, keyboard access and the console): 15 passed. The failed check, Back not returning to the previous filters, was caused by `TaskList.jsx` replacing browser history entries, not by FilterBar. It was fixed in commit `ed184c9` and retested.

### Final outcome

FilterBar was committed in `4d2f2b0` exactly as Code0 wrote it.

### Evidence

screenshots/code0/activity-4.png

## Activity 5

### Development task

Debug: 500 instead of 404 when a task is deleted during an update

### Exact prompt entered into Code0

> Please investigate and fix the...

(Only the start of the prompt is visible in the screenshot, as the session title.)

### Code0's actual response

~~~~text
Searched for save\(|findById|deleteOne|findByIdAnd|DocumentN…
Read taskController.js
Read tasks.test.js
Thought for 1s
Read package.json
Found files matching […]
Thought
This is a small, named fix, so I'[…]
5xx fallthrough so no other m[…]
Editing errorHandler.js

Allow Edit?
C:\Users\ARJUN V\Documents\cloudops-tracker\server\middleware\errorHandl…  +6 -0
@@ -25,1 +25,7 @@
25 +  // save() found no document to update: it was deleted after we[…]
26 +  // (e.g. a DELETE landing between findById and save in an upda[…]
27 +  if (err instanceof mongoose.Error.DocumentNotFoundError) {
28 +    return { status: 404, message: `${err.modelName || 'Document[…]
29 +  }
30 +
31     // Unique index violation
server\middleware\errorHandler.js
This writes to cloudops-tracker at C:\Users\ARJUN V\Documents\cloudops-tracker. File: C:\Users\ARJUN V\Documents\cloudops-tracker\server\middleware\errorHandler.js. No plan has been approved, so the change is yours to allow.
[Cancel...] [Allow]

Editing errorHandler.js ••• 36s
~~~~

(Transcribed from the screenshot; the visible part of the reply is reproduced above. `[…]` marks text cut off in the screenshot.)

Files changed in the commit for this activity (`git show 1583139 --stat`):

- `server/middleware/errorHandler.js` (+8)
- `server/tests/tasks.test.js` (+31)

The screenshot shows Code0's first draft, which used `err.modelName`. The committed version reads the model name from the error message instead (`/on model "([^"]+)"/`) and falls back to `Resource`.

### How it helped

Code0 added a `DocumentNotFoundError` case to `server/middleware/errorHandler.js` that returns 404 "Task not found" in the standard error shape, and two regression tests (PUT and PATCH) that delete the task right after the handler loads it.

### How I verified it

`npm test`: 35 tests, 35 passed (33 existing plus the 2 new ones). A separate check ran the real app against an in-memory MongoDB and sent a real DELETE request between loading and saving: PUT and PATCH both returned 404 `{"success":false,"error":{"message":"Task not found"}}` and the task was not recreated. Calling the error handler directly confirmed that the other error types keep their status codes (15 of 15 checks passed).

### Final outcome

Committed in `1583139`. An update that races a delete now returns 404 instead of 500.

### Evidence

screenshots/code0/activity-5.png
