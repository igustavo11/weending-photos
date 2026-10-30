package main

import (
	"context"
	"embed"
	"fmt"
	"io/fs"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"wedding-album/internal/config"
	"wedding-album/internal/db"
	"wedding-album/internal/server"
	"wedding-album/internal/storage"
)

//go:embed all:web/dist
var distFS embed.FS

func main() {
	cfg, err := config.Load()
	if err != nil {
		log.Fatalf("config: %v", err)
	}

	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	database, err := db.Connect(ctx, cfg.DatabaseURL)
	if err != nil {
		log.Fatalf("database: %v", err)
	}
	defer database.Close()

	var st storage.Store
	switch cfg.StorageDriver {
	case "s3":
		st, err = storage.NewS3(cfg.R2Endpoint(), "auto", cfg.R2AccessKeyID, cfg.R2SecretAccessKey, cfg.R2Bucket)
	default:
		st, err = storage.NewLocal(cfg.LocalStorageDir)
	}
	if err != nil {
		log.Fatalf("storage: %v", err)
	}
	log.Printf("storage driver: %s", cfg.StorageDriver)

	dist, err := fs.Sub(distFS, "web/dist")
	if err != nil {
		log.Fatalf("frontend: %v", err)
	}

	srv := &http.Server{
		Addr:              fmt.Sprintf(":%s", cfg.Port),
		Handler:           server.New(cfg, database, st, dist),
		ReadHeaderTimeout: 10 * time.Second,
	}

	go func() {
		log.Printf("listening on :%s", cfg.Port)
		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			log.Fatalf("server: %v", err)
		}
	}()

	<-ctx.Done()
	shutdownCtx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
	defer cancel()
	_ = srv.Shutdown(shutdownCtx)
}
