import { hasValidAdminSession } from "../lib/admin-auth.js";
import { readStoreSettings, saveStoreSettings } from "../lib/store-settings.js";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method === "GET") {
    try {
      return res.status(200).json(await readStoreSettings());
    } catch {
      return res.status(502).json({ error: "Pengaturan toko gagal dimuat dari Upstash Redis." });
    }
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const adminPassword = process.env.ADMIN_PASSWORD || process.env.ADMIN_PASS || "";
  if (!hasValidAdminSession(req, adminPassword)) {
    return res.status(401).json({ error: "Sesi admin tidak valid. Silakan masuk kembali." });
  }

  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      body = {};
    }
  }

  try {
    const settings = await saveStoreSettings(body);
    return res.status(200).json({ settings, storageAvailable: true });
  } catch (error) {
    let status = 400;
    if (error.message.includes("belum dikonfigurasi") || error.message.includes("belum lengkap")) {
      status = 503;
    } else if (
      error.message.includes("Upstash") ||
      error.message.includes("Permintaan") ||
      error.message.includes("gagal disimpan")
    ) {
      status = 502;
    }
    return res.status(status).json({ error: error.message });
  }
}
