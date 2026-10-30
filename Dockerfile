# syntax=docker/dockerfile:1

# ---------- Stage 1: build do frontend (React + Vite) ----------
FROM node:22-alpine AS web

WORKDIR /src/web

COPY web/package.json web/package-lock.json ./
RUN npm ci

COPY web/ ./
RUN npm run build

# ---------- Stage 2: build do binário Go (com web/dist embutido via go:embed) ----------
FROM golang:1.26-alpine AS build

WORKDIR /src

COPY go.mod go.sum* ./
RUN go mod download || true

COPY main.go ./
COPY internal/ ./internal/
COPY --from=web /src/web/dist ./web/dist

RUN CGO_ENABLED=0 GOOS=linux go build -ldflags="-s -w" -o /app . \
    && mkdir /data && chown 65532:65532 /data

# ---------- Stage 3: imagem final mínima ----------
# distroless/static inclui CA certificates e tzdata
FROM gcr.io/distroless/static-debian12:nonroot

COPY --from=build /app /app
# Writable dir for the local storage driver (dev only; production uses R2).
COPY --from=build --chown=nonroot:nonroot /data /data

USER nonroot:nonroot
EXPOSE 8080
ENTRYPOINT ["/app"]
