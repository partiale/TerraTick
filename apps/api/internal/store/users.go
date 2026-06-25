package store

import (
	"strings"
	"time"

	"terratick/apps/api/internal/model"
)

type userRecord struct {
	ID               string         `json:"id"`
	Type             model.UserType `json:"type"`
	DisplayName      string         `json:"displayName"`
	Email            string         `json:"email,omitempty"`
	PasswordHash     string         `json:"passwordHash,omitempty"`
	GuestFingerprint string         `json:"guestFingerprint,omitempty"`
	CreatedAt        string         `json:"createdAt"`
	UpdatedAt        string         `json:"updatedAt"`
}

func (s *FileStore) ListUsers() []model.User {
	s.mu.RLock()
	defer s.mu.RUnlock()
	users := make([]model.User, 0, len(s.users))
	for _, user := range s.users {
		users = append(users, user)
	}
	return users
}

func (s *FileStore) GetUser(id string) (model.User, bool) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	user, ok := s.users[id]
	return user, ok
}

func (s *FileStore) GetUserByEmail(email string) (model.User, bool) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	for _, user := range s.users {
		if user.Email == email {
			return user, true
		}
	}
	return model.User{}, false
}

func (s *FileStore) GetUserByFingerprint(fingerprint string) (model.User, bool) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	fingerprint = strings.ToLower(strings.TrimSpace(fingerprint))
	for _, user := range s.users {
		if strings.ToLower(strings.TrimSpace(user.GuestFingerprint)) == fingerprint {
			return user, true
		}
	}
	return model.User{}, false
}

func (s *FileStore) SaveUser(user model.User) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.users[user.ID] = user
	return writeJSONFile(s.path("users.json"), userRecords(mapValues(s.users)))
}

func (s *FileStore) MergeGuestUsers(primaryID string, duplicateIDs []string) error {
	if len(duplicateIDs) == 0 {
		return nil
	}
	s.mu.Lock()
	defer s.mu.Unlock()

	duplicates := map[string]bool{}
	for _, id := range duplicateIDs {
		if id != "" && id != primaryID {
			duplicates[id] = true
		}
	}
	for id := range duplicates {
		delete(s.users, id)
	}
	for token, session := range s.sessions {
		if duplicates[session.UserID] {
			session.UserID = primaryID
			s.sessions[token] = session
		}
	}
	for taskID, task := range s.tasks {
		if duplicates[task.OwnerID] {
			task.OwnerID = primaryID
			s.tasks[taskID] = task
		}
	}
	for shareID, share := range s.shares {
		if duplicates[share.UserID] {
			share.UserID = primaryID
			s.shares[shareID] = share
		}
	}
	s.dedupeShares()
	if err := writeJSONFile(s.path("users.json"), userRecords(mapValues(s.users))); err != nil {
		return err
	}
	if err := writeJSONFile(s.path("tasks.json"), mapValues(s.tasks)); err != nil {
		return err
	}
	if err := writeJSONFile(s.path("shares.json"), mapValues(s.shares)); err != nil {
		return err
	}
	return writeJSONFile(s.path("sessions.json"), mapValues(s.sessions))
}

func (s *FileStore) GetSession(token string) (model.Session, bool) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	session, ok := s.sessions[token]
	return session, ok
}

func (s *FileStore) SaveSession(session model.Session) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.sessions[session.Token] = session
	return writeJSONFile(s.path("sessions.json"), mapValues(s.sessions))
}

func userRecords(users []model.User) []userRecord {
	records := make([]userRecord, 0, len(users))
	for _, user := range users {
		records = append(records, userRecord{
			ID:               user.ID,
			Type:             user.Type,
			DisplayName:      user.DisplayName,
			Email:            user.Email,
			PasswordHash:     user.PasswordHash,
			GuestFingerprint: user.GuestFingerprint,
			CreatedAt:        user.CreatedAt.Format(time.RFC3339Nano),
			UpdatedAt:        user.UpdatedAt.Format(time.RFC3339Nano),
		})
	}
	return records
}

func (r userRecord) toModel() model.User {
	createdAt, _ := time.Parse(time.RFC3339Nano, r.CreatedAt)
	updatedAt, _ := time.Parse(time.RFC3339Nano, r.UpdatedAt)
	return model.User{
		ID:               r.ID,
		Type:             r.Type,
		DisplayName:      r.DisplayName,
		Email:            r.Email,
		PasswordHash:     r.PasswordHash,
		GuestFingerprint: r.GuestFingerprint,
		CreatedAt:        createdAt,
		UpdatedAt:        updatedAt,
	}
}
