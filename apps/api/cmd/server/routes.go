package main

import (
	"encoding/json"
	"errors"
	"net/http"

	"terratick/apps/api/internal/model"
	"terratick/apps/api/internal/scheduler"
	"terratick/apps/api/internal/store"
)

func registerRoutes(mux *http.ServeMux, service *scheduler.Service) {
	mux.HandleFunc("GET /health", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, http.StatusOK, map[string]string{"status": "ok"})
	})

	mux.HandleFunc("POST /api/auth/guest", func(w http.ResponseWriter, r *http.Request) {
		var payload struct {
			Fingerprint string `json:"fingerprint"`
		}
		if err := json.NewDecoder(r.Body).Decode(&payload); err != nil {
			writeError(w, http.StatusBadRequest, "invalid JSON payload")
			return
		}
		user, err := service.IdentifyGuest(payload.Fingerprint)
		if err != nil {
			writeError(w, http.StatusBadRequest, err.Error())
			return
		}
		writeJSON(w, http.StatusOK, model.AuthResponse{User: user})
	})

	mux.HandleFunc("POST /api/auth/register", func(w http.ResponseWriter, r *http.Request) {
		var input model.RegisterInput
		if err := json.NewDecoder(r.Body).Decode(&input); err != nil {
			writeError(w, http.StatusBadRequest, "invalid JSON payload")
			return
		}
		response, err := service.Register(input)
		if err != nil {
			writeError(w, http.StatusBadRequest, err.Error())
			return
		}
		writeJSON(w, http.StatusCreated, response)
	})

	mux.HandleFunc("POST /api/auth/login", func(w http.ResponseWriter, r *http.Request) {
		var input model.LoginInput
		if err := json.NewDecoder(r.Body).Decode(&input); err != nil {
			writeError(w, http.StatusBadRequest, "invalid JSON payload")
			return
		}
		response, err := service.Login(input)
		if err != nil {
			writeError(w, http.StatusUnauthorized, err.Error())
			return
		}
		writeJSON(w, http.StatusOK, response)
	})

	mux.HandleFunc("GET /api/me", func(w http.ResponseWriter, r *http.Request) {
		actor, ok := currentUser(r, service)
		if !ok {
			writeError(w, http.StatusUnauthorized, "authentication is required")
			return
		}
		writeJSON(w, http.StatusOK, actor)
	})

	mux.HandleFunc("GET /api/users", func(w http.ResponseWriter, r *http.Request) {
		actor, ok := currentUser(r, service)
		if !ok {
			writeError(w, http.StatusUnauthorized, "authentication is required")
			return
		}
		writeJSON(w, http.StatusOK, service.SearchUsers(actor, r.URL.Query().Get("query")))
	})

	mux.HandleFunc("GET /api/tasks", func(w http.ResponseWriter, r *http.Request) {
		actor, ok := currentUser(r, service)
		if !ok {
			writeError(w, http.StatusUnauthorized, "authentication is required")
			return
		}
		writeJSON(w, http.StatusOK, service.ListTasks(actor))
	})

	mux.HandleFunc("POST /api/tasks", func(w http.ResponseWriter, r *http.Request) {
		actor, ok := currentUser(r, service)
		if !ok {
			writeError(w, http.StatusUnauthorized, "authentication is required")
			return
		}
		var input model.TaskInput
		if err := json.NewDecoder(r.Body).Decode(&input); err != nil {
			writeError(w, http.StatusBadRequest, "invalid JSON payload")
			return
		}
		task, err := service.CreateTask(actor, input)
		if err != nil {
			writeError(w, http.StatusBadRequest, err.Error())
			return
		}
		writeJSON(w, http.StatusCreated, task)
	})

	mux.HandleFunc("PUT /api/tasks/{id}", func(w http.ResponseWriter, r *http.Request) {
		actor, ok := currentUser(r, service)
		if !ok {
			writeError(w, http.StatusUnauthorized, "authentication is required")
			return
		}
		var input model.TaskInput
		if err := json.NewDecoder(r.Body).Decode(&input); err != nil {
			writeError(w, http.StatusBadRequest, "invalid JSON payload")
			return
		}
		task, err := service.UpdateTask(actor, r.PathValue("id"), input)
		if err != nil {
			writeError(w, statusForError(err), err.Error())
			return
		}
		writeJSON(w, http.StatusOK, task)
	})

	mux.HandleFunc("PATCH /api/tasks/{id}/status", func(w http.ResponseWriter, r *http.Request) {
		actor, ok := currentUser(r, service)
		if !ok {
			writeError(w, http.StatusUnauthorized, "authentication is required")
			return
		}
		var payload struct {
			Status model.TaskStatus `json:"status"`
		}
		if err := json.NewDecoder(r.Body).Decode(&payload); err != nil {
			writeError(w, http.StatusBadRequest, "invalid JSON payload")
			return
		}
		task, err := service.SetStatus(actor, r.PathValue("id"), payload.Status)
		if err != nil {
			writeError(w, statusForError(err), err.Error())
			return
		}
		writeJSON(w, http.StatusOK, task)
	})

	mux.HandleFunc("POST /api/tasks/{id}/run", func(w http.ResponseWriter, r *http.Request) {
		actor, ok := currentUser(r, service)
		if !ok {
			writeError(w, http.StatusUnauthorized, "authentication is required")
			return
		}
		execution, err := service.RunNow(r.Context(), actor, r.PathValue("id"))
		if err != nil && (errors.Is(err, store.ErrNotFound) || errors.Is(err, scheduler.ErrForbidden)) {
			writeError(w, statusForError(err), err.Error())
			return
		}
		writeJSON(w, http.StatusOK, execution)
	})

	mux.HandleFunc("DELETE /api/tasks/{id}", func(w http.ResponseWriter, r *http.Request) {
		actor, ok := currentUser(r, service)
		if !ok {
			writeError(w, http.StatusUnauthorized, "authentication is required")
			return
		}
		if err := service.DeleteTask(actor, r.PathValue("id")); err != nil {
			writeError(w, statusForError(err), err.Error())
			return
		}
		w.WriteHeader(http.StatusNoContent)
	})

	mux.HandleFunc("GET /api/tasks/{id}/shares", func(w http.ResponseWriter, r *http.Request) {
		actor, ok := currentUser(r, service)
		if !ok {
			writeError(w, http.StatusUnauthorized, "authentication is required")
			return
		}
		shares, err := service.ListShares(actor, r.PathValue("id"))
		if err != nil {
			writeError(w, statusForError(err), err.Error())
			return
		}
		writeJSON(w, http.StatusOK, shares)
	})

	mux.HandleFunc("POST /api/tasks/{id}/shares", func(w http.ResponseWriter, r *http.Request) {
		actor, ok := currentUser(r, service)
		if !ok {
			writeError(w, http.StatusUnauthorized, "authentication is required")
			return
		}
		var input model.ShareInput
		if err := json.NewDecoder(r.Body).Decode(&input); err != nil {
			writeError(w, http.StatusBadRequest, "invalid JSON payload")
			return
		}
		share, err := service.ShareTask(actor, r.PathValue("id"), input)
		if err != nil {
			writeError(w, statusForError(err), err.Error())
			return
		}
		writeJSON(w, http.StatusCreated, share)
	})

	mux.HandleFunc("DELETE /api/tasks/{id}/shares/{userId}", func(w http.ResponseWriter, r *http.Request) {
		actor, ok := currentUser(r, service)
		if !ok {
			writeError(w, http.StatusUnauthorized, "authentication is required")
			return
		}
		if err := service.RevokeShare(actor, r.PathValue("id"), r.PathValue("userId")); err != nil {
			writeError(w, statusForError(err), err.Error())
			return
		}
		w.WriteHeader(http.StatusNoContent)
	})

	mux.HandleFunc("GET /api/executions", func(w http.ResponseWriter, r *http.Request) {
		actor, ok := currentUser(r, service)
		if !ok {
			writeError(w, http.StatusUnauthorized, "authentication is required")
			return
		}
		page, err := service.ListExecutionsPage(
			actor,
			r.URL.Query().Get("taskId"),
			r.URL.Query().Get("date"),
			queryInt(r, "limit", 100),
			queryInt(r, "offset", 0),
		)
		if err != nil {
			writeError(w, statusForError(err), err.Error())
			return
		}
		writeJSON(w, http.StatusOK, page)
	})

	mux.HandleFunc("GET /api/executions/{id}", func(w http.ResponseWriter, r *http.Request) {
		actor, ok := currentUser(r, service)
		if !ok {
			writeError(w, http.StatusUnauthorized, "authentication is required")
			return
		}
		taskID := r.URL.Query().Get("taskId")
		if taskID == "" {
			writeError(w, http.StatusBadRequest, "taskId is required")
			return
		}
		execution, err := service.GetExecution(actor, taskID, r.URL.Query().Get("date"), r.PathValue("id"))
		if err != nil {
			writeError(w, statusForError(err), err.Error())
			return
		}
		writeJSON(w, http.StatusOK, execution)
	})
}
