package scheduler

import (
	"errors"
	"log/slog"
	"sync"

	"terratick/apps/api/internal/model"
)

type Store interface {
	ListUsers() []model.User
	GetUser(id string) (model.User, bool)
	GetUserByEmail(email string) (model.User, bool)
	GetUserByFingerprint(fingerprint string) (model.User, bool)
	SaveUser(user model.User) error
	MergeGuestUsers(primaryID string, duplicateIDs []string) error
	GetSession(token string) (model.Session, bool)
	SaveSession(session model.Session) error
	ListTasks() []model.Task
	GetTask(id string) (model.Task, bool)
	SaveTask(task model.Task) error
	DeleteTask(id string) error
	ListShares(taskID string) []model.Share
	SaveShare(share model.Share) error
	DeleteShare(taskID string, userID string) error
	AddExecution(execution model.Execution) error
	ListExecutions(taskID string, date string, limit int) []model.Execution
	GetExecution(taskID string, date string, id string) (model.Execution, bool)
}

var ErrForbidden = errors.New("forbidden")

type Service struct {
	store         Store
	logger        *slog.Logger
	mu            sync.Mutex
	responseLimit int64
}

func NewService(store Store, logger *slog.Logger, responseLimit int64) *Service {
	if responseLimit <= 0 {
		responseLimit = 64 * 1024
	}
	return &Service{store: store, logger: logger, responseLimit: responseLimit}
}
