# Laravel PHP vs Go vs Rust — k6 benchmark video

## Intent
Buat konten MP4 yang membandingkan tiga implementasi Laravel (PHP, Go, Rust) dengan
benchmark nyata, bukan angka yang dikutip dari blog orang lain. Penonton developer
harus bisa melihat metodenya dan angkanya, lalu memutuskan sendiri.

## Approaches
1. **Clone tiga repo resmi + endpoint identik + k6 lokal (dipilih).** Tiap stack
   menjalankan `GET /benchmark` yang mengembalikan JSON sama. k6 dipakai dengan
   profil beban identik secara berurutan supaya tidak saling memakan CPU. Angka
   asli hasil run dipakai grafiknya.
2. Server stdlib minimal di tiga bahasa — ditolak: itu bukan Laravel, jadi tidak
   menjawab pertanyaan video.
3. Memakai angka benchmark yang sudah dipublikasikan — ditolak: user meminta
   benchmark dibuat, dan angka pihak ketiga tidak bisa diverifikasi di sini.

## Constraints / keputusan (call saya, karena sesi berjalan tanpa tanya)
- Letak: `Laravel-Benchmark/{repos,benchmark,video,.tools}` di root workspace.
- Repo: `laravel/laravel` (PHP), `laravel/go`, `laravel/rust`; shallow clone.
- Toolchain: k6 2.4.0 dan Go 1.27.4 dipasang lokal di `.tools/` (tidak ada di PATH).
- Endpoint: `GET /benchmark` → JSON pendek, tanpa database.
- Profil k6: 12 VU, 12 detik, 3 kali per stack, ambil median request/detik dan p95.
- Video: 1920×1080, 30 fps, gaya editorial-zine kanal (template `templates/editorial-zine-video`),
  tanpa voice-over (tidak diminta), BGM + SFX dari mesin audio template.
- Grafik dianimasikan dari angka hasil benchmark, bukan data contoh.

## Anti-goals
- Tidak mengklaim ini benchmark produksi atau perbandingan adil lintas runtime.
- Tidak mengubah repo di luar `Laravel-Benchmark/`.
- Tidak mempublikasikan atau mendorong ke remote mana pun.
