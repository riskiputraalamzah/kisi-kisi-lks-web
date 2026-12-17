# KANTINKU Frontend

React dan Vite menjalankan halaman Login, Kasir POS, Produk & Stok, serta Riwayat Pembayaran. React Router mengatur perpindahan halaman, dan Axios mengirim request ke API Laravel dengan Bearer token dari sesi kasir.

## Menjalankan pertama kali

Siapkan Node.js 22.12+ atau 24 LTS dan npm. Jalankan backend di terminal pertama sesuai [panduan backend](../backend/README.md). Di terminal kedua, jalankan perintah berikut dari folder utama proyek.

```powershell
cd frontend
npm ci
npm run dev
```

Buka alamat yang tercetak di terminal Vite, biasanya [http://localhost:5173](http://localhost:5173). Jika backend memakai `http://127.0.0.1:8000`, pengaturan bawaan sudah cukup. Setelah backend menjalankan seeder pertama kali, masuk dengan akun **`kasir`** dan kata sandi **`password`**.

Untuk pemakaian berikutnya, cukup jalankan `npm run dev` dari folder `frontend` dan pastikan backend juga berjalan. Jalankan `npm ci` lagi jika dependensi di `package-lock.json` berubah.

## Pengaturan URL

Pada konfigurasi lokal bawaan, browser mengirim request ke origin Vite. Misalnya, `http://localhost:5173/api/me` diteruskan oleh proxy Vite ke `http://127.0.0.1:8000/api/me`.

| Pengaturan | Default | Fungsi |
| --- | --- | --- |
| Alamat frontend | `http://localhost:5173` | URL yang dibuka kasir di browser. Gunakan alamat yang dicetak Vite jika port berubah. |
| `KANTINKU_API_PROXY` | `http://127.0.0.1:8000` | Alamat Laravel yang dituju proxy Vite. Isi dengan host dan port backend saja. |
| `VITE_API_BASE_URL` | `/api` | URL dasar yang dipakai Axios. Nilai `/api` menggunakan origin halaman frontend. |

### Jika port backend berubah

Jika Laravel berjalan di port 8001, buat `frontend/.env.local` dari contoh. Jalankan perintah berikut dari folder `frontend`.

```powershell
if (-not (Test-Path .env.local)) { Copy-Item .env.example .env.local }
```

Isi `frontend/.env.local` dengan pengaturan berikut, lalu hentikan dan jalankan ulang `npm run dev`.

```dotenv
KANTINKU_API_PROXY=http://127.0.0.1:8001
VITE_API_BASE_URL=/api
```

### Jika port frontend berubah

Untuk memilih port 5174, jalankan `npm run dev -- --port 5174` lalu buka alamat yang tercetak. Jika backend masih di port 8000, proxy tetap memakai alamat bawaan. Untuk koneksi langsung ke API dari origin yang berbeda, origin frontend mencakup protokol, nama host, dan port.

## Build dan pengaturan URL saat deployment

```powershell
npm run lint
npm run build
```

Hasil build tersedia di `frontend/dist/`. Jika frontend dan API diakses melalui domain yang sama, pertahankan `VITE_API_BASE_URL=/api`. Konfigurasikan web server untuk meneruskan `/api/*` ke Laravel dan melayani `index.html` saat rute React seperti `/kasir` dibuka langsung.

Jika API memakai domain terpisah, set `VITE_API_BASE_URL=https://api.example.com/api` sebelum build. Browser akan menghubungi domain API secara langsung. Pastikan CORS Laravel mengizinkan origin frontend. Jalankan ulang build setiap kali `VITE_API_BASE_URL` berubah karena nilainya ikut dimasukkan ke hasil build.

## Jika frontend gagal terhubung

| Gejala | Yang perlu diperiksa |
| --- | --- |
| API tidak dapat dihubungi atau proxy melaporkan `ECONNREFUSED` | Pastikan Laravel berjalan dan `KANTINKU_API_PROXY` cocok dengan URL di terminal backend. |
| `/api/me` mengembalikan `401` sebelum login | API sudah terjangkau. Masuk sebagai kasir agar Axios menyertakan Bearer token. |
| Browser menampilkan error CORS dengan URL API absolut | Periksa origin frontend yang diizinkan oleh Laravel. Pada setup lokal di mesin yang sama, `VITE_API_BASE_URL=/api` memakai proxy Vite. |
| Refresh rute seperti `/stok` menghasilkan `404` setelah deploy | Atur fallback web server ke `index.html` untuk rute frontend. |
