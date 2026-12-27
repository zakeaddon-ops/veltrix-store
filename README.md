<p align="center"><img src="assets/banner.svg" alt="Veltrix Store" width="100%"></p>

<h1 align="center">Veltrix Store — Template Toko Online Satu Halaman</h1>

<p align="center"><strong>Katalog Produk, Keranjang, Checkout WhatsApp &amp; QRIS, Lengkap dengan Dashboard Admin</strong></p>

<p align="center">
  <img src="https://img.shields.io/badge/FRONTEND-HTML%20%2B%20CSS%20%2B%20JAVASCRIPT-18181b?style=flat-square" alt="Frontend: HTML, CSS, JavaScript">
  <img src="https://img.shields.io/badge/BACKEND-VERCEL%20SERVERLESS%20FUNCTIONS-27272a?style=flat-square" alt="Backend: Vercel Serverless Functions">
  <img src="https://img.shields.io/badge/DATABASE-UPSTASH%20REDIS-3f3f46?style=flat-square" alt="Database: Upstash Redis">
  <img src="https://img.shields.io/badge/PAYMENT-QRIS%20%2B%20WHATSAPP%20CHECKOUT-52525b?style=flat-square" alt="Payment: QRIS and WhatsApp Checkout">
  <img src="https://img.shields.io/badge/LICENSE-NOT%20FOR%20SALE-18181b?style=flat-square" alt="License: Not for sale">
  <img src="https://img.shields.io/badge/CREATOR-KHAI%20%28%40ZAKEADDON--OPS%29-27272a?style=flat-square" alt="Creator: Khai (@zakeaddon-ops)">
</p>

---

> [!IMPORTANT]
> **Penting**
>
> Katalog produk dan harga disimpan di server Upstash; keranjang dan favorit tetap berada di `localStorage` browser dan tidak otomatis tersinkron antarperangkat. Jangan pernah menaruh API key QRIS di `index.html`; simpan hanya di Environment Variables Vercel.

## Fitur

- Katalog produk dengan gambar, harga, stok, dan kategori yang tersimpan bersama di server.
- Pencarian produk dan filter kategori.
- Daftar produk favorit.
- Keranjang belanja dengan ringkasan pesanan.
- Checkout melalui WhatsApp.
- Pembayaran QRIS melalui API provider pilihan toko.
- Dashboard admin untuk mengelola toko.
- Pengelolaan produk dan stok.
- Ekspor data produk ke `products.json`.
- Pengaturan nama dan logo toko yang dibagikan ke semua pengunjung.
- Pilihan metode login admin: username/password, Google, dan/atau GitHub.
- Profil pelanggan dengan login Google atau email dan password.

## Menjalankan Website

Website menggunakan `index.html` dan Vercel Serverless Functions di folder `api/`. Deploy repository ke Vercel agar katalog bersama, endpoint konfigurasi, login admin, dan pembayaran dapat digunakan:

1. Import repository ini sebagai proyek baru di Vercel.
2. Buka **Project Settings → Environment Variables**.
3. Tambahkan variabel yang diperlukan seperti dijelaskan pada bagian [Environment Variables](#environment-variables). Upstash Redis diperlukan untuk menyimpan katalog produk bersama.
4. Deploy atau redeploy proyek.

### Login pelanggan dan admin

Login pelanggan di halaman **Profil** menggunakan Google atau email dan password. Saat mendaftar dengan email, nama pengguna disimpan sebagai nama profil. Halaman memuat SDK Supabase v2 dari jsDelivr, sehingga browser pengunjung perlu dapat mengakses CDN tersebut.

Untuk mengaktifkan login:

1. Buat proyek Supabase, aktifkan Email/Password, lalu atur `SUPABASE_URL` dan `SUPABASE_ANON_KEY` di Vercel.
2. Untuk Google, buat OAuth Client ID dan Client Secret di Google Cloud, lalu aktifkan provider Google di **Supabase → Authentication → Providers**.
3. Untuk GitHub admin, buat OAuth App GitHub dan isi Client ID/Secret di provider GitHub pada Supabase.
4. Tambahkan callback Supabase (`https://<project-ref>.supabase.co/auth/v1/callback`) ke konfigurasi OAuth provider. Atur Site URL dan daftar redirect Supabase ke URL website yang digunakan di Vercel.
5. Isi `ADMIN_EMAILS` dengan email pemilik/admin yang diizinkan menggunakan Google atau GitHub. Jangan masukkan alamat yang tidak berhak mengelola toko.
6. Setelah redeploy, login admin dengan username/password, lalu pilih metode login yang diinginkan pada bagian **Metode Login Admin** di dashboard.

Login admin username/password memakai `ADMIN_USERNAME` (default `admin`) dan `ADMIN_PASSWORD`. Pertahankan `ADMIN_PASSWORD` meskipun login password dinonaktifkan karena nilainya juga digunakan untuk menandatangani sesi admin. Setidaknya satu metode login harus tetap aktif. Provider Google/GitHub yang dipilih juga harus diaktifkan di Supabase. Email admin diverifikasi di server sebelum dashboard dibuka.

## Environment Variables

| Variabel | Kegunaan |
| --- | --- |
| `OWNER_WHATSAPP` | Nomor WhatsApp untuk chat dan menerima pesanan, gunakan format kode negara seperti `6281234567890`. |
| `ADMIN_USERNAME` | Username admin untuk login password. Default: `admin`. |
| `ADMIN_PASSWORD` | Sandi untuk membuka dashboard admin dan menandatangani sesi admin. |
| `ADMIN_EMAILS` | Daftar email admin yang diizinkan memakai login Google/GitHub, pisahkan dengan koma. |
| `UPSTASH_REDIS_REST_URL` | URL REST database Upstash Redis untuk menyimpan katalog, harga, stok, nama, dan logo toko agar dibagikan ke semua pengunjung. |
| `UPSTASH_REDIS_REST_TOKEN` | Token akses REST Upstash Redis. Simpan sebagai environment variable rahasia di Vercel; diperlukan untuk katalog bersama dan pengaturan toko. |
| `SITE_URL` | URL utama website untuk metadata tautan saat website dibagikan, misalnya `https://toko.example.com`. Gunakan URL HTTPS tanpa path. |
| `SUPABASE_URL` | URL proyek Supabase untuk login pelanggan dan OAuth admin. |
| `SUPABASE_ANON_KEY` | Publishable/anon key Supabase untuk aplikasi browser. Jangan pernah memasukkan service role key di website. |
| `QRIS_API_URL` | URL endpoint provider yang membuat transaksi pembayaran. |
| `QRIS_API_KEY` | API key provider QRIS. Variabel ini hanya digunakan di server. |
| `QRIS_AUTH_HEADER` | Opsional. Isi lengkap header `Authorization` jika provider tidak menggunakan format `Bearer`. Jika kosong, server menggunakan `Bearer <QRIS_API_KEY>`. |

### Konfigurasi QRIS

QRIS memerlukan `QRIS_API_URL` dan `QRIS_API_KEY`. Endpoint provider perlu menerima permintaan `POST` berupa JSON dengan jumlah transaksi, mata uang, referensi, deskripsi, dan data pelanggan. Format payload maupun autentikasi bisa berbeda antar-provider; sesuaikan URL dan `QRIS_AUTH_HEADER` dengan dokumentasi provider.

Harga dan stok QRIS dihitung ulang oleh server dari katalog di Upstash; nilai total yang dikirim browser tidak dipakai sebagai sumber harga. Server memeriksa stok saat checkout, tetapi pesanan tidak otomatis mengurangi stok karena status pembayaran provider tidak disinkronkan.

Contoh payload yang dikirim ke provider:

```json
{
  "amount": 100000,
  "currency": "IDR",
  "reference": "VELTRIX-...",
  "description": "Pembayaran Veltrix Store",
  "customer": {
    "name": "Nama Pembeli",
    "phone": "628...",
    "note": "Catatan pesanan"
  }
}
```

Respons provider sebaiknya menyediakan kode QR, URL gambar QR, atau URL pembayaran. Server mengenali beberapa nama properti umum seperti `qr_string`, `qr_code`, `qr_image_url`, `payment_url`, dan `url`. Nama properti khusus provider mungkin perlu disesuaikan pada `api/create-qris.js`.

### Pengaturan nama dan logo toko

Buat database **Upstash Redis** dari Vercel Marketplace. Tambahkan `UPSTASH_REDIS_REST_URL` dan `UPSTASH_REDIS_REST_TOKEN` ke Environment Variables proyek, lalu redeploy. Database ini menyimpan katalog produk, nama toko, logo, dan metode login admin agar dibagikan ke semua pengunjung. Gunakan bagian **Pengaturan Nama Toko & Logo** untuk mengganti nama/logo. Link logo harus berupa URL HTTPS yang dapat diakses publik. Sesi admin berakhir otomatis setelah delapan jam.

Jika katalog lama masih tersimpan di browser admin pada `localStorage`, masuk ke dashboard sekali setelah deploy dengan akun/browser tersebut. Katalog lama akan disalin ke server hanya jika katalog server belum pernah diinisialisasi. Jika katalog server sudah berisi data, katalog lama browser tidak digabung atau dihapus otomatis.

## Cara Menggunakan Toko

1. Buka situs dan pilih produk dari katalog. Gunakan pencarian atau kategori untuk menemukan produk.
2. Tambahkan produk ke keranjang, lalu isi nama, nomor WhatsApp, dan catatan pesanan.
3. Pilih metode pembayaran. QRIS akan membuat transaksi jika variabel QRIS sudah terpasang; jika belum, pesanan diteruskan melalui WhatsApp.
4. Untuk metode selain QRIS, checkout akan membuka WhatsApp dengan ringkasan pesanan.

## Dashboard Admin

1. Buka menu **Profil** pada navigasi, lalu pilih **Dashboard Admin** di bagian Area Pemilik Toko.
2. Masuk menggunakan metode yang aktif. Untuk username/password, gunakan `ADMIN_USERNAME` (atau `admin` jika tidak disetel) dan `ADMIN_PASSWORD`.
3. Tambahkan produk dan atur stok melalui formulir dashboard. Isi kolom link gambar dengan URL HTTPS yang dapat dibuka publik agar gambar tampil di katalog dan detail produk.
4. Gunakan tombol **Export** untuk mengunduh data produk dalam `products.json`.
5. Atur nama toko, logo, dan metode login admin melalui bagian pengaturan di dashboard.

Produk dan stok yang dikelola admin disimpan di server dan dibagikan ke semua pengunjung. Unduh data produk melalui **Export** untuk menyimpan salinannya.

## Catatan Keamanan

- Jangan menaruh API key di `index.html` atau variabel berawalan `NEXT_PUBLIC_`. Nilai rahasia dikirim dari fungsi server Vercel ke provider. Setelah mengganti variabel, lakukan redeploy.
- `SUPABASE_ANON_KEY` memang digunakan di browser; jangan pernah menaruh Supabase service role key di website.
- Batasi `ADMIN_EMAILS` hanya untuk akun yang berhak mengelola toko. Simpan `ADMIN_PASSWORD`, `QRIS_API_KEY`, dan token Upstash sebagai Environment Variables rahasia di Vercel.
- Katalog server hanya dapat diubah melalui endpoint yang memerlukan sesi admin. Keranjang dan favorit tetap berada di `localStorage` dan tidak otomatis tersinkron antarperangkat.
- Browser harus menerima HTML, CSS, dan JavaScript agar dapat menampilkan website; kode antarmuka tersebut dapat dilihat/disalin. Simpan rahasia dan validasi penting di endpoint server, bukan di front-end.

---

<p align="center">Buatan <b>Khai</b></p>
