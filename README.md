# FlipPlay — Web Streaming & Reading Platform

## Deskripsi Proyek

**FlipPlay** adalah aplikasi web platform katalog anime, manga, manhwa, dan light novel yang dibangun dengan arsitektur terpisah antara backend REST API dan frontend modern. Proyek ini mengimplementasikan autentikasi berbasis JSON Web Token (JWT), kontrol akses berbasis peran (**Role-Based Access Control / RBAC**), manajemen koleksi pribadi pengguna, **Creator Studio** yang memungkinkan kreator mengelola konten beserta unggahan gambar thumbnail/cover, serta **Riwayat Kunjungan Media**.

### Fitur Baru (Development Challenge — Riwayat Kunjungan Media)
- **Pencatatan Kunjungan Otomatis**: Ketika pengguna yang terautentikasi membuka halaman detail media (`media-detail.html`), sistem otomatis mencatat kunjungan ke backend (`POST /api/history`) menggunakan timestamp server (`visited_at`) tanpa perlu aksi manual.
- **Melihat Riwayat Kunjungan**: Pengguna dapat melihat daftar media yang pernah dikunjungi beserta waktu kunjungan terakhirnya pada halaman `history.html` (`GET /api/history`). Setiap media hanya muncul satu kali berdasarkan waktu kunjungan terakhir dan diurutkan di backend dari terbaru ke terlama; kunjungan ulang otomatis memperbarui timestamp dan memindahkan media ke urutan teratas.
- **Menghapus Riwayat Kunjungan**: Pengguna dapat menghapus media tertentu dari daftar riwayat (`DELETE /api/history/{media}`) maupun menghapus seluruh riwayat miliknya (`DELETE /api/history`), dengan pembatasan akses sehingga pengguna hanya dapat melihat dan menghapus riwayat miliknya sendiri.

---

## Status Implementasi & Kendala

- **Fitur yang Sudah Selesai**:
  - Tabel database `visit_histories` dengan foreign key ke `users` dan `media`, constraint unik `(user_id, media_id)`, serta migrasi berhasil dijalankan.
  - Endpoint REST API riwayat kunjungan (`GET /api/history`, `POST /api/history`, `DELETE /api/history/{media}`, `DELETE /api/history`) dengan autentikasi JWT (`auth:api`), pengurutan dan deduplikasi di backend, serta penentuan timestamp otomatis oleh backend.
  - Halaman frontend `media-detail.html` (pencatatan kunjungan otomatis saat detail media dimuat) dan `history.html` (daftar riwayat, waktu kunjungan terakhir, dan hapus riwayat), terintegrasi dengan navbar dan kartu media di `vibe-grid.html` serta `collection.html`.
  - Pengujian end-to-end API (simulasi Postman terhadap server Laravel dan database MySQL) telah berjalan dan memverifikasi seluruh aturan bisnis serta pembatasan akses.
- **Bagian yang Belum Selesai / Kendala**:
  - **Pengujian Otomatis PHPUnit (`tests/Feature/VisitHistoryTest.php`)**: Berkas pengujian fitur sudah dibuat, namun belum dapat dijalankan di lingkungan PHP CLI lokal karena ekstensi `pdo_sqlite` belum aktif (konfigurasi default `phpunit.xml` menggunakan `sqlite :memory:`).

---

## Teknologi yang Digunakan

- **Backend**: Laravel 13, PHP 8.3+, `php-open-source-saver/jwt-auth` (JWT Authentication)
- **Database**: SQLite (default) / MySQL
- **Frontend**: HTML5, Vanilla JavaScript (ES6+), Tailwind CSS v4 (`@tailwindcss/cli`)
- **API Testing**: Postman Collection (`postman/FlipPlay_API.postman_collection.json`)

---

## Akun Demo

Akun berikut otomatis dibuat saat menjalankan `php artisan migrate --seed`:

| Role | Email | Password | Keterangan |
| :--- | :--- | :--- | :--- |
| `creator` | `creator@flipplay.com` | `password123` | Dapat mengakses Creator Studio (CRUD & upload cover) |
| `creator` | `creator2@flipplay.com` | `password123` | Creator kedua (untuk uji kepemilikan konten / 403) |
| `user` | `user@flipplay.com` | `password123` | User biasa (tidak memiliki akses Creator Studio) |

---

## Cara Instalasi & Menjalankan

### 1. Menjalankan Backend (Laravel API)

```bash
# 1. Install dependencies PHP
composer install

# 2. Salin file environment dan sesuaikan konfigurasi database
cp .env.example .env

# 3. Generate application key & JWT secret
php artisan key:generate
php artisan jwt:secret

# 4. Jalankan migrasi & seeder akun demo
php artisan migrate --seed

# 5. Buat symbolic link storage agar file upload dapat diakses via URL
php artisan storage:link

# 6. Jalankan server backend
php artisan serve
```

Backend akan berjalan di `http://127.0.0.1:8000` (atau `http://localhost:8000`).

### 2. Menjalankan Frontend

1. Pastikan base URL API di `frontend/js/config.js` mengarah ke server backend:
   ```js
   const API_BASE_URL = 'http://127.0.0.1:8000/api';
   ```
2. Pastikan `config/cors.php` mengizinkan origin frontend yang digunakan (default: `http://127.0.0.1:5500` dan `http://localhost:5500`).
3. Jika mengubah styling Tailwind CSS:
   ```bash
   cd frontend
   npm install
   npx tailwindcss -i ./css/input.css -o ./css/output.css
   ```
4. Buka folder `frontend/` menggunakan **VS Code Live Server** (port `5500`) dan akses `http://127.0.0.1:5500/index.html` atau `http://127.0.0.1:5500/vibe-grid.html`.

---

## Daftar Fitur & Cara Penggunaan

### 1. Autentikasi JWT & Manajemen Sesi
- **Fitur**: Registrasi akun baru (`POST /api/auth/register`), login dengan pengembalian `access_token` JWT (`POST /api/auth/login`), melihat profil aktif (`GET /api/auth/me`), serta logout dengan blacklist token (`POST /api/auth/logout`).
- **Cara Penggunaan**:
  1. Buka `register.html` untuk mendaftarkan akun baru (akun yang dibuat melalui registrasi otomatis memiliki role `user`).
  2. Buka `login.html` lalu masuk menggunakan akun yang sudah didaftarkan atau menggunakan salah satu **Akun Demo** di atas.
  3. Token JWT akan tersimpan otomatis di browser dan digunakan pada setiap request API yang memerlukan autentikasi. Klik tombol **Logout** pada navbar untuk mengakhiri sesi.

### 2. Role-Based Access Control (RBAC) & Route Guard
- **Fitur**: Pembatasan akses berdasarkan role (`user` dan `creator`) baik di backend melalui `RoleMiddleware` maupun di frontend melalui pengaturan navbar dan route guard halaman.
- **Cara Penggunaan**:
  - Akun dengan role `user` hanya dapat mengakses katalog publik dan halaman **Koleksi Saya** (`collection.html`).
  - Akun dengan role `creator` mendapatkan menu tambahan **Creator Studio** (`creator-studio.html`) di navbar. Jika pengguna tanpa login atau ber-role `user` mencoba mengakses `creator-studio.html`, sistem akan menolak akses dan mengarahkan ke `login.html`.

### 3. Katalog Publik & Filter Vibe Grid (`vibe-grid.html`)
- **Fitur**: Menampilkan seluruh katalog media (`anime`, `manga`, `manhwa`, `light_novel`) beserta cover thumbnail, genre, tahun rilis, dan nama creator (`GET /api/media`). Dilengkapi filter tipe media, pencarian judul (`?search=`), dan filter **Aura/Mood** (*High Energy*, *Melancholy*, *Klasik (< 2015)*).
- **Cara Penggunaan**:
  1. Buka `index.html` lalu klik tombol menuju katalog, atau buka langsung `vibe-grid.html` (dapat diakses tanpa login).
  2. Gunakan tab tipe (`Semua`, `Anime`, `Manga`, `Manhwa`, `Light Novel`), kolom pencarian judul, atau tombol filter Aura untuk menyaring konten.

### 4. Koleksi Pribadi Pengguna (`collection.html`)
- **Fitur**: Menyimpan media favorit ke koleksi pribadi (`POST /api/collection`), menampilkan daftar koleksi (`GET /api/collection`), dan menghapus item dari koleksi (`DELETE /api/collection/{media}`).
- **Cara Penggunaan**:
  1. Login terlebih dahulu sebagai `user` atau `creator`.
  2. Pada halaman `vibe-grid.html`, klik tombol tambah/simpan ke koleksi pada kartu media yang diinginkan.
  3. Buka halaman **Koleksi** (`collection.html`) melalui navbar untuk melihat daftar media tersimpan atau klik **Hapus dari Koleksi** untuk menghapusnya.

### 5. Creator Studio — CRUD Konten & Upload Thumbnail (`creator-studio.html`)
- **Fitur**: Khusus role `creator`. Menampilkan daftar konten milik creator yang sedang login (`GET /api/creator/media`), menambah konten baru (`POST /api/creator/media`), mengedit konten (`PATCH /api/creator/media/{id}` / `POST` dengan `_method=PATCH`), dan menghapus konten beserta file thumbnail-nya (`DELETE /api/creator/media/{id}`). Dilengkapi validasi upload gambar (`jpg`, `jpeg`, `png`, `webp`, maks. 2 MB), pratinjau thumbnail, serta proteksi kepemilikan konten (`403 Forbidden` jika mengakses konten milik creator lain).
- **Cara Penggunaan**:
  1. Login menggunakan akun `creator` (misalnya `creator@flipplay.com`).
  2. Buka **Creator Studio** (`creator-studio.html`) dari navbar.
  3. **Tambah Konten**: Isi judul, pilih tipe, isi genre dan tahun (opsional), pilih file gambar thumbnail (opsional), lalu klik **Simpan Konten**.
  4. **Edit Konten**: Klik tombol **Edit** pada salah satu konten di daftar sebelah/bawah, ubah data atau ganti thumbnail, lalu klik **Perbarui Konten**.
  5. **Hapus Konten**: Klik tombol **Hapus** pada konten yang ingin dihapus.

---

## Struktur Folder Utama

```text
FlipPlay/
├── app/
│   ├── Http/
│   │   ├── Controllers/Api/   # AuthController, MediaController, CreatorMediaController, UserCollectionController
│   │   ├── Middleware/        # RoleMiddleware (RBAC)
│   │   ├── Requests/          # FormRequest validasi
│   │   └── Resources/         # MediaResource, UserResource
│   └── Models/                # User, Media
├── config/cors.php            # Konfigurasi CORS
├── database/seeders/          # DatabaseSeeder (akun demo & konten awal)
├── frontend/
│   ├── index.html             # Landing page FlipPlay
│   ├── vibe-grid.html         # Halaman katalog utama (GET /api/media + filter & koleksi)
│   ├── login.html             # Halaman login
│   ├── register.html          # Halaman registrasi akun baru
│   ├── collection.html        # Halaman koleksi pribadi user
│   ├── creator-studio.html    # Halaman Creator Studio (khusus role creator)
│   ├── css/                   # input.css & output.css (Tailwind v4)
│   └── js/
│       ├── config.js          # Konfigurasi terpusat API_BASE_URL
│       ├── api.js             # Wrapper terpusat apiFetch, auth helper, & navbar RBAC
│       ├── vibe-grid.js       # Logika halaman Vibe Grid
│       ├── login.js
│       ├── register.js
│       ├── collection.js
│       └── creator-studio.js
├── postman/
│   └── FlipPlay_API.postman_collection.json
├── routes/api.php             # Definisi endpoint REST API
├── .env.example
└── README.md
```

---

## Dokumentasi Endpoint API

Base URL: `http://127.0.0.1:8000/api`

| Method | Endpoint | Auth | Role | Deskripsi |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Tidak | Public | Mendaftarkan akun baru (role otomatis `user`) |
| `POST` | `/api/auth/login` | Tidak | Public | Login dan mengembalikan JWT `access_token` + data user |
| `GET` | `/api/auth/me` | Ya (Bearer) | `user`, `creator` | Mengambil profil pengguna yang sedang login |
| `POST` | `/api/auth/logout` | Ya (Bearer) | `user`, `creator` | Mengakhiri sesi login (blacklist token JWT) |
| `GET` | `/api/media` | Tidak | Public | Menampilkan daftar semua konten FlipPlay (mendukung `?search=`) |
| `GET` | `/api/media/{id}` | Tidak | Public | Menampilkan detail satu konten berdasarkan ID |
| `GET` | `/api/collection` | Ya (Bearer) | `user`, `creator` | Menampilkan daftar koleksi media milik pengguna aktif |
| `POST` | `/api/collection` | Ya (Bearer) | `user`, `creator` | Menambahkan media ke koleksi pengguna (`media_id`) |
| `DELETE` | `/api/collection/{media}` | Ya (Bearer) | `user`, `creator` | Menghapus media dari koleksi pengguna |
| `GET` | `/api/creator/media` | Ya (Bearer) | `creator` | Menampilkan daftar konten milik creator yang login |
| `POST` | `/api/creator/media` | Ya (Bearer) | `creator` | Menambah konten baru beserta upload `thumbnail` (`multipart/form-data`) |
| `GET` | `/api/creator/media/{id}` | Ya (Bearer) | `creator` (pemilik) | Mengambil detail konten milik creator |
| `PATCH` | `/api/creator/media/{id}` | Ya (Bearer) | `creator` (pemilik) | Memperbarui konten (mendukung `POST` + `_method=PATCH` untuk upload file) |
| `DELETE` | `/api/creator/media/{id}` | Ya (Bearer) | `creator` (pemilik) | Menghapus konten milik creator beserta file thumbnail-nya |
| `GET` | `/api/history` | Ya (Bearer) | `user`, `creator` | Mengambil riwayat kunjungan media milik pengguna aktif (terbaru ke terlama, tanpa duplikasi) |
| `POST` | `/api/history` | Ya (Bearer) | `user`, `creator` | Mencatat atau memperbarui kunjungan media (`media_id`) dengan timestamp backend |
| `DELETE` | `/api/history/{media}` | Ya (Bearer) | `user`, `creator` | Menghapus media tertentu dari riwayat kunjungan milik pengguna aktif |
| `DELETE` | `/api/history` | Ya (Bearer) | `user`, `creator` | Menghapus seluruh riwayat kunjungan milik pengguna aktif |
