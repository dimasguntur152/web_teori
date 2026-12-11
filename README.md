# Kedai Tong Djajakarta

## Menjalankan website dan API

API menu PHP membaca data dari `menu.json`; database tidak diperlukan. Pastikan PHP 8.1+ dan Composer tersedia, lalu jalankan dari direktori proyek:

```powershell
composer install
php -S 127.0.0.1:8000
```

Buka `http://127.0.0.1:8000` di browser. Endpoint `GET /api/menus.php` mengirim daftar menu dalam format JSON. Jangan membuka `index.html` langsung atau menggunakan Live Server saja karena keduanya tidak menjalankan endpoint PHP.

## Purwarupa admin

Klik ikon admin di halaman utama. Form login hanya untuk simulasi alur; isi username dan password apa saja untuk masuk ke dashboard. Pengelolaan menu—tambah, ubah, dan hapus—berjalan sementara di browser dan akan kembali ke data `menu.json` setelah halaman dimuat ulang.

Autentikasi sungguhan, penyimpanan permanen, dan upload ke server belum dibuat. Fitur tersebut dapat dikerjakan pada tahap backend.

## Build stylesheet

Jika mengubah `src/main.css`, perbarui CSS hasil build dengan:

```powershell
npm run build:css
```
