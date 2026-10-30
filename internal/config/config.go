package config

import (
	"fmt"
	"os"
	"strings"
)

type Config struct {
	Port               string
	DatabaseURL        string
	StorageDriver      string
	LocalStorageDir    string
	R2EndpointOverride string
	R2AccountID        string
	R2AccessKeyID      string
	R2SecretAccessKey  string
	R2Bucket           string
	AdminPassword      string
	SessionSecret      string
	PublicBaseURL      string
	MaxPhotosPerUpload int
	MaxPhotoBytes      int64
}

func Load() (*Config, error) {
	cfg := &Config{
		Port:               env("PORT", "8080"),
		DatabaseURL:        os.Getenv("DATABASE_URL"),
		LocalStorageDir:    env("LOCAL_STORAGE_DIR", "./data/photos"),
		R2EndpointOverride: env("R2_ENDPOINT", ""),
		R2AccountID:        os.Getenv("R2_ACCOUNT_ID"),
		R2AccessKeyID:      os.Getenv("R2_ACCESS_KEY_ID"),
		R2SecretAccessKey:  os.Getenv("R2_SECRET_ACCESS_KEY"),
		R2Bucket:           os.Getenv("R2_BUCKET"),
		AdminPassword:      os.Getenv("ADMIN_PASSWORD"),
		SessionSecret:      os.Getenv("SESSION_SECRET"),
		PublicBaseURL:      strings.TrimRight(os.Getenv("PUBLIC_BASE_URL"), "/"),
		MaxPhotosPerUpload: 20,
		MaxPhotoBytes:      20 << 20,
	}

	cfg.StorageDriver = os.Getenv("STORAGE_DRIVER")
	if cfg.StorageDriver == "" {
		// Any R2 setting means production; otherwise fall back to local disk.
		if cfg.R2Bucket != "" || cfg.R2AccountID != "" || cfg.R2EndpointOverride != "" {
			cfg.StorageDriver = "s3"
		} else {
			cfg.StorageDriver = "local"
		}
	}

	var missing []string
	if cfg.DatabaseURL == "" {
		missing = append(missing, "DATABASE_URL")
	}
	switch cfg.StorageDriver {
	case "local":
	case "s3":
		if cfg.R2EndpointOverride == "" && cfg.R2AccountID == "" {
			missing = append(missing, "R2_ACCOUNT_ID")
		}
		if cfg.R2AccessKeyID == "" {
			missing = append(missing, "R2_ACCESS_KEY_ID")
		}
		if cfg.R2SecretAccessKey == "" {
			missing = append(missing, "R2_SECRET_ACCESS_KEY")
		}
		if cfg.R2Bucket == "" {
			missing = append(missing, "R2_BUCKET")
		}
	default:
		return nil, fmt.Errorf("invalid STORAGE_DRIVER %q (use local or s3)", cfg.StorageDriver)
	}
	if cfg.AdminPassword == "" {
		missing = append(missing, "ADMIN_PASSWORD")
	}
	if cfg.SessionSecret == "" {
		missing = append(missing, "SESSION_SECRET")
	}
	if len(missing) > 0 {
		return nil, fmt.Errorf("missing required environment variables: %s", strings.Join(missing, ", "))
	}
	return cfg, nil
}

func (c *Config) R2Endpoint() string {
	if c.R2EndpointOverride != "" {
		return c.R2EndpointOverride
	}
	return fmt.Sprintf("https://%s.r2.cloudflarestorage.com", c.R2AccountID)
}

func (c *Config) SecureCookies() bool {
	return c.PublicBaseURL == "" || strings.HasPrefix(c.PublicBaseURL, "https")
}

func env(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}
