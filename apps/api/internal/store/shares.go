package store

import "terratick/apps/api/internal/model"

func (s *FileStore) ListShares(taskID string) []model.Share {
	s.mu.RLock()
	defer s.mu.RUnlock()
	shares := make([]model.Share, 0)
	for _, share := range s.shares {
		if taskID == "" || share.TaskID == taskID {
			shares = append(shares, share)
		}
	}
	return shares
}

func (s *FileStore) SaveShare(share model.Share) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	for id, existing := range s.shares {
		if existing.TaskID == share.TaskID && existing.UserID == share.UserID {
			share.ID = id
			break
		}
	}
	s.shares[share.ID] = share
	return writeJSONFile(s.path("shares.json"), mapValues(s.shares))
}

func (s *FileStore) DeleteShare(taskID string, userID string) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	for id, share := range s.shares {
		if share.TaskID == taskID && share.UserID == userID {
			delete(s.shares, id)
			return writeJSONFile(s.path("shares.json"), mapValues(s.shares))
		}
	}
	return ErrNotFound
}

func (s *FileStore) dedupeShares() {
	seenShares := map[string]string{}
	for shareID, share := range s.shares {
		key := share.TaskID + ":" + share.UserID
		if existingID, ok := seenShares[key]; ok {
			existing := s.shares[existingID]
			if share.Permission == model.PermissionEditor {
				existing.Permission = model.PermissionEditor
				s.shares[existingID] = existing
			}
			delete(s.shares, shareID)
			continue
		}
		seenShares[key] = shareID
	}
}
