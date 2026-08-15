package server

import (
	"io/fs"
	"net/http"

	"wedding-album/internal/config"
	"wedding-album/internal/db"
	"wedding-album/internal/storage"
)

const sessionCookie = "wa_session"

type Server struct {
	cfg           *config.Config
	db            *db.DB
	storage       *storage.Storage
	dist          fs.FS
	mux           *http.ServeMux
	uploadLimiter *rateLimiter
	loginLimiter  *rateLimiter
}

func New(cfg *config.Config, database *db.DB, st *storage.Storage, dist fs.FS) *Server {
	s := &Server{
		cfg:           cfg,
		db:            database,
		storage:       st,
		dist:          dist,
		mux:           http.NewServeMux(),
		uploadLimiter: newRateLimiter(6, 3),
		loginLimiter:  newRateLimiter(5, 3),
	}
	s.routes()
	return s
}

func (s *Server) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	h := w.Header()
	h.Set("X-Content-Type-Options", "nosniff")
	h.Set("X-Frame-Options", "DENY")
	h.Set("Referrer-Policy", "strict-origin-when-cross-origin")
	h.Set("Content-Security-Policy", "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; media-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'")
	s.mux.ServeHTTP(w, r)
}

func (s *Server) routes() {
	m := s.mux

	m.HandleFunc("GET /api/config", s.handleConfig)
	m.HandleFunc("POST /api/photos", s.withRateLimit(s.uploadLimiter, s.handleUploadPhotos))
	m.HandleFunc("GET /api/photos", s.handleListPhotos)
	m.HandleFunc("GET /api/photos/{id}/file", s.handlePhotoFile)
	m.HandleFunc("GET /api/qr.png", s.handleQR)

	m.HandleFunc("POST /api/admin/login", s.withRateLimit(s.loginLimiter, s.handleLogin))
	m.HandleFunc("POST /api/admin/logout", s.handleLogout)
	m.HandleFunc("GET /api/admin/session", s.handleSessionCheck)

	m.HandleFunc("GET /api/admin/photos", s.requireAdmin(s.handleAdminPhotos))
	m.HandleFunc("DELETE /api/admin/photos/{id}", s.requireAdmin(s.handleAdminDeletePhoto))
	m.HandleFunc("PUT /api/admin/settings", s.requireAdmin(s.handleAdminSettings))
	m.HandleFunc("GET /api/admin/zip", s.requireAdmin(s.handleAdminZip))

	m.HandleFunc("/", s.handleStatic)
}
