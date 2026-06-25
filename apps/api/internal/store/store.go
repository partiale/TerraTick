package store

import (
	"errors"
	"os"
	"sync"

	"terratick/apps/api/internal/model"
)

var ErrNotFound = errors.New("not found")

type FileStore struct {
	mu       sync.RWMutex
	dir      string
	tasks    map[string]model.Task
	users    map[string]model.User
	sessions map[string]model.Session
	shares   map[string]model.Share
}

type legacySnapshot struct {
	Tasks      []model.Task      `json:"tasks"`
	Users      []model.User      `json:"users"`
	Sessions   []model.Session   `json:"sessions"`
	Shares     []model.Share     `json:"shares"`
	Executions []model.Execution `json:"executions"`
}

func NewFileStore(dir string) (*FileStore, error) {
	s := &FileStore{
		dir:      dir,
		tasks:    map[string]model.Task{},
		users:    map[string]model.User{},
		sessions: map[string]model.Session{},
		shares:   map[string]model.Share{},
	}
	if err := os.MkdirAll(dir, 0o755); err != nil {
		return nil, err
	}
	if err := s.migrateLegacySnapshot(); err != nil {
		return nil, err
	}
	if err := s.load(); err != nil {
		return nil, err
	}
	return s, nil
}
