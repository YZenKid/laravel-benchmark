# Laravel PHP vs Go vs Rust: benchmark

Tiga Laravel resmi (PHP, Go, Rust) diberi endpoint JSON yang sama, lalu diuji
dengan k6. Hasilnya dibuat jadi grafik.

## Struktur

```
repos/       shallow clone laravel/laravel, laravel/go, laravel/rust (+ endpoint /benchmark)
benchmark/   k6.js, run.sh, aggregate.mjs, build.mjs, chart.mjs, chart-runs.mjs, servers/*/start.sh, results/
.tools/      k6 2.4.0 dan Go 1.27.4 (lokal)
DESIGN.md    keputusan desain dan batasan
```

## Jalankan ulang

```bash
cd Laravel-Benchmark
bash benchmark/run.sh          # 21x k6 (7 run per stack), tiap stack di container 1 core / 1 GB
node benchmark/build.mjs       # build dingin dan hangat
node benchmark/aggregate.mjs   # results/summary.json
node benchmark/chart.mjs       # results/chart-rps.png (median per stack)
node benchmark/chart-runs.mjs  # results/chart-runs.png (each run 1 to 7)
```

## Hasil (median 7 run, Docker 1 core / 1 GB)

PHP 259 rps · Go 20.140 rps · Rust 23.765 rps. Semua run 0% gagal.

![Request per detik, median 7 run](benchmark/results/chart-rps.png?v=2)

Per run (run 1 sampai 7), skala sama untuk semua run:

![Request per detik per run](benchmark/results/chart-runs.png?v=2)

Go dan Rust berdekatan dan saling bergantian urutan antar run, jadi tidak ada
pemenang pasti di antara keduanya. Rentang PHP 194 sampai 381 rps.

Build pertama tanpa cache: PHP 7,89 s, Go 64,41 s, Rust 332,26 s. Build dengan
cache: 4,14 s, 0,21 s, 0,19 s. Build diukur di host, bukan di Docker.

Detail spesifikasi dan cara ulang ada di `benchmark/README.md`.

## Keluaran

- Grafik median: `benchmark/results/chart-rps.png`
- Grafik per run (1 sampai 7): `benchmark/results/chart-runs.png`
