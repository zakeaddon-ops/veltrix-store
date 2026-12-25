import crypto from "node:crypto";
import { createAdminSessionCookie } from "../lib/admin-auth.js";
import { readStoreSettings } from "../lib/store-settings.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  const adminPassword =
    process.env.ADMIN_PASSWORD ||
    process.env.ADMIN_PASS ||
    "";

  if (!adminPassword) {
    return res.status(500).json({
      ok: false,
      error: "Environment variable ADMIN_PASSWORD belum diatur di Vercel.",
    });
  }

  let storeSettings;
  try {
    ({ settings: storeSettings } = await readStoreSettings());
  } catch {
    return res.status(502).json({
      ok: false,
      error: "Pengaturan login admin gagal dimuat.",
    });
  }
  if (!storeSettings.adminLoginProviders.password) {
    return res.status(403).json({
      ok: false,
      error: "Login password admin sedang dinonaktifkan.",
    });
  }

  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      body = {};
    }
  }

  const inputUsername = String(body?.username || "").trim();
  const inputPassword = String(body?.password || "");
  if (!inputUsername || !inputPassword) {
    return res.status(400).json({ ok: false, error: "Username dan sandi admin wajib diisi." });
  }

  const expectedUsername = process.env.ADMIN_USERNAME || "admin";
  const expectedBuf = Buffer.from(adminPassword, "utf8");
  const inputBuf = Buffer.from(inputPassword, "utf8");

  const isPasswordValid =
    expectedBuf.length === inputBuf.length &&
    crypto.timingSafeEqual(expectedBuf, inputBuf);

  if (inputUsername !== expectedUsername || !isPasswordValid) {
    return res.status(401).json({ ok: false, error: "Username atau sandi admin salah." });
  }

  res.setHeader("Set-Cookie", createAdminSessionCookie(adminPassword));
  return res.status(200).json({ ok: true });
}
