# Kedai Tong Djajakarta

Website menu Kedai Tong Djajakarta menggunakan HTML, CSS, dan JavaScript untuk frontend, serta Laravel dan MySQL untuk API dan penyimpanan data.

## Persiapan

Pastikan aplikasi berikut sudah tersedia:

- Git
- PHP 8.2 atau lebih baru
- Composer
- MySQL atau MariaDB (misalnya melalui XAMPP)

Periksa versi PHP yang digunakan di terminal:

```powershell
php -v
```

Pastikan versi yang tampil adalah PHP 8.2 atau lebih baru. Laravel berada di folder `backend`, jadi perintah Composer dan Artisan untuk backend harus dijalankan dari folder tersebut.

## 1. Clone project

```powershell
git clone https://github.com/dimasguntur152/web_teori.git
cd web_teori
```

Jika repository GitHub dibuat private, pastikan akun Anda sudah diberi akses.

## 2. Buat database MySQL

Jalankan MySQL, lalu buat database baru melalui phpMyAdmin atau MySQL. Contoh nama database:

```text
web_kedai_tong_djajakarta
```

## 3. Pasang dan atur backend Laravel

Buka terminal dari folder utama project, lalu jalankan:

```powershell
cd backend
composer install
Copy-Item .env.example .env
```

Buka file `backend/.env`, lalu atur koneksi database agar sesuai dengan MySQL di komputer Anda:

```dotenv
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=web_kedai_tong_djajakarta
DB_USERNAME=root
DB_PASSWORD=
```

Ganti nama database, username, dan password jika pengaturan MySQL Anda berbeda. Jangan mengunggah file `.env` ke GitHub karena file itu berisi pengaturan lokal.

Setelah menyimpan `.env`, jalankan:

```powershell
php artisan key:generate
php artisan migrate
php artisan db:seed --class=MenuSeeder
php artisan storage:link
```

Perintah tersebut membuat tabel database, mengisi menu dari file `menu.json`, dan menyiapkan penyimpanan gambar yang diunggah.

## 4. Jalankan backend

Biarkan terminal pertama tetap terbuka:

```powershell
php artisan serve --host=127.0.0.1 --port=8000
```

API menu tersedia di:

```text
http://127.0.0.1:8000/api/menus
```

## 5. Jalankan website frontend

Buka terminal kedua dari folder utama project `web_teori` (bukan folder `backend`), lalu jalankan:

```powershell
php -S localhost:8001
```

Buka alamat ini di browser:

```text
http://localhost:8001
```

Gunakan alamat tersebut persis seperti tertulis. Frontend meminta API Laravel di port `8000`, dan konfigurasi CORS saat ini mengizinkan frontend dari `http://localhost:8001`.

## Menghentikan server

Untuk menghentikan masing-masing server, pilih terminalnya lalu tekan `Ctrl+C`.

## Catatan

- Jalankan backend dan frontend di **dua terminal terpisah**. Website tidak akan berfungsi lengkap jika hanya salah satunya yang berjalan.
- Jika koneksi database gagal, pastikan MySQL sedang berjalan dan nilai `DB_*` di `backend/.env` sudah benar.
- Jika gambar hasil upload tidak tampil, jalankan kembali `php artisan storage:link` dari folder `backend`.
- Login admin saat ini masih berupa simulasi dan belum memverifikasi akun di server. Jangan mengandalkannya sebagai perlindungan untuk website publik.
- API PHP lama di folder `api` bukan API yang dipakai frontend saat ini. Perintah Laravel tetap dijalankan dari folder `backend`.
- `npm install` tidak diperlukan untuk menjalankan website. Jika mengubah `src/main.css`, jalankan perintah berikut dari folder utama untuk membangun ulang stylesheet:

  ```powershell
  npm install
  npm run build:css
  ```
