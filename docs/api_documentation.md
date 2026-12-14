# API Documentation

REST API for CloudOps Tracker, built with Express 5 and Mongoose.

## Base URL

| Environment | URL |
| --- | --- |
| Local server | `http://localhost:5000/api` |
| From the React dev server | `/api` (Vite proxies it to port 5000) |

All request and response bodies are JSON. Send `Content-Type: application/json` with POST, PUT and PATCH requests. The maximum body size is 100 kB.

## Response Format

Every successful response has this shape:

```json
{ "success": true, "data": { }, "message": "Task created" }
```

`message` is only included on create, update, status and delete.

Every error response has this shape:

```json
{ "success": false, "error": { "message": "Validation failed", "details": { "title": "Title is required" } } }
```

`details` is only included for validation errors (one entry per invalid field).

## Task Object

| Field | Type | Rules | Default |
| --- | --- | --- | --- |
| `_id` | string (ObjectId) | Set by MongoDB | – |
| `title` | string | Required, trimmed, 3–120 characters | – |
| `description` | string | Trimmed, max 2000 characters | `""` |
| `type` | string | `Task`, `Incident` | `Task` |
| `category` | string | `AWS`, `DevOps`, `Networking`, `Monitoring`, `Security`, `General` | `General` |
| `priority` | string | `Low`, `Medium`, `High`, `Critical` | `Medium` |
| `status` | string | `Open`, `In Progress`, `Resolved` | `Open` |
| `assignedTo` | string | Trimmed, max 80 characters | `""` |
| `resolvedAt` | date or null | Set by the server when status becomes `Resolved`, cleared when it changes back | `null` |
| `createdAt` | date | Set by Mongoose timestamps | – |
| `updatedAt` | date | Set by Mongoose timestamps on every change | – |

Clients can only set `title`, `description`, `type`, `category`, `priority`, `status` and `assignedTo`. Any other field in the request body (for example `_id`, `createdAt` or `resolvedAt`) is ignored.

The allowed values are defined once in `server/utils/constants.js`.

`type`, `category`, `priority` and `status` cannot be `null`: leave a field out to get its default, but sending `null` returns `400` with "`<Field> is required`".

## Endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Server and database status |
| GET | `/api/tasks` | List tasks, with search, filters and sorting |
| GET | `/api/tasks/:id` | Get one task |
| POST | `/api/tasks` | Create a task |
| PUT | `/api/tasks/:id` | Update a task |
| PATCH | `/api/tasks/:id/status` | Change only the status |
| DELETE | `/api/tasks/:id` | Delete a task |
| GET | `/api/dashboard/stats` | Dashboard statistics |

### GET /api/health

```json
200 { "success": true, "data": { "status": "ok", "db": "connected" } }
```

`db` is `"disconnected"` when Mongoose is not connected.

### GET /api/tasks

Query parameters (all optional, and they can be combined):

| Parameter | Values | Effect |
| --- | --- | --- |
| `search` | any text | Case-insensitive match in `title`, `description` or `assignedTo`. Special characters such as `(` or `.` are matched literally. |
| `status` | `Open`, `In Progress`, `Resolved` | Exact match |
| `priority` | `Low`, `Medium`, `High`, `Critical` | Exact match |
| `category` | `AWS`, `DevOps`, `Networking`, `Monitoring`, `Security`, `General` | Exact match |
| `type` | `Task`, `Incident` | Exact match |
| `sort` | `newest` (default), `oldest`, `updated`, `priority` | `priority` puts Critical first, then High, Medium, Low; newest first within each priority |

Example: `GET /api/tasks?type=Incident&priority=Critical`

```json
200 {
  "success": true,
  "data": {
    "items": [
      {
        "_id": "6b1f890af81a88cd7c20e53f",
        "title": "EC2 CPU alarm firing on api-prod",
        "description": "CloudWatch alarm: CPUUtilization > 90% for 15 minutes on api-prod instances.",
        "type": "Incident",
        "category": "AWS",
        "priority": "Critical",
        "status": "Open",
        "assignedTo": "Arjun",
        "resolvedAt": null,
        "createdAt": "2026-12-14T06:13:30.096Z",
        "updatedAt": "2026-12-14T06:13:30.096Z",
        "__v": 0
      }
    ],
    "count": 1
  }
}
```

Errors:

- `400` when a filter or sort value is not in its allowed list, or a parameter is repeated (for example `?status=Done` or `?status=Open&status=Resolved`). Example: `{ "success": false, "error": { "message": "Invalid status. Allowed values: Open, In Progress, Resolved" } }`

### GET /api/tasks/:id

```json
200 { "success": true, "data": { "_id": "...", "title": "...", "...": "..." } }
```

Errors:

- `400` `Invalid task id` when `:id` is not a valid MongoDB ObjectId
- `404` `Task not found` when no task has that id

### POST /api/tasks

Request:

```json
{
  "title": "Rotate IAM access keys",
  "description": "Quarterly rotation of access keys for CI service accounts.",
  "type": "Task",
  "category": "Security",
  "priority": "High",
  "assignedTo": "Arjun"
}
```

Only `title` is required. If `status` is `Resolved`, `resolvedAt` is set to the current time.

```json
201 { "success": true, "data": { "_id": "...", "status": "Open", "resolvedAt": null, "createdAt": "...", "updatedAt": "...", "...": "..." }, "message": "Task created" }
```

Errors:

- `400` `Validation failed` with `details`, for example:

  ```json
  { "success": false, "error": { "message": "Validation failed", "details": { "title": "Title is required", "priority": "Priority must be one of: Low, Medium, High, Critical" } } }
  ```

- `400` `Malformed JSON in request body` when the body is not valid JSON
- `413` when the body is larger than 100 kB

### PUT /api/tasks/:id

Send any of the editable fields. Fields you leave out keep their current values. Changing `status` to `Resolved` sets `resolvedAt`; changing it to anything else clears it.

```json
PUT /api/tasks/6b1f890af81a88cd7c20e540
{ "priority": "Critical", "assignedTo": "Sam" }
```

```json
200 { "success": true, "data": { "...": "updated task" }, "message": "Task updated" }
```

Errors: `400` (invalid id, validation failed, malformed JSON), `404` (task not found).

### PATCH /api/tasks/:id/status

Request:

```json
{ "status": "Resolved" }
```

```json
200 { "success": true, "data": { "status": "Resolved", "resolvedAt": "2026-12-14T06:13:32.147Z", "...": "..." }, "message": "Status updated" }
```

Errors:

- `400` `Status is required` when `status` is missing or empty
- `400` `Status must be one of: Open, In Progress, Resolved`
- `400` `Invalid task id`
- `404` `Task not found`

### DELETE /api/tasks/:id

```json
200 { "success": true, "data": { "id": "6b1f890af81a88cd7c20e541" }, "message": "Task deleted" }
```

Errors: `400` (invalid id), `404` (task not found).

### GET /api/dashboard/stats

Computed with one MongoDB aggregation (`$facet`). Every allowed value is always present, with `0` when there are no matching tasks.

```json
200 {
  "success": true,
  "data": {
    "total": 3,
    "byStatus": { "Open": 1, "In Progress": 1, "Resolved": 1 },
    "byPriority": { "Low": 0, "Medium": 1, "High": 1, "Critical": 1 },
    "byCategory": { "AWS": 1, "DevOps": 0, "Networking": 1, "Monitoring": 0, "Security": 1, "General": 0 },
    "byType": { "Task": 1, "Incident": 2 },
    "openCritical": 0,
    "recent": [
      { "_id": "...", "title": "EC2 CPU alarm firing on api-prod", "category": "AWS", "priority": "Critical", "status": "Resolved", "updatedAt": "2026-12-14T06:13:32.148Z" }
    ]
  }
}
```

- `openCritical`: tasks with priority `Critical` whose status is not `Resolved`
- `recent`: up to 5 tasks, most recently updated first

## Error Codes

| Status | When |
| --- | --- |
| 200 | Successful read, update or delete |
| 201 | Task created |
| 400 | Validation failed, invalid filter/sort value, invalid task id, missing status, malformed JSON |
| 404 | Task not found, or unknown route (`Route not found`) |
| 409 | Duplicate key (handled centrally; no unique fields exist yet) |
| 413 | Request body larger than 100 kB |
| 500 | Unexpected server or database error. In production the message is replaced with `Internal server error`; the full error is only logged on the server. |
