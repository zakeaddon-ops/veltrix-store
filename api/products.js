import { hasValidAdminSession } from "../lib/admin-auth.js";
import { readProducts, saveProducts } from "../lib/product-store.js";

function getBody(req) {
  if (typeof req.body !== "string") return req.body || {};
  try {
    return JSON.parse(req.body);
  } catch {
    return {};
  }
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method === "GET") {
    try {
      return res.status(200).json({ ...(await readProducts()), storageAvailable: true });
    } catch (error) {
      const status = /Atur UPSTASH|belum lengkap/.test(error.message) ? 503 : 502;
      return res.status(status).json({ error: error.message || "Katalog produk gagal dimuat." });
    }
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const adminPassword = process.env.ADMIN_PASSWORD || process.env.ADMIN_PASS || "";
  if (!hasValidAdminSession(req, adminPassword)) {
    return res.status(401).json({ error: "Sesi admin tidak valid. Silakan masuk kembali." });
  }

  const body = getBody(req);
  try {
    const products = await saveProducts(body.products, { initialize: body.initialize === true });
    if (!products) {
      return res.status(409).json({ error: "Katalog sudah diinisialisasi. Muat ulang katalog sebelum menyimpan." });
    }
    return res.status(200).json({ products, initialized: true });
  } catch (error) {
    const status = /Atur UPSTASH|belum lengkap/.test(error.message)
      ? 503
      : /Upstash|gagal disimpan/.test(error.message) ? 502 : 400;
    return res.status(status).json({ error: error.message || "Katalog produk gagal disimpan." });
  }
}
