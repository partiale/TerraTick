package scheduler

import (
	"crypto/rand"
	"encoding/hex"
	"fmt"
	"time"

	"terratick/apps/api/internal/model"
)

func nextRun(task model.Task, from time.Time) *time.Time {
	var next time.Time
	switch task.ScheduleType {
	case model.ScheduleInterval:
		next = from.Add(time.Duration(task.IntervalSeconds) * time.Second)
	case model.ScheduleDaily:
		parsed, err := time.Parse("15:04", task.DailyTime)
		if err != nil {
			return nil
		}
		next = time.Date(from.Year(), from.Month(), from.Day(), parsed.Hour(), parsed.Minute(), 0, 0, time.UTC)
		if !next.After(from) {
			next = next.Add(24 * time.Hour)
		}
	default:
		return nil
	}
	return &next
}

func normalizeTimeout(timeout int) int {
	if timeout <= 0 {
		return 10
	}
	if timeout > 60 {
		return 60
	}
	return timeout
}

func newID() string {
	var bytes [8]byte
	if _, err := rand.Read(bytes[:]); err != nil {
		return fmt.Sprintf("%d", time.Now().UnixNano())
	}
	return hex.EncodeToString(bytes[:])
}
