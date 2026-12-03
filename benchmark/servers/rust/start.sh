#!/usr/bin/env bash
# Build once, then exec the release binary so the PID we kill is the server itself.
set -euo pipefail
PORT="${1:-9103}"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
cd "$ROOT/repos/rust"
cargo build --release --locked --quiet
exec ./target/release/laravel-rust-skeleton serve --host 127.0.0.1 --port "$PORT"
