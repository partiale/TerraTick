package model

import "time"

type UserType string

const (
	UserGuest  UserType = "guest"
	UserMember UserType = "member"
)

type Permission string

const (
	PermissionOwner  Permission = "owner"
	PermissionEditor Permission = "editor"
	PermissionViewer Permission = "viewer"
)

type ScheduleType string

const (
	ScheduleInterval ScheduleType = "interval"
	ScheduleDaily    ScheduleType = "daily"
)

type TaskStatus string

const (
	TaskActive TaskStatus = "active"
	TaskPaused TaskStatus = "paused"
)

type HTTPMethod string

const (
	MethodGET  HTTPMethod = "GET"
	MethodPOST HTTPMethod = "POST"
	MethodPUT  HTTPMethod = "PUT"
)

type Task struct {
	ID              string            `json:"id"`
	OwnerID         string            `json:"ownerId"`
	AccessLevel     Permission        `json:"accessLevel,omitempty"`
	Name            string            `json:"name"`
	Description     string            `json:"description"`
	Status          TaskStatus        `json:"status"`
	ScheduleType    ScheduleType      `json:"scheduleType"`
	IntervalSeconds int               `json:"intervalSeconds,omitempty"`
	DailyTime       string            `json:"dailyTime,omitempty"`
	Method          HTTPMethod        `json:"method"`
	URL             string            `json:"url"`
	Headers         map[string]string `json:"headers,omitempty"`
	Body            string            `json:"body,omitempty"`
	TimeoutSeconds  int               `json:"timeoutSeconds"`
	CreatedAt       time.Time         `json:"createdAt"`
	UpdatedAt       time.Time         `json:"updatedAt"`
	LastRunAt       *time.Time        `json:"lastRunAt,omitempty"`
	NextRunAt       *time.Time        `json:"nextRunAt,omitempty"`
	LastStatusCode  int               `json:"lastStatusCode,omitempty"`
	LastError       string            `json:"lastError,omitempty"`
}

type Execution struct {
	ID           string            `json:"id"`
	LogID        string            `json:"logId,omitempty"`
	TaskID       string            `json:"taskId"`
	StartedAt    time.Time         `json:"startedAt"`
	FinishedAt   time.Time         `json:"finishedAt"`
	DurationMs   int64             `json:"durationMs"`
	StatusCode   int               `json:"statusCode,omitempty"`
	Error        string            `json:"error,omitempty"`
	ResponseBody string            `json:"responseBody,omitempty"`
	Request      ExecutionRequest  `json:"request"`
	Response     ExecutionResponse `json:"response"`
}

type ExecutionPage struct {
	Items      []Execution `json:"items"`
	NextOffset int         `json:"nextOffset"`
	HasMore    bool        `json:"hasMore"`
}

type ExecutionRequest struct {
	Method  HTTPMethod        `json:"method"`
	URL     string            `json:"url"`
	Headers map[string]string `json:"headers,omitempty"`
	Body    string            `json:"body,omitempty"`
}

type ExecutionResponse struct {
	StatusCode    int               `json:"statusCode,omitempty"`
	Headers       map[string]string `json:"headers,omitempty"`
	Body          string            `json:"body,omitempty"`
	BodyTruncated bool              `json:"bodyTruncated"`
}

type TaskInput struct {
	Name            string            `json:"name"`
	Description     string            `json:"description"`
	ScheduleType    ScheduleType      `json:"scheduleType"`
	IntervalSeconds int               `json:"intervalSeconds,omitempty"`
	DailyTime       string            `json:"dailyTime,omitempty"`
	Method          HTTPMethod        `json:"method"`
	URL             string            `json:"url"`
	Headers         map[string]string `json:"headers,omitempty"`
	Body            string            `json:"body,omitempty"`
	TimeoutSeconds  int               `json:"timeoutSeconds"`
}

type User struct {
	ID               string    `json:"id"`
	Type             UserType  `json:"type"`
	DisplayName      string    `json:"displayName"`
	Email            string    `json:"email,omitempty"`
	PasswordHash     string    `json:"-"`
	GuestFingerprint string    `json:"-"`
	CreatedAt        time.Time `json:"createdAt"`
	UpdatedAt        time.Time `json:"updatedAt"`
}

type Session struct {
	Token     string    `json:"token"`
	UserID    string    `json:"userId"`
	CreatedAt time.Time `json:"createdAt"`
}

type Share struct {
	ID         string     `json:"id"`
	TaskID     string     `json:"taskId"`
	UserID     string     `json:"userId"`
	Permission Permission `json:"permission"`
	CreatedAt  time.Time  `json:"createdAt"`
	UpdatedAt  time.Time  `json:"updatedAt"`
}

type AuthResponse struct {
	User  User   `json:"user"`
	Token string `json:"token,omitempty"`
}

type RegisterInput struct {
	DisplayName string `json:"displayName"`
	Email       string `json:"email"`
	Password    string `json:"password"`
}

type LoginInput struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

type ShareInput struct {
	UserID     string     `json:"userId"`
	Email      string     `json:"email"`
	Permission Permission `json:"permission"`
}
