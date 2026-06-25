package scheduler

import (
	"bytes"
	"context"
	"errors"
	"fmt"
	"io"
	"net/http"
	"strings"
	"time"

	"terratick/apps/api/internal/model"
	"terratick/apps/api/internal/store"
)

func (s *Service) ListExecutions(actor model.User, taskID string, date string, limit int) ([]model.Execution, error) {
	page, err := s.ListExecutionsPage(actor, taskID, date, limit, 0)
	return page.Items, err
}

func (s *Service) ListExecutionsPage(actor model.User, taskID string, date string, limit int, offset int) (model.ExecutionPage, error) {
	allowed := map[string]bool{}
	for _, task := range s.ListTasks(actor) {
		allowed[task.ID] = true
	}
	if taskID != "" && !allowed[taskID] {
		return model.ExecutionPage{}, ErrForbidden
	}
	if limit <= 0 {
		limit = 50
	}
	if limit > 100 {
		limit = 100
	}
	if offset < 0 {
		offset = 0
	}

	executions := make([]model.Execution, 0)
	for _, execution := range s.store.ListExecutions(taskID, date, 0) {
		if allowed[execution.TaskID] {
			executions = append(executions, execution)
		}
	}
	if offset >= len(executions) {
		return model.ExecutionPage{Items: []model.Execution{}, NextOffset: offset, HasMore: false}, nil
	}
	end := offset + limit
	if end > len(executions) {
		end = len(executions)
	}
	return model.ExecutionPage{
		Items:      executions[offset:end],
		NextOffset: end,
		HasMore:    end < len(executions),
	}, nil
}

func (s *Service) GetExecution(actor model.User, taskID string, date string, id string) (model.Execution, error) {
	task, ok := s.store.GetTask(taskID)
	if !ok {
		return model.Execution{}, store.ErrNotFound
	}
	if s.permissionFor(task, actor) == "" {
		return model.Execution{}, ErrForbidden
	}
	execution, ok := s.store.GetExecution(taskID, date, id)
	if !ok {
		return model.Execution{}, store.ErrNotFound
	}
	return execution, nil
}

func (s *Service) Start(ctx context.Context) {
	ticker := time.NewTicker(1 * time.Second)
	defer ticker.Stop()

	for {
		select {
		case <-ctx.Done():
			return
		case now := <-ticker.C:
			s.runDueTasks(ctx, now)
		}
	}
}

func (s *Service) runDueTasks(ctx context.Context, now time.Time) {
	for _, task := range s.store.ListTasks() {
		if task.Status != model.TaskActive || task.NextRunAt == nil || task.NextRunAt.After(now) {
			continue
		}
		task.NextRunAt = nextRun(task, now)
		task.UpdatedAt = now.UTC()
		if err := s.store.SaveTask(task); err != nil {
			s.logger.Warn("failed to advance next run", "task_id", task.ID, "error", err)
			continue
		}
		task := task
		go func() {
			if _, err := s.execute(ctx, task); err != nil {
				s.logger.Warn("scheduled task failed", "task_id", task.ID, "error", err)
			}
		}()
	}
}

func (s *Service) execute(ctx context.Context, task model.Task) (model.Execution, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	startedAt := time.Now().UTC()
	logID := "log_" + newID()
	execution := model.Execution{
		ID:        newID(),
		LogID:     logID,
		TaskID:    task.ID,
		StartedAt: startedAt,
		Request: model.ExecutionRequest{
			Method:  task.Method,
			URL:     task.URL,
			Headers: cloneHeaders(task.Headers),
			Body:    task.Body,
		},
	}

	timeout := time.Duration(normalizeTimeout(task.TimeoutSeconds)) * time.Second
	reqCtx, cancel := context.WithTimeout(ctx, timeout)
	defer cancel()

	body := bytes.NewBufferString(task.Body)
	req, err := http.NewRequestWithContext(reqCtx, string(task.Method), task.URL, body)
	if err != nil {
		execution.Error = err.Error()
	} else {
		for key, value := range task.Headers {
			req.Header.Set(key, value)
		}
		req.Header.Set("X-TerraTick-Log-ID", logID)
		execution.Request.Headers = cloneHeaders(headerMap(req.Header))
		if task.Body != "" && req.Header.Get("Content-Type") == "" {
			req.Header.Set("Content-Type", "application/json")
			execution.Request.Headers = cloneHeaders(headerMap(req.Header))
		}

		resp, err := http.DefaultClient.Do(req)
		if err != nil {
			execution.Error = err.Error()
		} else {
			defer resp.Body.Close()
			execution.StatusCode = resp.StatusCode
			responseBody, truncated := readLimited(resp.Body, s.responseLimit)
			execution.ResponseBody = responseBody
			execution.Response = model.ExecutionResponse{
				StatusCode:    resp.StatusCode,
				Headers:       responseHeaders(resp.Header),
				Body:          responseBody,
				BodyTruncated: truncated,
			}
			if resp.StatusCode >= 400 {
				execution.Error = fmt.Sprintf("received HTTP %d", resp.StatusCode)
			}
		}
	}

	finishedAt := time.Now().UTC()
	execution.FinishedAt = finishedAt
	execution.DurationMs = finishedAt.Sub(startedAt).Milliseconds()

	latest, ok := s.store.GetTask(task.ID)
	if ok {
		latest.LastRunAt = &finishedAt
		latest.LastStatusCode = execution.StatusCode
		latest.LastError = execution.Error
		latest.UpdatedAt = finishedAt
		if latest.Status == model.TaskActive {
			latest.NextRunAt = nextRun(latest, finishedAt)
		}
		_ = s.store.SaveTask(latest)
	}
	_ = s.store.AddExecution(execution)

	if execution.Error != "" {
		return execution, errors.New(execution.Error)
	}
	return execution, nil
}

func cloneHeaders(headers map[string]string) map[string]string {
	if len(headers) == 0 {
		return nil
	}
	clone := make(map[string]string, len(headers))
	for key, value := range headers {
		clone[key] = value
	}
	return clone
}

func responseHeaders(headers http.Header) map[string]string {
	return headerMap(headers)
}

func headerMap(headers http.Header) map[string]string {
	result := make(map[string]string, len(headers))
	for key, values := range headers {
		result[key] = strings.Join(values, ", ")
	}
	return result
}

func readLimited(reader io.Reader, limit int64) (string, bool) {
	limited := io.LimitReader(reader, limit+1)
	content, _ := io.ReadAll(limited)
	if int64(len(content)) > limit {
		return string(content[:limit]), true
	}
	return string(content), false
}
