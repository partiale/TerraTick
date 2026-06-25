package scheduler

import (
	"context"
	"errors"
	"net/url"
	"sort"
	"strings"
	"time"

	"terratick/apps/api/internal/model"
	"terratick/apps/api/internal/store"
)

func (s *Service) ListTasks(actor model.User) []model.Task {
	tasks := make([]model.Task, 0)
	for _, task := range s.store.ListTasks() {
		permission := s.permissionFor(task, actor)
		if permission == "" {
			continue
		}
		task.AccessLevel = permission
		tasks = append(tasks, task)
	}
	sort.Slice(tasks, func(i, j int) bool {
		return tasks[i].CreatedAt.After(tasks[j].CreatedAt)
	})
	return tasks
}

func (s *Service) CreateTask(actor model.User, input model.TaskInput) (model.Task, error) {
	if err := validateInput(input); err != nil {
		return model.Task{}, err
	}

	now := time.Now().UTC()
	task := model.Task{
		ID:              newID(),
		OwnerID:         actor.ID,
		AccessLevel:     model.PermissionOwner,
		Name:            strings.TrimSpace(input.Name),
		Description:     strings.TrimSpace(input.Description),
		Status:          model.TaskActive,
		ScheduleType:    input.ScheduleType,
		IntervalSeconds: input.IntervalSeconds,
		DailyTime:       input.DailyTime,
		Method:          input.Method,
		URL:             input.URL,
		Headers:         input.Headers,
		Body:            input.Body,
		TimeoutSeconds:  normalizeTimeout(input.TimeoutSeconds),
		CreatedAt:       now,
		UpdatedAt:       now,
	}
	task.NextRunAt = nextRun(task, now)
	return task, s.store.SaveTask(task)
}

func (s *Service) UpdateTask(actor model.User, id string, input model.TaskInput) (model.Task, error) {
	if err := validateInput(input); err != nil {
		return model.Task{}, err
	}

	task, ok := s.store.GetTask(id)
	if !ok {
		return model.Task{}, store.ErrNotFound
	}
	if !canEdit(s.permissionFor(task, actor)) {
		return model.Task{}, ErrForbidden
	}

	task.Name = strings.TrimSpace(input.Name)
	task.Description = strings.TrimSpace(input.Description)
	task.ScheduleType = input.ScheduleType
	task.IntervalSeconds = input.IntervalSeconds
	task.DailyTime = input.DailyTime
	task.Method = input.Method
	task.URL = input.URL
	task.Headers = input.Headers
	task.Body = input.Body
	task.TimeoutSeconds = normalizeTimeout(input.TimeoutSeconds)
	task.UpdatedAt = time.Now().UTC()
	task.NextRunAt = nextRun(task, task.UpdatedAt)
	task.AccessLevel = s.permissionFor(task, actor)
	return task, s.store.SaveTask(task)
}

func (s *Service) SetStatus(actor model.User, id string, status model.TaskStatus) (model.Task, error) {
	task, ok := s.store.GetTask(id)
	if !ok {
		return model.Task{}, store.ErrNotFound
	}
	if !canEdit(s.permissionFor(task, actor)) {
		return model.Task{}, ErrForbidden
	}
	if status != model.TaskActive && status != model.TaskPaused {
		return model.Task{}, errors.New("status must be active or paused")
	}

	now := time.Now().UTC()
	task.Status = status
	task.UpdatedAt = now
	if status == model.TaskActive {
		task.NextRunAt = nextRun(task, now)
	} else {
		task.NextRunAt = nil
	}
	task.AccessLevel = s.permissionFor(task, actor)
	return task, s.store.SaveTask(task)
}

func (s *Service) DeleteTask(actor model.User, id string) error {
	task, ok := s.store.GetTask(id)
	if !ok {
		return store.ErrNotFound
	}
	if s.permissionFor(task, actor) != model.PermissionOwner {
		return ErrForbidden
	}
	return s.store.DeleteTask(id)
}

func (s *Service) RunNow(ctx context.Context, actor model.User, id string) (model.Execution, error) {
	task, ok := s.store.GetTask(id)
	if !ok {
		return model.Execution{}, store.ErrNotFound
	}
	if !canEdit(s.permissionFor(task, actor)) {
		return model.Execution{}, ErrForbidden
	}
	return s.execute(ctx, task)
}

func validateInput(input model.TaskInput) error {
	if strings.TrimSpace(input.Name) == "" {
		return errors.New("name is required")
	}
	if _, err := url.ParseRequestURI(input.URL); err != nil {
		return errors.New("url must be valid")
	}
	if input.Method == "" {
		input.Method = model.MethodGET
	}
	if input.Method != model.MethodGET && input.Method != model.MethodPOST && input.Method != model.MethodPUT {
		return errors.New("method must be GET, POST, or PUT")
	}
	switch input.ScheduleType {
	case model.ScheduleInterval:
		if input.IntervalSeconds < 10 {
			return errors.New("intervalSeconds must be at least 10")
		}
	case model.ScheduleDaily:
		if _, err := time.Parse("15:04", input.DailyTime); err != nil {
			return errors.New("dailyTime must use HH:mm format")
		}
	default:
		return errors.New("scheduleType must be interval or daily")
	}
	return nil
}

func (s *Service) permissionFor(task model.Task, actor model.User) model.Permission {
	if task.OwnerID == actor.ID {
		return model.PermissionOwner
	}
	for _, share := range s.store.ListShares(task.ID) {
		if share.UserID == actor.ID {
			return share.Permission
		}
	}
	return ""
}

func canEdit(permission model.Permission) bool {
	return permission == model.PermissionOwner || permission == model.PermissionEditor
}
