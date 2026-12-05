# Kedai Tong Djajakarta

## Menjalankan purwarupa

Buka `index.html` menggunakan Live Server. Situs ini masih berupa purwarupa UI tanpa backend.

## Purwarupa admin

Klik ikon admin di halaman utama. Form login hanya untuk simulasi alur; isi username dan password apa saja untuk masuk ke dashboard. Pengelolaan menu—tambah, ubah, dan hapus—berjalan sementara di browser dan akan kembali ke data `menu.json` setelah halaman dimuat ulang.

Autentikasi sungguhan, penyimpanan permanen, dan upload ke server belum dibuat. Fitur tersebut dapat dikerjakan pada tahap backend.

## Build stylesheet

Jika mengubah `src/main.css`, perbarui CSS hasil build dengan:

```powershell
npm run build:css
```
