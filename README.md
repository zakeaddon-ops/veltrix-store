# Veltrix Store

Website toko online bergaya **Neo-Brutalism Pastel** dengan dukungan **Environment Variables** (Vercel Serverless API) serta **Dashboard Admin** untuk menambah dan mengelola produk.

## Environment Variables (Vercel)
Atur variabel berikut di **Vercel → Project Settings → Environment Variables**:

| Nama Variabel | Fungsi | Contoh Nilai |
| --- | --- | --- |
| `OWNER_WHATSAPP` | Nomor WhatsApp Owner untuk tombol **Chat Owner** & **Checkout** | `6281234567890` |
| `ADMIN_PASSWORD` | Sandi untuk masuk ke **Dashboard Admin** | `sandi-rahasia-anda` |

> Setelah menambahkan atau mengubah Environment Variables di Vercel, lakukan **Redeploy** agar perubahan terbaca.

## Fitur Utama
- Deteksi otomatis Environment Variables melalui `/api/config` dan verifikasi login admin melalui `/api/admin-login`
- **Dashboard Admin**: Login dengan sandi dari `ADMIN_PASSWORD`, tambah produk baru, atur stok, hapus produk, dan export `products.json`
- Katalog multi-kategori (*Produk Digital*, *Fashion & Fisik*, *Makanan & Minuman*, *Jasa Kreatif*)
- Pencarian real-time, filter *Ready Stok Saja*, Favorit (*Wishlist*), Keranjang Belanja, & Checkout WhatsApp
