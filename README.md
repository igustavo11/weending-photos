# Wedding Album

[Português (BR)](README.pt-BR.md)

Wedding album PWA: guests scan a QR code, take photos with their phones and
the photos go straight into a "vault". Until the release date — configured in
the couple's dashboard — nobody sees anything. After release, the whole album
becomes visible to everyone.

- **Go monolith** (stdlib `net/http`) serving both the **API** and the
  **React SPA** embedded in the binary (`//go:embed all:web/dist`).

## Product flow

```
Guest                              Couple
─────                              ──────
1. Scans QR at the party
2. Opens the site (PWA)
3. Takes photo (input capture)     1. /admin (single password)
4. Sends to the "vault"            2. Set names, event date
5. Before release:                 3. Set the release date
   only sees "still a secret"      4. After release: download all (.zip),
6. After release:                     moderate (delete) photos
   sees the full album
```

## Design

Editorial wedding-invite look: cream/olive palette, **Cormorant Garamond**
(display, incl. italic) + **Jost** (body/UI), sharp 2px radii. Colors and
type are wired through the shadcn CSS tokens (`web/src/index.css`), so
`Button`/`Card`/`Input`/`Dialog`/`Badge` all pick it up automatically. The
guest side is a small screen flow (home → preview → sending → sent → vault),
not a single scrolling page — see `web/src/hooks/use-guest-flow.ts` and
`web/src/components/guest/`.

## Architecture

```
                     ┌─────────────────────────────────────────┐
                     │              (container)                │
   ┌──────────┐      │  ┌───────────────────────────────────┐  │      ┌──────────────┐
   │ Browser  │──────┼─▶│  Go monolith (wedding-album)      │  │      │ Postgres      │
   │ (PWA)    │◀─────┼──│  :8080                            │──┼─────▶│ settings      │
   └──────────┘      │  │  • /api/*   → JSON (mux Go 1.22+) │  │      │ photos        │
                     │  │  • /admin   → SPA (web/dist)      │  │      └──────────────┘
                     │  │  • static   → SPA (web/dist)      │  │
                     │  └───────────────┬───────────────────┘  │      ┌──────────────┐
                     └──────────────────┼──────────────────────┘      │              │
                                        │ photo upload/download       │              │
                                        └────────────────────────────▶│ bucket      │
                                                                     └──────────────┘
```

## Code map

```
wedding-album/
├── main.go                 # entrypoint: loads config, connects Postgres/R2, starts HTTP
├── internal/
│   ├── config/config.go    # environment variables + validation (see .env.example)
│   ├── db/db.go            # Postgres connection (pgx) + automatic schema
│   ├── storage/            # Store interface: s3.go (Cloudflare R2), local.go (disk, dev)
│   └── server/             # HTTP
│       ├── server.go       # routes (Go 1.22 mux "METHOD /path") + middlewares
│       ├── respond.go      # HTTP response helpers (JSON, errors)
│       ├── auth.go         # admin session (signed cookie, single password)
│       ├── photos.go       # photo upload/list/download (guest domain)
│       ├── admin.go        # couple's dashboard: settings, moderation, .zip
│       ├── qr.go           # QR code generation (PNG)
│       └── static.go       # embedded SPA (web/dist) + route fallback
└── web/                    # React 19 SPA + TS + Vite + Tailwind v4 + shadcn
    ├── public/assets/      # couple's monogram + lockup logo (PNG)
    └── src/
        ├── pages/          # guest.tsx (screen flow) and admin.tsx
        ├── hooks/          # data hooks + client state (guest flow, countdown)
        ├── components/     # UI components (shadcn ui/ + guest/ + admin/)
        └── lib/            # utilities (api client, etc.)
```

## API

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/config` | — | Public config (names, date, whether the album is released) |
| POST | `/api/photos` | — | Photo upload (multipart, guest) |
| GET | `/api/photos` | — | Photo list (only after release; metadata) |
| GET | `/api/photos/{id}/file` | — | Photo bytes (only after release) |
| GET | `/api/qr.png` | — | QR code pointing to `PUBLIC_BASE_URL` |
| POST | `/api/admin/login` | — | Login with single password → session cookie |
| POST | `/api/admin/logout` | admin | Ends the session |
| GET | `/api/admin/session` | — | Checks whether the admin session is active |
| GET | `/api/admin/photos` | admin | Lists all photos (even before release) |
| DELETE | `/api/admin/photos/{id}` | admin | Removes photo (Postgres + R2) |
| PUT | `/api/admin/settings` | admin | Updates names, event date and release date |
| GET | `/api/admin/zip` | admin | Download all photos as a `.zip` |
| GET | `/*` | — | SPA (any non-API route) |

## Local development

### Full stack (app + Postgres, photos on a local volume)

```bash
docker compose up --build
```

- App: http://localhost:8081 (dashboard at `/admin`, password `casamento`)
- No bucket needed locally: photos are written to a Docker volume
  (`STORAGE_DRIVER=local`). Setting any `R2_*` variable switches to Cloudflare R2.
- Objects get readable keys: `2026-11-14/maria-silva/153045-a1b2c3.jpg`.

### Production (Railway + R2)

Deploy the `Dockerfile` as-is (frontend is embedded in the Go binary, so one
service serves site and API). Variables: `DATABASE_URL` (`${{Postgres.DATABASE_URL}}`
from a Railway Postgres service), `ADMIN_PASSWORD`, `SESSION_SECRET`,
`PUBLIC_BASE_URL`, `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`,
`R2_BUCKET`. Point your domain at the service via a CNAME (Railway → Settings →
Networking → Custom Domain).

### Frontend with hot-reload

```bash
# 1. Backend running (docker compose up, or go run . with .env configured)
# 2. Vite dev server (/api proxy → localhost:8080 already set in vite.config.ts)
cd web && npm install && npm run dev
```



## Data model

Created automatically on boot (`internal/db/db.go`).

```sql
-- Couple settings (single row, id = 1)
CREATE TABLE settings (
  id           INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  couple_names TEXT NOT NULL DEFAULT '',   -- e.g. "Ana & Bruno"
  event_date   TEXT NOT NULL DEFAULT '',   -- wedding date (display only)
  release_at   TIMESTAMPTZ,                -- album release date (NULL = still secret)
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Photos uploaded by guests
CREATE TABLE photos (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  r2_key       TEXT NOT NULL UNIQUE,       -- object key in the R2 bucket
  guest_name   TEXT NOT NULL DEFAULT '',   -- who sent it (optional)
  content_type TEXT NOT NULL DEFAULT 'image/jpeg',
  size_bytes   BIGINT NOT NULL DEFAULT 0,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_photos_created_at ON photos (created_at);
```
