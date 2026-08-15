package db

import (
	"context"
	"database/sql"
	"errors"
	"time"

	_ "github.com/jackc/pgx/v5/stdlib"
)

var ErrNotFound = errors.New("not found")

type DB struct {
	*sql.DB
}

type Settings struct {
	CoupleNames string     `json:"coupleNames"`
	EventDate   string     `json:"eventDate"`
	ReleaseAt   *time.Time `json:"releaseAt"`
}

type Photo struct {
	ID          string    `json:"id"`
	GuestName   string    `json:"guestName"`
	SizeBytes   int64     `json:"sizeBytes"`
	ContentType string    `json:"contentType"`
	CreatedAt   time.Time `json:"createdAt"`
	R2Key       string    `json:"-"`
}

const schema = `
CREATE TABLE IF NOT EXISTS settings (
	id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
	couple_names TEXT NOT NULL DEFAULT '',
	event_date TEXT NOT NULL DEFAULT '',
	release_at TIMESTAMPTZ,
	updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS photos (
	id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
	r2_key TEXT NOT NULL UNIQUE,
	guest_name TEXT NOT NULL DEFAULT '',
	content_type TEXT NOT NULL DEFAULT 'image/jpeg',
	size_bytes BIGINT NOT NULL DEFAULT 0,
	created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_photos_created_at ON photos (created_at);
`

func Connect(ctx context.Context, url string) (*DB, error) {
	conn, err := sql.Open("pgx", url)
	if err != nil {
		return nil, err
	}
	conn.SetMaxOpenConns(10)
	conn.SetMaxIdleConns(5)
	conn.SetConnMaxLifetime(time.Hour)
	if _, err := conn.ExecContext(ctx, schema); err != nil {
		conn.Close()
		return nil, err
	}
	if _, err := conn.ExecContext(ctx, `INSERT INTO settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING`); err != nil {
		conn.Close()
		return nil, err
	}
	return &DB{conn}, nil
}

func (d *DB) GetSettings(ctx context.Context) (Settings, error) {
	var s Settings
	err := d.QueryRowContext(ctx,
		`SELECT couple_names, event_date, release_at FROM settings WHERE id = 1`,
	).Scan(&s.CoupleNames, &s.EventDate, &s.ReleaseAt)
	if errors.Is(err, sql.ErrNoRows) {
		return Settings{}, nil
	}
	return s, err
}

func (d *DB) UpdateSettings(ctx context.Context, s Settings) error {
	_, err := d.ExecContext(ctx,
		`UPDATE settings SET couple_names = $1, event_date = $2, release_at = $3, updated_at = now() WHERE id = 1`,
		s.CoupleNames, s.EventDate, s.ReleaseAt,
	)
	return err
}

func (d *DB) InsertPhoto(ctx context.Context, r2Key, guestName, contentType string, size int64) (string, error) {
	var id string
	err := d.QueryRowContext(ctx,
		`INSERT INTO photos (r2_key, guest_name, content_type, size_bytes) VALUES ($1, $2, $3, $4) RETURNING id`,
		r2Key, guestName, contentType, size,
	).Scan(&id)
	return id, err
}

const photoCols = `id, guest_name, content_type, size_bytes, created_at, r2_key`

func scanPhoto(row interface{ Scan(...any) error }) (Photo, error) {
	var p Photo
	err := row.Scan(&p.ID, &p.GuestName, &p.ContentType, &p.SizeBytes, &p.CreatedAt, &p.R2Key)
	return p, err
}

func (d *DB) ListPhotos(ctx context.Context) ([]Photo, error) {
	rows, err := d.QueryContext(ctx, `SELECT `+photoCols+` FROM photos ORDER BY created_at ASC`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []Photo
	for rows.Next() {
		p, err := scanPhoto(rows)
		if err != nil {
			return nil, err
		}
		out = append(out, p)
	}
	return out, rows.Err()
}

func (d *DB) GetPhoto(ctx context.Context, id string) (Photo, error) {
	p, err := scanPhoto(d.QueryRowContext(ctx, `SELECT `+photoCols+` FROM photos WHERE id = $1`, id))
	if errors.Is(err, sql.ErrNoRows) {
		return p, ErrNotFound
	}
	return p, err
}

func (d *DB) DeletePhoto(ctx context.Context, id string) error {
	_, err := d.ExecContext(ctx, `DELETE FROM photos WHERE id = $1`, id)
	return err
}
