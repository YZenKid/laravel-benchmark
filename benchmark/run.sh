#!/usr/bin/env bash
# Request benchmark. Each Laravel stack runs in its own Docker container limited to
# 1 CPU and 1 GB RAM; k6 runs on the host. Runs stacks one at a time, RUNS times each.
# Usage: bash benchmark/run.sh   (env: VUS=12 DURATION=12s RUNS=7)
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
K6="$ROOT/.tools/k6-v2.4.0-linux-amd64/k6"
RESULTS="$ROOT/benchmark/results"
mkdir -p "$RESULTS"

VUS="${VUS:-12}"
DURATION="${DURATION:-12s}"
RUNS="${RUNS:-7}"
CPUS="1"
MEMORY="1g"
# Pin the server container to one logical CPU and k6 to other cores, so they do not compete for the same core.
SERVER_CPUSET="${SERVER_CPUSET:-0}"
K6_CPUSET="${K6_CPUSET:-2-5}"

wait_ready() {
  local port="$1" name="$2" path="$3" i
  for i in $(seq 1 120); do
    if curl -fsS --max-time 2 "http://127.0.0.1:${port}${path}" >/dev/null 2>&1; then
      echo "$name ready on $port"
      return 0
    fi
    sleep 0.5
  done
  echo "$name failed to become ready on $port; container log:" >&2
  docker logs "bench-$name" 2>&1 | tail -40 >&2 || true
  return 1
}

cleanup() { docker rm -f "bench-php" "bench-go" "bench-rust" >/dev/null 2>&1 || true; }
trap cleanup EXIT

for spec in "php:9101:/benchmark:laravel" "go:9102:/api/benchmark:go" "rust:9103:/benchmark:rust"; do
  IFS=: read -r name port path ctx <<<"$spec"
  echo "=== $name (host port $port, container $CPUS CPU on cpu $SERVER_CPUSET / $MEMORY) ==="
  docker build -q -t "laravel-bench-$name" -f "$ROOT/benchmark/docker/$name.Dockerfile" "$ROOT/repos/$ctx" >/dev/null
  cleanup
  docker run -d --name "bench-$name" \
    --cpus="$CPUS" --cpuset-cpus="$SERVER_CPUSET" --memory="$MEMORY" --memory-swap="$MEMORY" \
    -p "127.0.0.1:$port:8080" \
    -e "APP_URL=http://127.0.0.1:$port" \
    "laravel-bench-$name" >/dev/null
  wait_ready "$port" "$name" "$path"

  for i in $(seq 1 "$RUNS"); do
    echo "  run $i/$RUNS (host load1 before: $(cut -d' ' -f1 /proc/loadavg))"
    TARGET="http://127.0.0.1:${port}" PATHNAME="$path" FRAMEWORK="$name" VUS="$VUS" DURATION="$DURATION" \
      taskset -c "$K6_CPUSET" "$K6" run --quiet --no-color \
        --summary-export="$RESULTS/${name}-run${i}.json" \
        "$ROOT/benchmark/k6.js"
  done

  docker logs "bench-$name" > "$RESULTS/$name.server.log" 2>&1 || true
  cleanup
  sleep 1
done

node "$ROOT/benchmark/aggregate.mjs"
node "$ROOT/benchmark/spec.mjs"
