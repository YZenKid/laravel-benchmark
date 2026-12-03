#!/usr/bin/env bash
# Build once, then exec the binary so the PID we kill is the server itself.
# `go run` leaves its compiled child alive after the parent is killed.
set -euo pipefail
PORT="${1:-9102}"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
export PATH="$ROOT/.tools/go/bin:$PATH"
export GOTOOLCHAIN=local
export APP_URL="http://127.0.0.1:$PORT"
BIN="$ROOT/.tools/laravel-go-app"
cd "$ROOT/repos/go"
go build -o "$BIN" .
exec "$BIN" serve --host 127.0.0.1 --port "$PORT"
