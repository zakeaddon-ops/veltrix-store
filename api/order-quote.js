import { calculateOrder, readProducts } from "../lib/product-store.js";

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
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const body = getBody(req);
    const { products } = await readProducts();
    const quote = calculateOrder(products, body.items, body.promoCode || "");
    return res.status(200).json(quote);
  } catch (error) {
    const status = /Atur UPSTASH|belum lengkap/.test(error.message)
      ? 503
      : /Upstash/.test(error.message) ? 502 : 400;
    return res.status(status).json({ error: error.message || "Tidak dapat menghitung pesanan." });
  }
}
