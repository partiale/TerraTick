# TerraTick API

The API is a standard-library Go service that manages scheduled HTTP tasks and execution history.

## Run

```bash
go run ./cmd/server
```

Environment variables:

- `PORT`: HTTP port, defaults to `8080`.
- `DATA_DIR`: JSON persistence directory, defaults to `./data`.
- `EXECUTION_BODY_LIMIT_BYTES`: maximum saved response body bytes, defaults to `65536`.
- `ALLOWED_ORIGINS`: comma-separated CORS origins, defaults to `http://localhost:3000`.

## Endpoints

- `GET /health`
- `POST /api/auth/guest`
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/me`
- `GET /api/users?query={email-or-id}`
- `GET /api/tasks`
- `POST /api/tasks`
- `PUT /api/tasks/{id}`
- `PATCH /api/tasks/{id}/status`
- `POST /api/tasks/{id}/run`
- `DELETE /api/tasks/{id}`
- `GET /api/tasks/{id}/shares`
- `POST /api/tasks/{id}/shares`
- `DELETE /api/tasks/{id}/shares/{userId}`
- `GET /api/executions?taskId={id}&date={YYYY-MM-DD}&limit={n}&offset={n}`
- `GET /api/executions/{id}?taskId={taskId}&date={YYYY-MM-DD}`

`GET /api/executions` returns a paginated object:

```json
{
  "items": [],
  "nextOffset": 50,
  "hasMore": true
}
```

## Storage Layout

```text
data/
├── users.json
├── sessions.json
├── tasks.json
├── shares.json
└── executions/
    └── {taskId}/
        └── YYYY-MM-DD.jsonl
```

The API migrates the earlier single-file snapshot format when it sees a legacy `tasks.json` object with `users`, `tasks`, `shares`, and `executions` fields. Metadata JSON files are written through a same-directory temporary file followed by rename, so readers do not observe partially written files.

## Docker

Build and run the API image directly:

```bash
docker build -t terratick-api apps/api
docker run --rm -p 8080:8080 -v terratick-data:/app/data terratick-api
```

For the full stack, use the root compose file:

```bash
docker compose up --build
```

## Identity

All task APIs require an identity. The web app sends one automatically when an identity exists.

- Member users authenticate with `Authorization: Bearer {token}`.
- Guests authenticate with `X-Guest-Fingerprint: {browser-fingerprint}`.

Guest users are created lazily: an anonymous visitor receives a guest identity only when they create their first task. The browser fingerprint is stored locally so the same browser can keep managing those tasks. If multiple guest users share the same normalized fingerprint, the API returns the earliest guest and migrates duplicate-owned tasks and shares to that primary guest. Since guests do not have email addresses, share to a guest by their user ID.

## Permissions

- `owner`: can view, edit, run, pause, delete, and share a task.
- `editor`: can view, edit, run, and pause a task.
- `viewer`: can view the task and execution history only.

New tasks are owned by the identity that created them. Shared permissions are stored separately from tasks so the model can later move cleanly to SQL tables such as `users`, `tasks`, `task_shares`, and `executions`.

This first version uses SHA-256 password hashing to keep the no-dependency Go prototype simple. Replace it with bcrypt/argon2 and server-side session expiration before production use.

## Schedule Types

Interval task:

```json
{
  "name": "Partner webhook",
  "scheduleType": "interval",
  "intervalSeconds": 300,
  "method": "POST",
  "url": "https://api.example.com/webhook",
  "timeoutSeconds": 10
}
```

Daily task:

```json
{
  "name": "Morning sync",
  "scheduleType": "daily",
  "dailyTime": "09:30",
  "method": "GET",
  "url": "https://api.example.com/sync",
  "timeoutSeconds": 10
}
```

Daily schedules are evaluated in UTC in this first version.
