package scheduler

import (
	"errors"
	"strings"
	"time"

	"terratick/apps/api/internal/model"
	"terratick/apps/api/internal/store"
)

func (s *Service) ListShares(actor model.User, taskID string) ([]model.Share, error) {
	task, ok := s.store.GetTask(taskID)
	if !ok {
		return nil, store.ErrNotFound
	}
	if s.permissionFor(task, actor) != model.PermissionOwner {
		return nil, ErrForbidden
	}
	return s.store.ListShares(taskID), nil
}

func (s *Service) ShareTask(actor model.User, taskID string, input model.ShareInput) (model.Share, error) {
	task, ok := s.store.GetTask(taskID)
	if !ok {
		return model.Share{}, store.ErrNotFound
	}
	if s.permissionFor(task, actor) != model.PermissionOwner {
		return model.Share{}, ErrForbidden
	}
	if input.Permission != model.PermissionEditor && input.Permission != model.PermissionViewer {
		return model.Share{}, errors.New("permission must be editor or viewer")
	}

	target, ok := s.resolveShareTarget(input)
	if !ok {
		return model.Share{}, errors.New("target user was not found")
	}
	if target.ID == actor.ID {
		return model.Share{}, errors.New("owner already has full access")
	}

	now := time.Now().UTC()
	share := model.Share{
		ID:         newID(),
		TaskID:     taskID,
		UserID:     target.ID,
		Permission: input.Permission,
		CreatedAt:  now,
		UpdatedAt:  now,
	}
	return share, s.store.SaveShare(share)
}

func (s *Service) RevokeShare(actor model.User, taskID string, userID string) error {
	task, ok := s.store.GetTask(taskID)
	if !ok {
		return store.ErrNotFound
	}
	if s.permissionFor(task, actor) != model.PermissionOwner {
		return ErrForbidden
	}
	return s.store.DeleteShare(taskID, userID)
}

func (s *Service) resolveShareTarget(input model.ShareInput) (model.User, bool) {
	if strings.TrimSpace(input.UserID) != "" {
		return s.store.GetUser(strings.TrimSpace(input.UserID))
	}
	if strings.TrimSpace(input.Email) != "" {
		return s.store.GetUserByEmail(strings.ToLower(strings.TrimSpace(input.Email)))
	}
	return model.User{}, false
}
