package store

import (
	"encoding/json"
	"errors"
	"os"
	"path/filepath"
	"strings"

	"terratick/apps/api/internal/model"
)

func (s *FileStore) load() error {
	if err := readJSONFile(s.path("users.json"), &[]userRecord{}, func(users []userRecord) {
		for _, user := range users {
			modelUser := user.toModel()
			s.users[modelUser.ID] = modelUser
		}
	}); err != nil {
		return err
	}
	if err := readJSONFile(s.path("sessions.json"), &[]model.Session{}, func(sessions []model.Session) {
		for _, session := range sessions {
			s.sessions[session.Token] = session
		}
	}); err != nil {
		return err
	}
	if err := readJSONFile(s.path("tasks.json"), &[]model.Task{}, func(tasks []model.Task) {
		for _, task := range tasks {
			s.tasks[task.ID] = task
		}
	}); err != nil {
		return err
	}
	return readJSONFile(s.path("shares.json"), &[]model.Share{}, func(shares []model.Share) {
		for _, share := range shares {
			s.shares[share.ID] = share
		}
	})
}

func (s *FileStore) migrateLegacySnapshot() error {
	legacyPath := s.path("tasks.json")
	content, err := os.ReadFile(legacyPath)
	if errors.Is(err, os.ErrNotExist) || len(strings.TrimSpace(string(content))) == 0 {
		return nil
	}
	if err != nil {
		return err
	}

	var snapshot legacySnapshot
	if err := json.Unmarshal(content, &snapshot); err != nil {
		return nil
	}
	if snapshot.Tasks == nil && snapshot.Users == nil && snapshot.Sessions == nil && snapshot.Shares == nil && snapshot.Executions == nil {
		return nil
	}

	if err := writeJSONFile(s.path("users.json"), userRecords(snapshot.Users)); err != nil {
		return err
	}
	if err := writeJSONFile(s.path("sessions.json"), snapshot.Sessions); err != nil {
		return err
	}
	if err := writeJSONFile(s.path("tasks.json"), snapshot.Tasks); err != nil {
		return err
	}
	if err := writeJSONFile(s.path("shares.json"), snapshot.Shares); err != nil {
		return err
	}
	for _, execution := range snapshot.Executions {
		if execution.FinishedAt.IsZero() {
			execution.FinishedAt = execution.StartedAt
		}
		if err := s.AddExecution(execution); err != nil {
			return err
		}
	}
	return nil
}

func (s *FileStore) path(name string) string {
	return filepath.Join(s.dir, name)
}

func readJSONFile[T any](path string, target *T, apply func(T)) error {
	content, err := os.ReadFile(path)
	if errors.Is(err, os.ErrNotExist) {
		return nil
	}
	if err != nil {
		return err
	}
	if len(strings.TrimSpace(string(content))) == 0 {
		return errors.New("empty json file: " + path)
	}
	if err := json.Unmarshal(content, target); err != nil {
		return err
	}
	apply(*target)
	return nil
}

func writeJSONFile(path string, value any) error {
	if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
		return err
	}
	content, err := json.MarshalIndent(value, "", "  ")
	if err != nil {
		return err
	}
	tmp, err := os.CreateTemp(filepath.Dir(path), "."+filepath.Base(path)+".tmp-*")
	if err != nil {
		return err
	}
	tmpPath := tmp.Name()
	defer func() {
		_ = os.Remove(tmpPath)
	}()
	if _, err := tmp.Write(content); err != nil {
		_ = tmp.Close()
		return err
	}
	if err := tmp.Sync(); err != nil {
		_ = tmp.Close()
		return err
	}
	if err := tmp.Close(); err != nil {
		return err
	}
	return os.Rename(tmpPath, path)
}

func mapValues[T any](items map[string]T) []T {
	values := make([]T, 0, len(items))
	for _, value := range items {
		values = append(values, value)
	}
	return values
}
