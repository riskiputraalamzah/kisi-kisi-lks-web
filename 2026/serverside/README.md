# LKS 2026 — Society Vaccination Platform

Proyek ini mengikuti alur registrasi Society, permintaan konsultasi dan vaksinasi, lalu persetujuan dan pencatatan vaksinasi oleh Officer. Tampilan React dibuat dari awal mengikuti contoh di PDF soal.

## Struktur

| Folder | Isi |
| --- | --- |
| `frontend/src/pages` | Halaman Login, Register, Dashboard Society, Request Consultation, dan Officer Dashboard |
| `frontend/src/api` | Klien Axios dan hook untuk memuat data dari Laravel |
| `backend/routes/api.php` | Daftar endpoint dan akses menurut peran |
| `backend/app/Http` | Validasi input, controller, pemeriksaan peran, dan keluaran JSON |
| `backend/app/Services/VaccinationService.php` | Aturan dosis dan perubahan status |
| `backend/app/Models` | Model serta relasi antar tabel |

```text
Halaman React → Axios → Route API → Middleware Sanctum dan peran
                                         ↓
                        Controller → Validasi dan aturan vaksinasi
                                         ↓
                       JSON ← Resource ← Model Eloquent ↔ Database
```

## Menjalankan di Windows

Gunakan PHP 8.4 dengan PDO SQLite, Composer, dan Node.js 22.12+ atau 24. Pada checkout ini `.env` lokal sudah disiapkan di kedua aplikasi. Untuk checkout baru, jalankan perintah berikut dari folder `serverside`.

**Backend**

```powershell
cd backend
composer install
if (!(Test-Path .env)) { Copy-Item .env.example .env }
php artisan key:generate
if (!(Test-Path database/database.sqlite)) { New-Item -ItemType File database/database.sqlite }
php artisan migrate --seed
php artisan serve --host=127.0.0.1 --port=8000
```

**Frontend** di terminal kedua

```powershell
cd frontend
if (!(Test-Path .env)) { Copy-Item .env.example .env }
npm ci
npm run dev -- --host 127.0.0.1 --port 5173
```

Buka [Vaccination Platform](http://127.0.0.1:5173). Daftarkan akun Society memakai ID Card Number 8 digit sesuai ERD. Seeder menyiapkan akun Officer khusus lingkungan `local` dan `testing`.

| Akun demo | Nilai |
| --- | --- |
| Username Officer | `officer` |
| Password Officer | `Officer123!` |

## Koneksi dan login

`frontend/.env` berisi `VITE_API_BASE_URL=http://127.0.0.1:8000/api`. Axios mengakses Laravel langsung. Backend mengizinkan origin frontend melalui `FRONTEND_URL=http://127.0.0.1:5173` dan mengenali sesi SPA dari `SANCTUM_STATEFUL_DOMAINS=127.0.0.1:5173`. Gunakan hostname yang sama pada browser dan URL API agar cookie sesi bisa digunakan. Setelah mengubah `.env`, mulai ulang aplikasi yang bersangkutan.

1. Axios memanggil `/sanctum/csrf-cookie` sebelum login. Laravel menyimpan sesi dalam cookie HttpOnly dan Axios mengirim header XSRF pada permintaan yang memerlukan perlindungan CSRF.
2. `POST /api/login` memeriksa ID kartu atau username dan password. React membaca hasil `GET /api/me` saat halaman dimuat ulang dan membuka dashboard berdasarkan peran.
3. Laravel memeriksa peran pada endpoint Society dan Officer. `POST /api/logout` mengakhiri sesi.

## Alur pengajuan

1. **Society** mengisi riwayat penyakit dan gejala jika ada, memilih dosis, lokasi, dan tanggal. Satu kali submit menyimpan dua record terhubung dalam satu transaksi, yaitu konsultasi dan pengajuan vaksinasi.
2. **Officer** membuka data konsultasi dengan mengeklik nama pemohon di tabel. **Approve** membuat pengajuan menjadi `approved` dan konsultasi menjadi `accepted`. **Vaccinated** menyimpan tanggal vaksinasi aktual dan tersedia sejak tanggal jadwal.
3. **Society** melihat status terbaru dari API. Dosis kedua dapat diajukan setelah dosis pertama tercatat selesai, dengan jadwal minimal 30 hari setelah tanggal vaksinasi aktual dosis pertama. Kombinasi Society dan dosis bersifat unik di database.

Tabel `users` memusatkan login dan password yang di-hash. Profil Society dan Officer terhubung melalui `societies` dan `medicals`. Sesuai alur soal, persetujuan dilakukan oleh Officer. Relasi data dokter dan produk vaksin tersedia pada skema, sementara tahap ini hanya meminta Officer mencatat persetujuan dan status vaksinasi.

## Verifikasi

- Backend menjalankan `php artisan test` dengan SQLite in-memory untuk pengujian aturan API.
- Frontend menjalankan `npm run lint` dan `npm run build`.
