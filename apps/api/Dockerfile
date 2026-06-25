FROM golang:1.22-alpine AS builder

WORKDIR /src
COPY go.mod ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 GOOS=linux go build -o /bin/terratick ./cmd/server

FROM alpine:3.20

WORKDIR /app
RUN adduser -D -g '' appuser && mkdir -p /app/data && chown -R appuser:appuser /app
USER appuser
COPY --from=builder /bin/terratick /app/terratick

ENV PORT=8080
ENV DATA_DIR=/app/data
ENV EXECUTION_BODY_LIMIT_BYTES=65536
EXPOSE 8080

CMD ["/app/terratick"]
