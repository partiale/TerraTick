# TerraTick Web

Next.js dashboard for the TerraTick scheduler API.

## Run

```bash
pnpm install
pnpm run dev
```

Set `NEXT_PUBLIC_API_BASE_URL` to the Go API URL:

```bash
NEXT_PUBLIC_API_BASE_URL=http://localhost:8080
```

## Deploy on Vercel

1. Import this repository in Vercel.
2. Set the project root directory to `apps/web`.
3. Add `NEXT_PUBLIC_API_BASE_URL` with the public Go API URL.
4. Deploy with the default Next.js settings.

The web app is intentionally API-host agnostic so the Go service can run on Render, Fly.io, Railway, Kubernetes, or an internal platform.

## Docker

The root `docker-compose.yml` builds this app with `apps/web/Dockerfile`.

```bash
NEXT_PUBLIC_API_BASE_URL=http://localhost:8080 docker compose up --build web
```

Because `NEXT_PUBLIC_API_BASE_URL` is browser-facing, it is applied during `next build`; set it before building the Docker image for each deployment environment.

## Checks

```bash
pnpm run typecheck
pnpm run build
```
