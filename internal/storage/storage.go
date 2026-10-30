package storage

import (
	"context"
	"io"
)

// Object is an open stored file. Size is -1 when unknown.
type Object struct {
	Body io.ReadCloser
	Size int64
}

// Store holds the photo files. Implementations: S3 (Cloudflare R2) and Local (disk).
type Store interface {
	Put(ctx context.Context, key string, r io.Reader, contentType string) error
	Get(ctx context.Context, key string) (*Object, error)
	Delete(ctx context.Context, key string) error
}
