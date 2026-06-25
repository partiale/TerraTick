package store

import "terratick/apps/api/internal/model"

func (s *FileStore) ListTasks() []model.Task {
	s.mu.RLock()
	defer s.mu.RUnlock()
	return mapValues(s.tasks)
}

func (s *FileStore) GetTask(id string) (model.Task, bool) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	task, ok := s.tasks[id]
	return task, ok
}

func (s *FileStore) SaveTask(task model.Task) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.tasks[task.ID] = task
	return writeJSONFile(s.path("tasks.json"), mapValues(s.tasks))
}

func (s *FileStore) DeleteTask(id string) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	if _, ok := s.tasks[id]; !ok {
		return ErrNotFound
	}
	delete(s.tasks, id)
	for shareID, share := range s.shares {
		if share.TaskID == id {
			delete(s.shares, shareID)
		}
	}
	if err := writeJSONFile(s.path("tasks.json"), mapValues(s.tasks)); err != nil {
		return err
	}
	return writeJSONFile(s.path("shares.json"), mapValues(s.shares))
}
