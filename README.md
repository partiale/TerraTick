# TerraTick

TerraTick is a Go + Next.js monorepo for creating and managing scheduled online jobs. It provides a warm, natural dashboard for configuring interval or daily tasks that call external HTTP endpoints on schedule.

## Project Structure

```text
.
├── apps
│   ├── api      # Go scheduler API
│   └── web      # Next.js dashboard, deployable to Vercel
├── package.json # workspace scripts
└── README.md
```

## Quick Start

### API

```bash
cd apps/api
go run ./cmd/server
```

The API starts on `http://localhost:8080` by default.

### Web

```bash
cd apps/web
pnpm install
pnpm run dev
```

Create `apps/web/.env.local` if the API is not on the default URL:

```bash
NEXT_PUBLIC_API_BASE_URL=http://localhost:8080
```

## Deployment

The Next.js app can be deployed to Vercel from `apps/web`. Set `NEXT_PUBLIC_API_BASE_URL` in Vercel to the public URL of the Go API.

The Go API can be deployed to any platform that runs Go services, such as Fly.io, Render, Railway, a VPS, or Kubernetes. A Dockerfile is included.

### Docker Compose

Run the full stack locally with Docker:

```bash
docker compose up --build
```

Then open:

- Web: `http://localhost:3000`
- API: `http://localhost:8080`

Scheduler data is persisted in the named Docker volume `terratick-data`, mounted at `/app/data` inside the API container.

You can customize ports and browser-facing API URL with environment variables:

```bash
WEB_PORT=3000 \
API_PORT=8080 \
NEXT_PUBLIC_API_BASE_URL=http://localhost:8080 \
ALLOWED_ORIGINS=http://localhost:3000 \
docker compose up --build
```

Or copy the example file:

```bash
cp .env.docker.example .env
docker compose up --build
```

`NEXT_PUBLIC_API_BASE_URL` is baked into the Next.js client bundle at build time. Set it before building the web image for each deployment environment:

```bash
NEXT_PUBLIC_API_BASE_URL=https://api.example.com docker compose build web
docker compose up -d
```

Useful Docker commands:

```bash
docker compose ps
docker compose logs -f api
docker compose logs -f web
docker compose down
```

If the web image fails while Corepack is fetching pnpm, make sure the root `package.json` keeps the pinned `packageManager` field. In corporate networks with TLS inspection, configure Docker to trust your company CA certificate before building; otherwise package downloads from `registry.npmjs.org` may fail with certificate errors.

Remove persisted scheduler data too:

```bash
docker compose down -v
```

## Features

- Create interval or daily scheduled HTTP jobs.
- Pause, resume, run now, and delete tasks.
- Guest usage through browser-fingerprint identity.
- Stable browser guest identity with duplicate-guest cleanup on the API side.
- Member registration and login with bearer-token sessions.
- Owner, editor, and viewer permissions for shared tasks.
- Search and filter task views by all, owned, and shared tasks.
- Inspect request details and execution details, including request headers/body and response headers/body.
- Expand execution history rows and filter runs by result status and date range.
- Persist tasks to a local JSON file.
- Track recent execution history.
- Clean REST API suitable for future database-backed storage.

## Workspace Flow

- Visitors are not assigned a guest identity on page load.
- The first anonymous task creation generates and stores a stable browser fingerprint in local storage.
- The same browser reuses that guest identity for later task management.
- Signed-in members do not see login/register controls again; they can sign out from the top bar.
- Owners can share tasks with another member by email or with a guest by user ID.
- API data is split into separate JSON files, while execution records are stored by task and day under `data/executions/{taskId}/YYYY-MM-DD.jsonl`.
- Metadata files are written atomically to avoid transient blank reads during refreshes.
