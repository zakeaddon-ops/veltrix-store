# Veltrix Store

Veltrix Store adalah template toko online satu halaman dengan katalog produk, favorit, keranjang, dan checkout. Pelanggan dapat mengirim pesanan ke WhatsApp atau, jika sudah dikonfigurasi, membuat pembayaran QRIS melalui API penyedia pilihan toko. Halaman admin menyediakan fitur untuk mengelola daftar produk dan stok.

## Menjalankan website

Website ini menggunakan `index.html` dan Vercel Serverless Functions di folder `api/`. Deploy repository ke Vercel agar endpoint konfigurasi, login admin, dan pembayaran dapat digunakan:

1. Import repository ini sebagai proyek baru di Vercel.
2. Buka **Project Settings → Environment Variables**.
3. Tambahkan variabel yang diperlukan dari tabel di bawah.
4. Deploy atau redeploy proyek.

| Variabel | Kegunaan |
| --- | --- |
| `OWNER_WHATSAPP` | Nomor WhatsApp untuk chat dan menerima pesanan, gunakan format kode negara seperti `6281234567890`. |
| `ADMIN_PASSWORD` | Sandi untuk membuka dashboard admin. |
| `UPSTASH_REDIS_REST_URL` | URL REST database Upstash Redis untuk menyimpan nama dan logo toko agar dibagikan ke semua pengunjung. |
| `UPSTASH_REDIS_REST_TOKEN` | Token akses REST Upstash Redis. Simpan sebagai environment variable rahasia di Vercel. |
| `SITE_URL` | URL utama website untuk metadata tautan saat website dibagikan, misalnya `https://toko.example.com`. Gunakan URL HTTPS tanpa path. |
| `QRIS_API_URL` | URL endpoint provider yang membuat transaksi pembayaran. |
| `QRIS_API_KEY` | API key provider QRIS. Variabel ini hanya digunakan di server. |
| `QRIS_AUTH_HEADER` | Opsional. Isi lengkap header `Authorization` jika provider tidak menggunakan format `Bearer`. Jika kosong, server menggunakan `Bearer <QRIS_API_KEY>`. |

QRIS memerlukan `QRIS_API_URL` dan `QRIS_API_KEY`. Endpoint provider perlu menerima permintaan `POST` berupa JSON dengan jumlah transaksi, mata uang, referensi, deskripsi, dan data pelanggan. Format payload maupun autentikasi bisa berbeda antar-provider; sesuaikan URL dan `QRIS_AUTH_HEADER` dengan dokumentasi provider.

Untuk mengubah nama toko dan logo dari dashboard admin dan menampilkannya ke semua pengunjung, buat database **Upstash Redis** dari Vercel Marketplace. Tambahkan `UPSTASH_REDIS_REST_URL` dan `UPSTASH_REDIS_REST_TOKEN` ke environment variables proyek, lalu redeploy. Setelah itu, gunakan bagian **Pengaturan Nama Toko & Logo** di dashboard. Link logo harus berupa URL HTTPS yang dapat diakses publik. Sesi admin berakhir otomatis setelah delapan jam.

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

Jangan menaruh API key di `index.html` atau variabel berawalan `NEXT_PUBLIC_`. Nilai rahasia dikirim dari fungsi server Vercel ke provider. Setelah mengganti variabel, lakukan redeploy.

## Cara menggunakan toko

1. Buka situs dan pilih produk dari katalog. Gunakan pencarian atau kategori untuk menemukan produk.
2. Tambahkan produk ke keranjang, lalu isi nama, nomor WhatsApp, dan catatan pesanan.
3. Pilih metode pembayaran. QRIS akan membuat transaksi jika variabel QRIS sudah terpasang; jika belum, pesanan diteruskan melalui WhatsApp.
4. Untuk metode selain QRIS, checkout akan membuka WhatsApp dengan ringkasan pesanan.

## Dashboard admin

1. Buka halaman **Admin** dari navigasi.
2. Masukkan sandi yang sudah diset pada `ADMIN_PASSWORD`.
3. Tambahkan produk dan atur stok melalui formulir dashboard. Isi kolom link gambar dengan URL HTTPS yang bisa dibuka publik agar gambar tampil di katalog dan detail produk.
4. Gunakan tombol **Export** untuk mengunduh data produk dalam `products.json`.

Daftar produk, keranjang, dan favorit saat ini disimpan di penyimpanan browser (`localStorage`). Data tersebut tidak otomatis tersinkron antarperangkat atau browser. Unduh data produk melalui **Export** untuk menyimpan salinannya.

Buatan Khai
