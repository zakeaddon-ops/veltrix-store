# Veltrix Store

Website toko online bergaya **Neo-Brutalism Pastel** dengan dukungan **Environment Variables** (Vercel Serverless API) serta **Dashboard Admin** untuk menambah dan mengelola produk.

## Environment Variables (Vercel)
Atur variabel berikut di **Vercel → Project Settings → Environment Variables**:

| Nama Variabel | Fungsi | Contoh Nilai |
| --- | --- | --- |
| `OWNER_WHATSAPP` | Nomor WhatsApp Owner untuk tombol **Chat Owner** & **Checkout** | `6281234567890` |
| `ADMIN_PASSWORD` | Sandi untuk masuk ke **Dashboard Admin** | `sandi-rahasia-anda` |
| `QRIS_API_URL` | Endpoint API milik provider QRIS untuk membuat transaksi | `https://api-provider.example.com/qris/create` |
| `QRIS_API_KEY` | API key/secret milik pengguna | `isi-dari-dashboard-provider` |
| `QRIS_AUTH_HEADER` | Opsional. Format header Authorization (mis. `Basic xxxx`). Default: `Bearer <QRIS_API_KEY>` | `Bearer isi-token-provider` |

> Setelah menambahkan atau mengubah Environment Variables di Vercel, lakukan **Redeploy** agar perubahan terbaca.

## Konfigurasi QRIS untuk Template

Endpoint QRIS menerima `POST /api/create-qris` dan mengirim data berikut ke `QRIS_API_URL`:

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

Respons provider dapat dikembalikan dalam bentuk `data`, `result`, atau objek utama. Dukungan nilai QRIS meliputi `qr_string`, `qris`, `qr_code`, `qrUrl`, `qr_image_url`, `paymentUrl`, dan `url`.

API key selalu dibaca di server Vercel dan tidak dikirim ke atau ditampilkan di browser.

## Fitur Utama
- Deteksi otomatis Environment Variables melalui `/api/config` dan verifikasi login admin melalui `/api/admin-login`
- **Dashboard Admin**: Login dengan sandi dari `ADMIN_PASSWORD`, tambah produk baru, atur stok, hapus produk, dan export `products.json`
- Katalog multi-kategori (*Produk Digital*, *Fashion & Fisik*, *Makanan & Minuman*, *Jasa Kreatif*)
- Pencarian real-time, filter *Ready Stok Saja*, Favorit (*Wishlist*), Keranjang Belanja, & Checkout WhatsApp
