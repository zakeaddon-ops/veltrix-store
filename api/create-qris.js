import crypto from "node:crypto";
import { calculateOrder, readProducts } from "../lib/product-store.js";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiUrl =
    process.env.QRIS_API_URL ||
    process.env.PAYMENT_API_URL ||
    "";
  const apiKey =
    process.env.QRIS_API_KEY ||
    process.env.PAYMENT_API_KEY ||
    "";

  if (!apiUrl || !apiKey) {
    return res.status(503).json({
      error: "Konfigurasi QRIS belum lengkap.",
      missing: [
        !apiUrl ? "QRIS_API_URL" : null,
        !apiKey ? "QRIS_API_KEY" : null,
      ].filter(Boolean),
    });
  }

  let body = req.body || {};
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ error: "Format permintaan tidak valid." });
    }
  }

  let products;
  let quote;
  try {
    ({ products } = await readProducts());
    quote = calculateOrder(products, body.items, body.promoCode || "");
  } catch (error) {
    const status = /Atur UPSTASH|belum lengkap/.test(error.message)
      ? 503
      : /Upstash/.test(error.message) ? 502 : 400;
    return res.status(status).json({ error: error.message || "Data pesanan tidak valid." });
  }
  if (quote.total <= 0) {
    return res.status(400).json({ error: "Total pembayaran QRIS harus lebih besar dari nol." });
  }

  const name = String(body?.customer?.name || "").trim();
  const phone = String(body?.customer?.phone || "").trim();
  const note = String(body?.customer?.note || "").trim();
  if (name.length > 120 || phone.length > 40 || note.length > 1000) {
    return res.status(400).json({ error: "Data pembeli terlalu panjang." });
  }

  const reference = `VELTRIX-${Date.now()}-${crypto.randomBytes(4).toString("hex")}`;
  const authHeader =
    process.env.QRIS_AUTH_HEADER ||
    `Bearer ${apiKey}`;

  const payload = {
    amount: quote.total,
    currency: "IDR",
    reference,
    description: "Pembayaran Veltrix Store",
    customer: {
      name,
      phone,
      note,
    },
  };

  try {
    const upstream = await fetch(apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json",
        "Authorization": authHeader,
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(12000),
    });

    const text = await upstream.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      data = text ? { data: text } : {};
    }

    if (!upstream.ok) {
      return res.status(502).json({
        error: "Provider QRIS menolak permintaan.",
        status: upstream.status,
      });
    }

    const root = data?.data || data?.result || data;
    const findValue = (keys) => {
      for (const key of keys) {
        if (typeof root?.[key] === "string" && root[key]) return root[key];
      }
      return "";
    };

    const qrString = findValue([
      "qr_string",
      "qrString",
      "qris",
      "qris_string",
      "qrisString",
      "qr_code",
      "qrCode",
      "payload",
    ]);
    const qrImageUrl = findValue([
      "qr_image_url",
      "qrImageUrl",
      "qr_url",
      "qrUrl",
      "image_url",
      "imageUrl",
    ]);
    const paymentUrl = findValue([
      "payment_url",
      "paymentUrl",
      "checkout_url",
      "checkoutUrl",
      "url",
    ]);
    const paymentId = findValue([
      "payment_id",
      "paymentId",
      "transaction_id",
      "transactionId",
      "id",
      "reference",
    ]);

    if (!qrString && !qrImageUrl && !paymentUrl) {
      return res.status(502).json({
        error: "Respons provider tidak berisi QRIS atau URL pembayaran.",
      });
    }

    return res.status(200).json({
      qrString,
      qrImageUrl,
      paymentUrl,
      paymentId,
      amount: quote.total,
      reference: payload.reference,
      quote,
    });
  } catch {
    return res.status(502).json({
      error: "Tidak dapat terhubung ke provider QRIS.",
    });
  }
}
