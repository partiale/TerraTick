package scheduler

import (
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"sort"
	"strings"
	"time"

	"terratick/apps/api/internal/model"
)

func (s *Service) IdentifyGuest(fingerprint string) (model.User, error) {
	fingerprint = strings.ToLower(strings.TrimSpace(fingerprint))
	if len(fingerprint) < 12 {
		return model.User{}, errors.New("guest fingerprint is required")
	}
	s.mu.Lock()
	defer s.mu.Unlock()

	if user, duplicateIDs, ok := s.primaryGuestByFingerprint(fingerprint); ok {
		if len(duplicateIDs) > 0 {
			_ = s.store.MergeGuestUsers(user.ID, duplicateIDs)
		}
		return user, nil
	}

	now := time.Now().UTC()
	user := model.User{
		ID:               newID(),
		Type:             model.UserGuest,
		DisplayName:      "Browser Guest",
		GuestFingerprint: fingerprint,
		CreatedAt:        now,
		UpdatedAt:        now,
	}
	return user, s.store.SaveUser(user)
}

func (s *Service) Register(input model.RegisterInput) (model.AuthResponse, error) {
	email := strings.ToLower(strings.TrimSpace(input.Email))
	displayName := strings.TrimSpace(input.DisplayName)
	if displayName == "" {
		displayName = email
	}
	if !strings.Contains(email, "@") {
		return model.AuthResponse{}, errors.New("valid email is required")
	}
	if len(input.Password) < 8 {
		return model.AuthResponse{}, errors.New("password must be at least 8 characters")
	}
	if _, ok := s.store.GetUserByEmail(email); ok {
		return model.AuthResponse{}, errors.New("email is already registered")
	}

	now := time.Now().UTC()
	user := model.User{
		ID:           newID(),
		Type:         model.UserMember,
		DisplayName:  displayName,
		Email:        email,
		PasswordHash: hashPassword(input.Password),
		CreatedAt:    now,
		UpdatedAt:    now,
	}
	token := newID() + newID()
	if err := s.store.SaveUser(user); err != nil {
		return model.AuthResponse{}, err
	}
	if err := s.store.SaveSession(model.Session{Token: token, UserID: user.ID, CreatedAt: now}); err != nil {
		return model.AuthResponse{}, err
	}
	return model.AuthResponse{User: user, Token: token}, nil
}

func (s *Service) Login(input model.LoginInput) (model.AuthResponse, error) {
	email := strings.ToLower(strings.TrimSpace(input.Email))
	user, ok := s.store.GetUserByEmail(email)
	if !ok || user.PasswordHash != hashPassword(input.Password) {
		return model.AuthResponse{}, errors.New("invalid email or password")
	}

	token := newID() + newID()
	if err := s.store.SaveSession(model.Session{Token: token, UserID: user.ID, CreatedAt: time.Now().UTC()}); err != nil {
		return model.AuthResponse{}, err
	}
	return model.AuthResponse{User: user, Token: token}, nil
}

func (s *Service) UserFromToken(token string) (model.User, bool) {
	session, ok := s.store.GetSession(strings.TrimSpace(token))
	if !ok {
		return model.User{}, false
	}
	return s.store.GetUser(session.UserID)
}

func (s *Service) SearchUsers(actor model.User, query string) []model.User {
	query = strings.ToLower(strings.TrimSpace(query))
	if len(query) < 2 {
		return []model.User{}
	}

	users := make([]model.User, 0)
	for _, user := range s.store.ListUsers() {
		if user.ID == actor.ID {
			continue
		}
		haystack := strings.ToLower(user.DisplayName + " " + user.Email + " " + user.ID)
		if strings.Contains(haystack, query) {
			users = append(users, user)
		}
	}
	sort.Slice(users, func(i, j int) bool {
		return users[i].DisplayName < users[j].DisplayName
	})
	if len(users) > 12 {
		return users[:12]
	}
	return users
}

func (s *Service) primaryGuestByFingerprint(fingerprint string) (model.User, []string, bool) {
	matches := make([]model.User, 0)
	for _, user := range s.store.ListUsers() {
		if user.Type == model.UserGuest && strings.ToLower(strings.TrimSpace(user.GuestFingerprint)) == fingerprint {
			matches = append(matches, user)
		}
	}
	if len(matches) == 0 {
		return model.User{}, nil, false
	}
	sort.Slice(matches, func(i, j int) bool {
		return matches[i].CreatedAt.Before(matches[j].CreatedAt)
	})
	duplicateIDs := make([]string, 0, len(matches)-1)
	for _, user := range matches[1:] {
		duplicateIDs = append(duplicateIDs, user.ID)
	}
	primary := matches[0]
	if primary.DisplayName == "" || strings.HasPrefix(primary.DisplayName, "Guest ") {
		primary.DisplayName = "Browser Guest"
		primary.UpdatedAt = time.Now().UTC()
		_ = s.store.SaveUser(primary)
	}
	return primary, duplicateIDs, true
}

func hashPassword(password string) string {
	sum := sha256.Sum256([]byte("terratick:" + password))
	return hex.EncodeToString(sum[:])
}
