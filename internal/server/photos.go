package server

import (
	"bytes"
	"errors"
	"io"
	"log"
	"mime/multipart"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/google/uuid"

	"wedding-album/internal/db"
)

type photoJSON struct {
	ID        string `json:"id"`
	URL       string `json:"url"`
	GuestName string `json:"guestName"`
	CreatedAt string `json:"createdAt"`
}

func photosToJSON(photos []db.Photo) []photoJSON {
	out := make([]photoJSON, 0, len(photos))
	for _, p := range photos {
		out = append(out, photoJSON{
			ID:        p.ID,
			URL:       "/api/photos/" + p.ID + "/file",
			GuestName: p.GuestName,
			CreatedAt: p.CreatedAt.Format(time.RFC3339),
		})
	}
	return out
}

func contentTypeFor(ext string) string {
	switch strings.ToLower(ext) {
	case ".png":
		return "image/png"
	case ".webp":
		return "image/webp"
	case ".heic":
		return "image/heic"
	default:
		return "image/jpeg"
	}
}

func (s *Server) handleConfig(w http.ResponseWriter, r *http.Request) {
	settings, err := s.db.GetSettings(r.Context())
	if err != nil {
		writeErr(w, http.StatusInternalServerError, "erro interno")
		return
	}
	var releaseAt any
	if settings.ReleaseAt != nil {
		releaseAt = settings.ReleaseAt.Format(time.RFC3339)
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"coupleNames": settings.CoupleNames,
		"eventDate":   settings.EventDate,
		"releaseAt":   releaseAt,
		"released":    s.isReleased(r.Context()),
		"maxPhotos":   s.cfg.MaxPhotosPerUpload,
	})
}

func detectImageType(header []byte) (string, string, bool) {
	if len(header) >= 3 && header[0] == 0xFF && header[1] == 0xD8 && header[2] == 0xFF {
		return ".jpg", "image/jpeg", true
	}
	if len(header) >= 8 && bytes.Equal(header[:8], []byte{0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A}) {
		return ".png", "image/png", true
	}
	if len(header) >= 12 && bytes.Equal(header[:4], []byte("RIFF")) && bytes.Equal(header[8:12], []byte("WEBP")) {
		return ".webp", "image/webp", true
	}
	if len(header) >= 12 && bytes.Equal(header[4:8], []byte("ftyp")) {
		switch string(header[8:12]) {
		case "heic", "heix", "heim", "heis", "mif1", "msf1":
			return ".heic", "image/heic", true
		}
	}
	return "", "", false
}

var errUnsupportedImage = errors.New("formato de imagem não suportado")

func (s *Server) handleUploadPhotos(w http.ResponseWriter, r *http.Request) {
	maxRequestBytes := int64(s.cfg.MaxPhotosPerUpload)*s.cfg.MaxPhotoBytes + (1 << 20)
	r.Body = http.MaxBytesReader(w, r.Body, maxRequestBytes)
	if err := r.ParseMultipartForm(s.cfg.MaxPhotoBytes); err != nil {
		writeErr(w, http.StatusBadRequest, "não foi possível ler o formulário")
		return
	}
	files := r.MultipartForm.File["files"]
	if len(files) == 0 {
		writeErr(w, http.StatusBadRequest, "envie pelo menos uma foto")
		return
	}
	if len(files) > s.cfg.MaxPhotosPerUpload {
		writeErr(w, http.StatusBadRequest, "máximo de fotos por envio excedido")
		return
	}
	guestName := strings.TrimSpace(r.FormValue("name"))
	if runes := []rune(guestName); len(runes) > 80 {
		guestName = string(runes[:80])
	}

	uploaded := 0
	for _, fh := range files {
		if fh.Size > s.cfg.MaxPhotoBytes {
			continue
		}
		key, contentType, err := s.putFile(r, fh)
		if err != nil {
			log.Printf("upload %s: %v", fh.Filename, err)
			continue
		}
		if _, err := s.db.InsertPhoto(r.Context(), key, guestName, contentType, fh.Size); err != nil {
			log.Printf("insert photo %s: %v", key, err)
			_ = s.storage.Delete(r.Context(), key)
			continue
		}
		uploaded++
	}
	if uploaded == 0 {
		writeErr(w, http.StatusBadRequest, "nenhuma foto válida foi enviada")
		return
	}
	writeJSON(w, http.StatusOK, map[string]int{"uploaded": uploaded})
}

func fileExt(name string) string {
	if i := strings.LastIndexByte(name, '.'); i >= 0 {
		return name[i:]
	}
	return ".jpg"
}

func (s *Server) putFile(r *http.Request, fh *multipart.FileHeader) (string, string, error) {
	f, err := fh.Open()
	if err != nil {
		return "", "", err
	}
	defer f.Close()
	header := make([]byte, 12)
	n, err := io.ReadFull(f, header)
	if err != nil && err != io.ErrUnexpectedEOF && err != io.EOF {
		return "", "", err
	}
	ext, contentType, ok := detectImageType(header[:n])
	if !ok {
		return "", "", errUnsupportedImage
	}
	if _, err := f.Seek(0, io.SeekStart); err != nil {
		return "", "", err
	}
	key := "photos/" + uuid.NewString() + ext
	if err := s.storage.Put(r.Context(), key, f, contentType); err != nil {
		return "", "", err
	}
	return key, contentType, nil
}

func (s *Server) handleListPhotos(w http.ResponseWriter, r *http.Request) {
	if !s.isReleased(r.Context()) {
		writeJSON(w, http.StatusOK, map[string]any{
			"released": false,
			"photos":   []photoJSON{},
		})
		return
	}
	photos, err := s.db.ListPhotos(r.Context())
	if err != nil {
		writeErr(w, http.StatusInternalServerError, "erro interno")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"released": true,
		"photos":   photosToJSON(photos),
	})
}

func (s *Server) handlePhotoFile(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	photo, err := s.db.GetPhoto(r.Context(), id)
	if errors.Is(err, db.ErrNotFound) {
		writeErr(w, http.StatusNotFound, "foto não encontrada")
		return
	}
	if err != nil {
		writeErr(w, http.StatusInternalServerError, "erro interno")
		return
	}
	if !s.isReleased(r.Context()) && !s.sessionOK(r) {
		writeErr(w, http.StatusForbidden, "álbum ainda não liberado")
		return
	}
	obj, err := s.storage.Get(r.Context(), photo.R2Key)
	if err != nil {
		log.Printf("get %s: %v", photo.R2Key, err)
		writeErr(w, http.StatusInternalServerError, "erro interno")
		return
	}
	defer obj.Body.Close()
	contentType := photo.ContentType
	if contentType == "" {
		contentType = contentTypeFor(fileExt(photo.R2Key))
	}
	w.Header().Set("Content-Type", contentType)
	if obj.ContentLength != nil {
		w.Header().Set("Content-Length", strconv.FormatInt(*obj.ContentLength, 10))
	}
	w.Header().Set("Cache-Control", "private, max-age=86400")
	w.WriteHeader(http.StatusOK)
	_, _ = io.Copy(w, obj.Body)
}
