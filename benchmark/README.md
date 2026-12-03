# Benchmark: Laravel PHP vs Go vs Rust

## Cara menjalankan (Docker, 1 core dan 1 GB per container)

Setiap stack jalan di container Docker sendiri dengan `--cpus=1 --memory=1g`. Server
container di-pin ke thread CPU 0 (`SERVER_CPUSET`), dan k6 di host ke core 2-5 (`K6_CPUSET`).

    bash benchmark/run.sh   # build image, 21x k6, results/, lalu results/spec.json

Image: `benchmark/docker/{php,go,rust}.Dockerfile`. `results/spec.json` mencatat mesin, versi
Docker, versi k6, commit tiap repo, dan toolchain di dalam image.

Waktu build (`build-times.json`) diukur langsung di host dengan `node benchmark/build.mjs`,
bukan di dalam Docker. Hasil native 7-run sebelumnya ada di `results-native-7run/`, dan
run Docker tanpa pinning di `results-docker-run1-unpinned/`.

Bagian di bawah menjelaskan setup native lama dan tetap berlaku untuk pengertian metodologinya.

## Pertanyaan

Dengan endpoint yang sama dan beban k6 yang sama di satu mesin, seberapa jauh
selisih ketiga Laravel resmi ini?

## Yang dijalankan

Tiga shallow clone di `repos/`:

- `laravel/laravel` @ `f32d701` (13.x), PHP 8.5.8, Laravel 13
- `laravel/go` @ `37f2331` (0.x), Go 1.27.4, `go.laravel.com v0.1.1`
- `laravel/rust` @ `53c0ea1` (0.x), Rust 1.100.1, `laravel-rust 0.1.4` (release)

| stack | route | file |
|---|---|---|
| PHP | `/benchmark` | `repos/laravel/routes/web.php` |
| Go | `/api/benchmark` | `repos/go/routes/api.go` |
| Rust | `/benchmark` | `repos/rust/src/routes/api.rs` + `api_prefix("")` |

Setiap handler mengembalikan JSON kecil tanpa database, session, atau autentikasi.

Server dijalankan lewat `servers/<stack>/start.sh`. Go dan Rust di-build dulu lalu
binary-nya di-`exec`, jadi PID yang dibunuh harness adalah server itu sendiri.

## Profil k6

`k6.js`: 12 virtual user, 12 detik per run, **7 run per stack**, dijalankan
berurutan. Threshold `http_req_failed < 1%`. Semua 21 run lolos: 0 request gagal,
100% check sukses.

```bash
cd Laravel-Benchmark
bash benchmark/run.sh          # server, 21x k6, results/
node benchmark/build.mjs       # build dingin tanpa cache, lalu build hangat
node benchmark/aggregate.mjs   # median dan build time -> results/summary.json
node benchmark/chart.mjs       # results/chart-rps.png (median per stack)
node benchmark/chart-runs.mjs  # results/chart-runs.png (each run 1 to 7)
```

## Hasil (median 7 run)

| stack | request/detik | min | max | p95 | 
|---|---:|---:|---:|---:|
| PHP | 321 | 143 | 348 | 68,32 ms |
| Go | 6.005 | 5.411 | 6.226 | 4,08 ms |
| Rust | 6.671 | 5.663 | 7.316 | 3,50 ms |

Grafik median: `results/chart-rps.png`. Grafik per run: `results/chart-runs.png`. Mentah: `results/<stack>-run{1..7}.json`,
ringkas: `results/summary.json`.

**Kondisi mesin saat run ini:** mesin dipakai bersamaan dengan render video
HyperFrames dari sesi lain. Load 1 menit berada di 20 sampai 35 pada 20 core
sepanjang run (lihat log `load1 before` di output `run.sh`). Angka ini bisa lebih
tinggi kalau mesin sepi. Sebelum publish, jalankan ulang di kondisi yang sepi.

## Build time: pertama tanpa cache vs berikutnya dengan cache

Cold: artifact dan cache dependency stack dihapus dulu. Warm: perintah yang sama
dijalankan lagi setelah cold mengisi cache. Cache dibuat di `.tools/`, cache global
tidak dihapus.

| stack | perintah | cold | warm |
|---|---|---:|---:|
| PHP | `composer install --no-dev --prefer-dist` | 7,89 s | 4,14 s |
| Go | `go mod download && go build` | 64,41 s (5,39 s unduh + 59,02 s kompile) | 0,21 s |
| Rust | `cargo build --release --locked` | 332,26 s | 0,19 s |

Mentah: `results/build-times.json`. Angka build sangat tergantung mesin, jaringan,
dan keadaan registry.

## Catatan jujur

- Ini **bukan benchmark produksi**. PHP memakai `php -S` dengan 8 worker. Go dan
  Rust memakai server bawaan framework. Tidak ada reverse proxy, DB, session store,
  atau autentikasi.
- Go dan Rust berdekatan. Selisih median sekitar 11%, dan rentang run keduanya
  masih tumpang tindih. Jangan bilang Rust pasti lebih cepat.
- PHP stabil di kisaran 143 sampai 348 rps. Variasinya besar, jadi median saja
  tidak cukup untuk menilai PHP.
- Handler sengaja sederhana. Ini mengukur overhead routing dan runtime, bukan
  throughput aplikasi nyata.
- Jangan pakai angka ini untuk memutuskan migrasi. Ukur aplikasi sendiri.
