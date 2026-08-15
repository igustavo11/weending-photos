# Wedding Album — Agent Guide

Wedding album PWA: guests scan a QR code, take photos, and send them to a
"vault" that is only unlocked on the date set by the couple.

## Stack

- **Backend**: Go 1.26 monolith (stdlib `net/http`, Go 1.22+ mux), pgx (Postgres),
  aws-sdk-go-v2 (S3 → Cloudflare R2 / MinIO), SPA embedded via `//go:embed all:web/dist`.
- **Frontend**: React 19 + TypeScript + Vite 6 + Tailwind v4 + shadcn/radix +
  TanStack Query. Linter/formatter: **Biome**.
- **Infra**: Docker Compose (app + Postgres + MinIO with bucket created by `minio-init`).

## Code Map

```
main.go                    # entrypoint: config → Postgres → S3 → HTTP
internal/
  config/config.go         # env vars + validation (see .env.example)
  db/db.go                 # Postgres connection + automatic schema on boot
  storage/storage.go       # S3 client (R2/MinIO)
  server/                  # HTTP: server.go (routes), auth.go, photos.go,
                           # admin.go, qr.go, static.go, respond.go, ratelimit.go
web/src/
  pages/                   # screens: guest.tsx, admin.tsx
  hooks/                   # fetches /api routes (use-config, use-album, use-admin)
  components/              # ui/ (shadcn) + guest/ + admin/ + photo-grid.tsx
  lib/                     # api client, query-client, format, utils
```

## Domain Rules

- Photos only become visible after `settings.release_at` (NULL = still secret).
  The only exception is the authenticated admin (signed cookie, single password).
- Admin can moderate (delete photos) and download everything as a `.zip`.
- The Postgres schema is created automatically in `internal/db/db.go` — no
  migrations; schema changes go there.

## Commands

```bash
# Full stack (app + Postgres + MinIO)
docker compose up --build          # app: :8080, admin password "casamento"

# Backend
go build ./... && go vet ./...
go test ./...

# Frontend (inside web/)
npm run dev                        # Vite with /api proxy → :8080
npm run build                      # tsc -b && vite build
npm run lint                       # biome check .
npm run format                     # biome check --write .
```

## Conventions

- API routes use the Go 1.22 mux `METHOD /path` pattern, registered in
  `internal/server/server.go`.
- Handlers respond with JSON via the helpers in `internal/server/respond.go`.
- The frontend talks to the backend **only** through `web/src/lib/api.ts`.
- New UI components: use shadcn (`web/src/components/ui/`) or follow the
  existing pattern; styling with Tailwind v4.
- Everything in English: commits, file names, code comments, and docs.
- No automated tests yet — validate with `go build`, `go vet`,
  `npm run build`, and `npm run lint` before finishing.
