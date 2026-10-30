# Wedding Album

[English](README.md)

PWA de álbum de casamento: os convidados escaneiam um QR code, tiram fotos pelo
celular e as fotos vão direto para um "cofre". Até a data de
liberação — configurada no painel dos noivos — ninguém vê nada. Depois da
liberação, o álbum inteiro fica visível para todos.

- **Monolito Go** (stdlib `net/http`) que serve a **API** e a **SPA React**
  embutida no binário (`//go:embed all:web/dist`).

## Fluxo do produto

```
Convidado                          Noivos
────────                           ──────
1. Escaneia QR na festa
2. Abre o site (PWA)
3. Tira foto (input capture)       1. /admin (senha única)
4. Envia pro "cofre"               2. Definem nomes, data do evento
5. Antes da liberação:             3. Definem a data de liberação
   só vê "ainda é segredo"         4. Após liberação: baixam tudo (.zip),
6. Após liberação:                    moderam (deletam) fotos
   vê o álbum completo
```

## Design

Visual de convite de casamento editorial: paleta creme/oliva, **Cormorant
Garamond** (display, com itálico) + **Jost** (corpo/UI), radius de 2px. Cores
e tipografia passam pelos tokens CSS do shadcn (`web/src/index.css`), então
`Button`/`Card`/`Input`/`Dialog`/`Badge` herdam tudo automaticamente. O lado
do convidado é um pequeno fluxo de telas (início → prévia → enviando →
enviado → cofre), não uma página única com scroll — ver
`web/src/hooks/use-guest-flow.ts` e `web/src/components/guest/`.

## Arquitetura

```
                    ┌─────────────────────────────────────────┐
                    │              (container)                │
  ┌──────────┐      │  ┌───────────────────────────────────┐  │      ┌──────────────┐
  │ Browser  │──────┼─▶│  Go monolito (wedding-album)      │  │      │ Postgres      │
  │ (PWA)    │◀─────┼──│  :8080                            │──┼─────▶│ settings      │
  └──────────┘      │  │  • /api/*   → JSON (mux Go 1.22+) │  │      │ photos        │
                    │  │  • /admin   → SPA (web/dist)      │  │      └──────────────┘
                    │  │  • static   → SPA (web/dist)      │  │
                    │  └───────────────┬───────────────────┘  │      ┌──────────────┐
                    └──────────────────┼──────────────────────┘      │              │
                                       │ upload/download de fotos    │              │
                                       └────────────────────────────▶│ bucket      │
                                                                    └──────────────┘
```

## Mapa do código

```
wedding-album/
├── main.go                 # entrypoint: carrega config, conecta Postgres/R2, sobe HTTP
├── internal/
│   ├── config/config.go    # variáveis de ambiente + validação (ver .env.example)
│   ├── db/db.go            # conexão Postgres (pgx) + schema automático
│   ├── storage/            # interface Store: s3.go (Cloudflare R2), local.go (disco, dev)
│   └── server/             # HTTP
│       ├── server.go       # rotas (mux Go 1.22 "METHOD /path") + middlewares
│       ├── respond.go      # helpers de resposta HTTP (JSON, erros)
│       ├── auth.go         # sessão do admin (cookie assinado, senha única)
│       ├── photos.go       # upload/listagem/download de fotos (domínio convidado)
│       ├── admin.go        # painel dos noivos: settings, moderação, .zip
│       ├── qr.go           # geração do QR code (PNG)
│       └── static.go       # SPA embutida (web/dist) + fallback de rotas
└── web/                    # SPA React 19 + TS + Vite + Tailwind v4 + shadcn
    ├── public/assets/      # monograma e logo (lockup) do casal, em PNG
    └── src/
        ├── pages/          # guest.tsx (fluxo de telas) e admin.tsx
        ├── hooks/          # hooks de dados + estado (fluxo do convidado, countdown)
        ├── components/     # componentes de UI (shadcn ui/ + guest/ + admin/)
        └── lib/            # utilidades (api client, etc.)
```

## API

| Método | Path | Auth | Descrição |
|---|---|---|---|
| GET | `/api/config` | — | Config pública (nomes, data, se o álbum já foi liberado) |
| POST | `/api/photos` | — | Upload de fotos (multipart, convidado) |
| GET | `/api/photos` | — | Lista de fotos (só após a liberação; metadados) |
| GET | `/api/photos/{id}/file` | — | Bytes da foto (só após a liberação) |
| GET | `/api/qr.png` | — | QR code apontando para `PUBLIC_BASE_URL` |
| POST | `/api/admin/login` | — | Login com senha única → cookie de sessão |
| POST | `/api/admin/logout` | admin | Encerra a sessão |
| GET | `/api/admin/session` | — | Verifica se a sessão de admin está ativa |
| GET | `/api/admin/photos` | admin | Lista todas as fotos (inclusive antes da liberação) |
| DELETE | `/api/admin/photos/{id}` | admin | Remove foto (Postgres + R2) |
| PUT | `/api/admin/settings` | admin | Atualiza nomes, data do evento e data de liberação |
| GET | `/api/admin/zip` | admin | Download de todas as fotos num `.zip` |
| GET | `/*` | — | SPA (qualquer rota não-API) |

## Dev local

### Stack completa (app + Postgres, fotos em volume local)

```bash
docker compose up --build
```

- App: http://localhost:8081 (painel em `/admin`, senha `casamento`)
- Sem bucket local: as fotos vão para um volume Docker (`STORAGE_DRIVER=local`).
  Definir qualquer variável `R2_*` troca para o Cloudflare R2.
- Os objetos têm chave legível: `2026-11-14/maria-silva/153045-a1b2c3.jpg`.

### Produção (Railway + R2)

Faça deploy do `Dockerfile` como está (o frontend vai embutido no binário Go, então
um único serviço entrega site e API). Variáveis: `DATABASE_URL`
(`${{Postgres.DATABASE_URL}}` de um Postgres do Railway), `ADMIN_PASSWORD`,
`SESSION_SECRET`, `PUBLIC_BASE_URL`, `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`,
`R2_SECRET_ACCESS_KEY`, `R2_BUCKET`. Aponte o domínio com um CNAME (Railway →
Settings → Networking → Custom Domain).

### Frontend com hot-reload

```bash
# 1. Back rodando (docker compose up ou go run . com .env configurado)
# 2. Dev server do Vite (proxy /api → localhost:8080 já configurado em vite.config.ts)
cd web && npm install && npm run dev
```



## Modelo de dados

Criado automaticamente no boot (`internal/db/db.go`).

```sql
-- Configurações do casal (linha única, id = 1)
CREATE TABLE settings (
  id           INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  couple_names TEXT NOT NULL DEFAULT '',   -- ex.: "Ana & Bruno"
  event_date   TEXT NOT NULL DEFAULT '',   -- data do casamento (exibição)
  release_at   TIMESTAMPTZ,                -- data de liberação do álbum (NULL = segredo)
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Fotos enviadas pelos convidados
CREATE TABLE photos (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  r2_key       TEXT NOT NULL UNIQUE,       -- chave do objeto no bucket R2
  guest_name   TEXT NOT NULL DEFAULT '',   -- quem enviou (opcional)
  content_type TEXT NOT NULL DEFAULT 'image/jpeg',
  size_bytes   BIGINT NOT NULL DEFAULT 0,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_photos_created_at ON photos (created_at);
```
