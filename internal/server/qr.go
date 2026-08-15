package server

import (
	"net/http"

	qrcode "github.com/skip2/go-qrcode"
)

func (s *Server) handleQR(w http.ResponseWriter, r *http.Request) {
	base := s.cfg.PublicBaseURL
	if base == "" {
		scheme := "http"
		if r.TLS != nil {
			scheme = "https"
		}
		base = scheme + "://" + r.Host
	}
	png, err := qrcode.Encode(base, qrcode.Medium, 1024)
	if err != nil {
		writeErr(w, http.StatusInternalServerError, "erro ao gerar QR code")
		return
	}
	w.Header().Set("Content-Type", "image/png")
	w.Header().Set("Cache-Control", "no-store")
	w.WriteHeader(http.StatusOK)
	_, _ = w.Write(png)
}
