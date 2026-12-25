import { getRedisConfig, redisCommand } from "./upstash.js";

const PRODUCTS_KEY = "veltrix:products";
const PRODUCT_CATEGORIES = new Set([
  "Produk Digital",
  "Fashion & Fisik",
  "Makanan & Minuman",
  "Jasa Kreatif",
]);
const THUMB_CLASSES = {
  "Produk Digital": "thumb-digital",
  "Fashion & Fisik": "thumb-fashion",
  "Makanan & Minuman": "thumb-fnb",
  "Jasa Kreatif": "thumb-jasa",
};

function requireRedisConfig() {
  const config = getRedisConfig();
  if (!config) {
    throw new Error("Atur UPSTASH_REDIS_REST_URL dan UPSTASH_REDIS_REST_TOKEN untuk menyimpan katalog produk.");
  }
  return config;
}

export function validateProducts(value) {
  if (!Array.isArray(value) || value.length > 500) {
    throw new Error("Daftar produk tidak valid (maksimal 500 produk).");
  }

  const ids = new Set();
  return value.map(product => {
    const id = Number(product?.id);
    const name = String(product?.name || "").trim();
    const category = String(product?.category || "");
    const price = Number(product?.price);
    const oldPrice = Number(product?.oldPrice || 0);
    const stock = Number(product?.stock);
    const desc = String(product?.desc || "").trim();
    const imageUrl = String(product?.imageUrl || "").trim();

    if (!Number.isSafeInteger(id) || id <= 0 || ids.has(id)) {
      throw new Error("ID produk tidak valid atau duplikat.");
    }
    if (!name || name.length > 120) {
      throw new Error("Nama produk wajib diisi dan maksimal 120 karakter.");
    }
    if (!PRODUCT_CATEGORIES.has(category)) {
      throw new Error("Kategori produk tidak valid.");
    }
    if (!Number.isSafeInteger(price) || price < 0 || !Number.isSafeInteger(oldPrice) || oldPrice < 0) {
      throw new Error("Harga produk tidak valid.");
    }
    if (!Number.isSafeInteger(stock) || stock < 0 || stock > 1000000) {
      throw new Error("Jumlah stok tidak valid.");
    }
    if (!desc || desc.length > 2000) {
      throw new Error("Deskripsi produk wajib diisi dan maksimal 2.000 karakter.");
    }
    if (imageUrl.length > 1500) {
      throw new Error("Link gambar terlalu panjang.");
    }
    if (imageUrl) {
      let parsedUrl;
      try {
        parsedUrl = new URL(imageUrl);
      } catch {
        throw new Error("Link gambar harus berupa URL HTTPS yang valid.");
      }
      if (parsedUrl.protocol !== "https:" || parsedUrl.username || parsedUrl.password) {
        throw new Error("Link gambar harus berupa URL HTTPS yang valid.");
      }
    }

    ids.add(id);
    return {
      id,
      name,
      category,
      price,
      oldPrice,
      stock,
      thumbClass: THUMB_CLASSES[category],
      imageUrl,
      desc,
    };
  });
}

export async function readProducts() {
  const config = requireRedisConfig();
  const result = await redisCommand(config, PRODUCTS_KEY);
  if (result === null || result === undefined) {
    return { products: [], initialized: false };
  }

  let products;
  try {
    products = JSON.parse(result);
  } catch {
    throw new Error("Data katalog produk di Upstash Redis tidak valid.");
  }
  return { products: validateProducts(products), initialized: true };
}

export async function saveProducts(products, { initialize = false } = {}) {
  const config = requireRedisConfig();
  const validatedProducts = validateProducts(products);
  const result = await redisCommand(
    config,
    PRODUCTS_KEY,
    JSON.stringify(validatedProducts),
    { onlyIfMissing: initialize },
  );
  if (initialize && result !== "OK") {
    return null;
  }
  if (!initialize && result !== "OK") {
    throw new Error("Katalog produk gagal disimpan.");
  }
  return validatedProducts;
}

export function calculateOrder(products, items, promoCode = "") {
  if (!Array.isArray(items) || items.length === 0 || items.length > 100) {
    throw new Error("Keranjang pesanan tidak valid.");
  }
  if (promoCode && promoCode !== "TOKO10") {
    throw new Error("Kode promo tidak valid.");
  }

  const requested = new Set();
  const quoteItems = items.map(item => {
    const id = Number(item?.id);
    const quantity = Number(item?.qty);
    if (!Number.isSafeInteger(id) || id <= 0 || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > 99) {
      throw new Error("Produk atau jumlah pesanan tidak valid.");
    }
    if (requested.has(id)) {
      throw new Error("Keranjang berisi produk duplikat.");
    }
    requested.add(id);

    const product = products.find(entry => entry.id === id);
    if (!product) {
      throw new Error("Salah satu produk tidak lagi tersedia.");
    }
    if (product.stock < quantity) {
      throw new Error(`Stok ${product.name} tidak mencukupi.`);
    }

    const lineTotal = product.price * quantity;
    if (!Number.isSafeInteger(lineTotal)) {
      throw new Error("Total pesanan melebihi batas yang didukung.");
    }
    return {
      id,
      name: product.name,
      qty: quantity,
      unitPrice: product.price,
      lineTotal,
    };
  });

  const subtotal = quoteItems.reduce((sum, item) => sum + item.lineTotal, 0);
  if (!Number.isSafeInteger(subtotal)) {
    throw new Error("Total pesanan melebihi batas yang didukung.");
  }
  const discount = promoCode === "TOKO10" ? Math.round(subtotal * 0.1) : 0;
  return {
    items: quoteItems,
    subtotal,
    discount,
    total: Math.max(0, subtotal - discount),
  };
}
