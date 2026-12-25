import crypto from "node:crypto";
import { createAdminSessionCookie } from "../lib/admin-auth.js";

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

  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      body = {};
    }
  }

  const inputPassword = String(body?.password || "");
  if (!inputPassword) {
    return res.status(400).json({ ok: false, error: "Sandi admin wajib diisi." });
  }

  const expectedBuf = Buffer.from(adminPassword, "utf8");
  const inputBuf = Buffer.from(inputPassword, "utf8");

  const isValid =
    expectedBuf.length === inputBuf.length &&
    crypto.timingSafeEqual(expectedBuf, inputBuf);

  if (!isValid) {
    return res.status(401).json({ ok: false, error: "Sandi admin salah." });
  }

  res.setHeader("Set-Cookie", createAdminSessionCookie(adminPassword));
  return res.status(200).json({ ok: true });
}
