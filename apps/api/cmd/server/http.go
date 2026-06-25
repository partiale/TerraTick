package main

import (
	"encoding/json"
	"errors"
	"net/http"
	"strings"

	"terratick/apps/api/internal/model"
	"terratick/apps/api/internal/scheduler"
	"terratick/apps/api/internal/store"
)

func withCORS(next http.Handler) http.Handler {
	allowed := splitCSV(env("ALLOWED_ORIGINS", "http://localhost:3000"))
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		origin := r.Header.Get("Origin")
		if origin != "" && isAllowedOrigin(origin, allowed) {
			w.Header().Set("Access-Control-Allow-Origin", origin)
			w.Header().Set("Vary", "Origin")
		}
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Guest-Fingerprint")
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS")
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next.ServeHTTP(w, r)
	})
}

func currentUser(r *http.Request, service *scheduler.Service) (model.User, bool) {
	authHeader := r.Header.Get("Authorization")
	if strings.HasPrefix(authHeader, "Bearer ") {
		if user, ok := service.UserFromToken(strings.TrimPrefix(authHeader, "Bearer ")); ok {
			return user, true
		}
	}
	fingerprint := r.Header.Get("X-Guest-Fingerprint")
	if fingerprint == "" {
		fingerprint = r.URL.Query().Get("guestFingerprint")
	}
	if fingerprint != "" {
		user, err := service.IdentifyGuest(fingerprint)
		return user, err == nil
	}
	return model.User{}, false
}

func statusForError(err error) int {
	switch {
	case errors.Is(err, store.ErrNotFound):
		return http.StatusNotFound
	case errors.Is(err, scheduler.ErrForbidden):
		return http.StatusForbidden
	default:
		return http.StatusBadRequest
	}
}

func writeJSON(w http.ResponseWriter, status int, value any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(value)
}

func writeError(w http.ResponseWriter, status int, message string) {
	writeJSON(w, status, map[string]string{"error": message})
}
