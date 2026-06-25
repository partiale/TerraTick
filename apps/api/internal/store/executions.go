package store

import (
	"bufio"
	"encoding/json"
	"os"
	"path/filepath"
	"sort"
	"strings"

	"terratick/apps/api/internal/model"
)

func (s *FileStore) AddExecution(execution model.Execution) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	date := execution.FinishedAt.UTC().Format("2006-01-02")
	path := s.executionPath(execution.TaskID, date)
	if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
		return err
	}
	file, err := os.OpenFile(path, os.O_CREATE|os.O_APPEND|os.O_WRONLY, 0o644)
	if err != nil {
		return err
	}
	defer file.Close()
	content, err := json.Marshal(execution)
	if err != nil {
		return err
	}
	if _, err := file.Write(append(content, '\n')); err != nil {
		return err
	}
	return nil
}

func (s *FileStore) ListExecutions(taskID string, date string, limit int) []model.Execution {
	s.mu.RLock()
	defer s.mu.RUnlock()

	paths := s.executionFiles(taskID, date)
	executions := make([]model.Execution, 0)
	for _, path := range paths {
		executions = append(executions, readExecutions(path)...)
	}
	sort.Slice(executions, func(i, j int) bool {
		return executions[i].FinishedAt.After(executions[j].FinishedAt)
	})
	if limit > 0 && len(executions) > limit {
		return executions[:limit]
	}
	return executions
}

func (s *FileStore) GetExecution(taskID string, date string, id string) (model.Execution, bool) {
	for _, execution := range s.ListExecutions(taskID, date, 10000) {
		if execution.ID == id {
			return execution, true
		}
	}
	return model.Execution{}, false
}

func (s *FileStore) executionPath(taskID string, date string) string {
	return filepath.Join(s.dir, "executions", taskID, date+".jsonl")
}

func (s *FileStore) executionFiles(taskID string, date string) []string {
	root := filepath.Join(s.dir, "executions")
	paths := make([]string, 0)
	if taskID != "" && date != "" {
		return []string{s.executionPath(taskID, date)}
	}
	if taskID != "" {
		matches, _ := filepath.Glob(filepath.Join(root, taskID, "*.jsonl"))
		paths = append(paths, matches...)
	} else {
		_ = filepath.WalkDir(root, func(path string, d os.DirEntry, err error) error {
			if err == nil && !d.IsDir() && strings.HasSuffix(path, ".jsonl") {
				paths = append(paths, path)
			}
			return nil
		})
	}
	if date != "" {
		suffix := date + ".jsonl"
		filtered := paths[:0]
		for _, path := range paths {
			if strings.HasSuffix(path, suffix) {
				filtered = append(filtered, path)
			}
		}
		paths = filtered
	}
	sort.Sort(sort.Reverse(sort.StringSlice(paths)))
	return paths
}

func readExecutions(path string) []model.Execution {
	file, err := os.Open(path)
	if err != nil {
		return []model.Execution{}
	}
	defer file.Close()
	executions := make([]model.Execution, 0)
	scanner := bufio.NewScanner(file)
	scanner.Buffer(make([]byte, 1024), 1024*1024)
	for scanner.Scan() {
		var execution model.Execution
		if err := json.Unmarshal(scanner.Bytes(), &execution); err == nil {
			executions = append(executions, execution)
		}
	}
	return executions
}
