#!/usr/bin/env bash
set -euo pipefail
PORT="${1:-9101}"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
cd "$ROOT/repos/laravel"
export PHP_CLI_SERVER_WORKERS=8
exec php -S "127.0.0.1:$PORT" -t public public/index.php
