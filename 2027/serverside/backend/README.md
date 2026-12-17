# KANTINKU Backend

Laravel 12 menyediakan REST API untuk login, katalog produk, stok, dan transaksi. Sanctum menerbitkan Bearer token saat kasir login. Database aplikasi menggunakan MySQL 8.

## Menjalankan pertama kali

Siapkan PHP 8.2 atau lebih baru, Composer, ekstensi `pdo_mysql`, dan MySQL 8 yang sedang berjalan. Jalankan perintah berikut di PowerShell dari folder utama proyek.

```powershell
cd backend
composer install
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

Buat database kosong bernama `kantinku` di phpMyAdmin. Dari tab SQL, kamu juga bisa menjalankan perintah berikut.

```sql
CREATE DATABASE IF NOT EXISTS kantinku CHARACTER SET utf8mb4;
```

Buka `backend/.env` dan sesuaikan pengaturan dengan MySQL lokal. Contoh ini menggunakan MySQL pada port 3306 dan akun lokal `root` tanpa kata sandi.

```dotenv
APP_ENV=local
APP_URL=http://127.0.0.1:8000
APP_TIMEZONE=Asia/Jakarta

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=kantinku
DB_USERNAME=root
DB_PASSWORD=
```

Jika `APP_KEY` masih kosong, buat kuncinya sekali. Setelah itu jalankan migration, isi data demo, dan nyalakan server.

```powershell
php artisan key:generate
php artisan migrate --seed
php artisan serve --host=127.0.0.1 --port=8000
```

Migration Laravel membuat tabel berdasarkan ERD modul. File `._db_kantinku.sql` di folder `__MACOSX` berisi metadata AppleDouble, jadi langkah di atas sudah mencakup pembuatan struktur database.

Seeder lokal menyiapkan akun **`kasir`** dengan kata sandi **`password`**, tiga kategori, dan tujuh produk dengan stok awal. Seeder mempertahankan kata sandi jika akun tersebut sudah ada. Pada pemakaian berikutnya, jalankan kembali `php artisan serve --host=127.0.0.1 --port=8000` dari folder `backend`. Jalankan `php artisan migrate` setelah ada migration baru.

## Pengaturan URL dan port

| Alamat atau pengaturan | Fungsi |
| --- | --- |
| `http://127.0.0.1:8000` | Alamat server Laravel saat pengembangan. |
| `http://127.0.0.1:8000/api` | URL dasar REST API. Contoh endpoint login adalah `POST /api/login`. |
| `APP_URL` di `backend/.env` | URL yang digunakan Laravel saat membuat URL aplikasi. Host dan port server lokal ditentukan saat menjalankan `php artisan serve`. |
| `DB_HOST` dan `DB_PORT` | Alamat dan port MySQL. Default di proyek ini adalah `127.0.0.1:3306`. |

Jika port 8000 dipakai aplikasi lain, jalankan backend di 8001.

```powershell
php artisan serve --host=127.0.0.1 --port=8001
```

Ubah `APP_URL` menjadi `http://127.0.0.1:8001` dan set `KANTINKU_API_PROXY=http://127.0.0.1:8001` di `frontend/.env.local`. Restart Vite setelah mengubah pengaturan proxy. Gunakan port yang tercetak di terminal Laravel saat server mulai berjalan. Lihat [panduan frontend](../frontend/README.md).

## Cek backend dari PowerShell

Buka terminal kedua agar server tetap berjalan. Sesuaikan URL berikut jika memakai port lain.

```powershell
$api = 'http://127.0.0.1:8000/api'
$credentials = @{ username = 'kasir'; password = 'password' } | ConvertTo-Json
$login = Invoke-RestMethod "$api/login" -Method Post -ContentType 'application/json' -Body $credentials
$headers = @{ Authorization = "Bearer $($login.token)"; Accept = 'application/json' }
Invoke-RestMethod "$api/me" -Headers $headers
Invoke-RestMethod "$api/logout" -Method Post -Headers $headers
```

`GET /api/me` menampilkan profil kasir jika Bearer token masih aktif. Respons `401 Unauthorized` berarti API terjangkau dan request memerlukan token yang valid. Daftar endpoint ada di [README proyek](../README.md#api).

| Gejala | Yang perlu diperiksa |
| --- | --- |
| `could not find driver` | Aktifkan `pdo_mysql` pada instalasi PHP terminal. Jalankan `php --ini` untuk melihat lokasi konfigurasinya. |
| `Unknown database` atau `Access denied` | Pastikan database sudah dibuat dan `DB_DATABASE`, `DB_USERNAME`, serta `DB_PASSWORD` sesuai konfigurasi MySQL. |
| Perubahan `.env` belum terbaca | Jalankan `php artisan config:clear`, lalu mulai ulang backend. |
| Akun demo gagal masuk | Periksa `APP_ENV=local` dan jalankan `php artisan db:seed` setelah migration. |

Untuk pengujian backend, jalankan `php artisan test`. Suite tes memakai SQLite in-memory dan memerlukan ekstensi `pdo_sqlite`.
