# KANTINKU

KANTINKU adalah aplikasi kasir kantin sekolah dengan empat halaman sesuai Modul 2 LKS Web Technology. Aplikasi menggunakan satu peran, yaitu kasir.

## Arsitektur

| Bagian | Tanggung jawab |
| --- | --- |
| `frontend/` | React dan Vite untuk tampilan, React Router untuk navigasi, dan Axios untuk request API. Empat halaman mengikuti desain dan logo Base Template. |
| `backend/` | Laravel 12 untuk API JSON, Sanctum untuk Bearer token, serta validasi dan pemrosesan transaksi. |
| `backend/database/` | Migration MySQL 8 untuk skema modul, foreign key, penyimpanan token Sanctum, dan seeder demo. |
| `Base Template/` | Referensi tampilan HTML dan React. |

Alur request berjalan dari **React → Axios → API Laravel → MySQL**. Vite meneruskan `/api` ke Laravel saat pengembangan. Setelah login, Axios menambahkan Bearer token dari penyimpanan sesi tab. Laravel memverifikasi token dan membatasi riwayat serta detail invoice ke kasir pemiliknya. Token berlaku 12 jam dan dicabut saat logout.

Stok terkini dihitung dari jumlah pergerakan pada tabel `stock`. Stok masuk menambah saldo dan penjualan mencatat nilai negatif. Saat checkout, Laravel mengunci baris produk, membaca harga serta saldo terkini, lalu menyimpan invoice, detail dan pergerakan stok dalam satu transaksi database. `request_id` mencegah transaksi rangkap saat permintaan pembayaran yang sama dikirim ulang.

Diskon berupa nominal Rupiah per transaksi. Pembayaran QRIS dicatat sebagai metode pembayaran manual dengan nominal sama dengan total bayar. Struk bisa dicetak dari dialog transaksi atau dari detail riwayat. Waktu aplikasi menggunakan WIB.

## Menjalankan secara lokal

Panduan lengkap langkah pertama, konfigurasi URL, dan troubleshooting tersedia di [README backend](backend/README.md) dan [README frontend](frontend/README.md).

Siapkan PHP 8.2+ dengan ekstensi PDO MySQL, Composer, Node.js 22.12+ atau 24, dan MySQL 8. Buat database kosong bernama `kantinku` jika belum tersedia.

**Terminal backend**

```powershell
cd backend
composer install
if (-not (Test-Path .env)) {
    Copy-Item .env.example .env
    php artisan key:generate
}
php artisan migrate --seed
php artisan serve
```

Jalankan `key:generate` saat pertama kali menyiapkan `.env`. Sesuaikan variabel `DB_*` di `backend/.env` dengan instalasi MySQL setempat sebelum menjalankan migration. File `._db_kantinku.sql` dan `._ERD.png` dalam `__MACOSX` berisi metadata AppleDouble. Schema dibuat dari ERD di modul melalui migration Laravel.

**Terminal frontend**

```powershell
cd frontend
npm ci
npm run dev
```

Buka URL yang dicetak Vite, biasanya `http://localhost:5173`. Seeder lokal menyiapkan akun `kasir` dengan kata sandi `password`, tiga kategori, dan tujuh produk dengan stok awal. Menjalankan ulang seeder mempertahankan produk dan stok yang sudah ada.

Frontend memakai `/api` secara default. Jika port Laravel berbeda saat pengembangan, salin `frontend/.env.example` ke `frontend/.env.local`, lalu ubah `KANTINKU_API_PROXY`. Untuk deployment, gunakan server yang meneruskan `/api` ke Laravel dan mengarahkan URL halaman React ke `index.html`. Alternatifnya, isi `VITE_API_BASE_URL` dengan URL API sebelum build dan atur origin yang diizinkan pada Laravel.

## API

Semua endpoint di bawah memakai prefix `/api`. `POST /login` menerima `username` dan `password`. Endpoint lainnya memakai `Authorization: Bearer <token>`.

| Method | Path | Penggunaan |
| --- | --- | --- |
| GET | `/me` | Profil kasir aktif |
| POST | `/logout` | Cabut token aktif |
| GET | `/categories` | Daftar kategori |
| GET | `/products` | Daftar produk, dengan filter opsional `category_id` dan `search` |
| GET | `/stock` | Produk dan stok terkini |
| POST | `/stock` | Catat `product_id`, `stock`, dan `date` opsional |
| POST | `/transactions` | Simpan item `product_id` dan `qty`, diskon, nominal bayar, serta metode. `request_id` opsional untuk mengulang permintaan yang sama. |
| GET | `/transactions` | Riwayat dengan `date` atau `start_date`, `end_date`, dan `page` |
| GET | `/transactions/{id}` | Detail invoice dan item |

## Verifikasi

- Backend menggunakan `php artisan test` dengan SQLite in-memory, sehingga pengujian memakai database tersendiri.
- Frontend menggunakan `npm run lint` dan `npm run build`.
