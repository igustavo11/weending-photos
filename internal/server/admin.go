package server

import (
	"archive/zip"
	"fmt"
	"io"
	"log"
	"net/http"
	"strings"
	"time"

	"wedding-album/internal/db"
)

func (s *Server) handleAdminPhotos(w http.ResponseWriter, r *http.Request) {
	photos, err := s.db.ListPhotos(r.Context())
	if err != nil {
		writeErr(w, http.StatusInternalServerError, "erro interno")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"photos": photosToJSON(photos)})
}

func (s *Server) handleAdminDeletePhoto(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	photo, err := s.db.GetPhoto(r.Context(), id)
	if err == db.ErrNotFound {
		writeErr(w, http.StatusNotFound, "foto não encontrada")
		return
	}
	if err != nil {
		writeErr(w, http.StatusInternalServerError, "erro interno")
		return
	}
	if err := s.storage.Delete(r.Context(), photo.R2Key); err != nil {
		log.Printf("delete %s do storage: %v", photo.R2Key, err)
	}
	if err := s.db.DeletePhoto(r.Context(), id); err != nil {
		writeErr(w, http.StatusInternalServerError, "erro interno")
		return
	}
	writeJSON(w, http.StatusOK, map[string]bool{"ok": true})
}

func (s *Server) handleAdminSettings(w http.ResponseWriter, r *http.Request) {
	var body struct {
		CoupleNames *string `json:"coupleNames"`
		EventDate   *string `json:"eventDate"`
		ReleaseAt   *string `json:"releaseAt"`
	}
	if err := readJSON(r, &body); err != nil {
		writeErr(w, http.StatusBadRequest, "requisição inválida")
		return
	}
	settings, err := s.db.GetSettings(r.Context())
	if err != nil {
		writeErr(w, http.StatusInternalServerError, "erro interno")
		return
	}
	if body.CoupleNames != nil {
		settings.CoupleNames = strings.TrimSpace(*body.CoupleNames)
	}
	if body.EventDate != nil {
		settings.EventDate = strings.TrimSpace(*body.EventDate)
	}
	if body.ReleaseAt != nil {
		if *body.ReleaseAt == "" {
			settings.ReleaseAt = nil
		} else {
			t, err := time.Parse(time.RFC3339, *body.ReleaseAt)
			if err != nil {
				writeErr(w, http.StatusBadRequest, "releaseAt inválido (use RFC3339)")
				return
			}
			settings.ReleaseAt = &t
		}
	}
	if err := s.db.UpdateSettings(r.Context(), settings); err != nil {
		writeErr(w, http.StatusInternalServerError, "erro interno")
		return
	}
	writeJSON(w, http.StatusOK, settings)
}

func (s *Server) handleAdminZip(w http.ResponseWriter, r *http.Request) {
	photos, err := s.db.ListPhotos(r.Context())
	if err != nil {
		writeErr(w, http.StatusInternalServerError, "erro interno")
		return
	}
	filename := "album-casamento-" + time.Now().Format("2006-01-02") + ".zip"
	w.Header().Set("Content-Type", "application/zip")
	w.Header().Set("Content-Disposition", `attachment; filename="`+filename+`"`)
	w.Header().Set("Cache-Control", "no-store")
	w.WriteHeader(http.StatusOK)

	zw := zip.NewWriter(w)
	defer zw.Close()
	for i, photo := range photos {
		obj, err := s.storage.Get(r.Context(), photo.R2Key)
		if err != nil {
			log.Printf("zip: obter %s: %v", photo.R2Key, err)
			continue
		}
		name := fmt.Sprintf("%03d-%s%s", i+1, sanitizeFilename(photo.GuestName), fileExt(photo.R2Key))
		// Photos are already compressed; storing avoids wasting CPU on a small machine.
		entry, err := zw.CreateHeader(&zip.FileHeader{Name: name, Method: zip.Store})
		if err != nil {
			obj.Body.Close()
			log.Printf("zip: criar entrada %s: %v", name, err)
			continue
		}
		if _, err := io.Copy(entry, obj.Body); err != nil {
			log.Printf("zip: copiar %s: %v", name, err)
		}
		obj.Body.Close()
	}
}

func sanitizeFilename(name string) string {
	replacer := strings.NewReplacer(
		"/", "-", "\\", "-", ":", "-", "*", "-", "?", "-",
		"\"", "-", "<", "-", ">", "-", "|", "-", "\n", "-", "\r", "-",
	)
	var b strings.Builder
	for _, r := range name {
		if r < 32 || r == 127 {
			continue
		}
		b.WriteRune(r)
	}
	cleaned := strings.TrimSpace(replacer.Replace(b.String()))
	if cleaned == "" {
		return "convidado"
	}
	if runes := []rune(cleaned); len(runes) > 40 {
		cleaned = string(runes[:40])
	}
	return cleaned
}
