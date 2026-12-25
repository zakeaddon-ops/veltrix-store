import { createAdminSessionCookie } from "../lib/admin-auth.js";
import { readStoreSettings } from "../lib/store-settings.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  const supabaseUrl = process.env.SUPABASE_URL || "";
  const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || "";
  const adminPassword = process.env.ADMIN_PASSWORD || process.env.ADMIN_PASS || "";
  const allowedEmails = (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map(email => email.trim().toLowerCase())
    .filter(Boolean);

  if (!supabaseUrl || !supabaseAnonKey || !adminPassword || allowedEmails.length === 0) {
    return res.status(503).json({
      ok: false,
      error: "Login OAuth admin belum dikonfigurasi di Vercel.",
    });
  }

  let storeSettings;
  try {
    ({ settings: storeSettings } = await readStoreSettings());
  } catch {
    return res.status(502).json({ ok: false, error: "Pengaturan login admin gagal dimuat." });
  }

  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      body = {};
    }
  }

  const provider = String(body?.provider || "").toLowerCase();
  if (!["google", "github"].includes(provider)) {
    return res.status(400).json({ ok: false, error: "Penyedia login tidak valid." });
  }
  if (!storeSettings.adminLoginProviders[provider]) {
    return res.status(403).json({
      ok: false,
      error: `Login ${provider} admin sedang dinonaktifkan.`,
    });
  }

  const accessToken = String(body?.accessToken || "");
  if (!accessToken || accessToken.length > 8192) {
    return res.status(400).json({ ok: false, error: "Token OAuth tidak valid." });
  }

  try {
    const parsedSupabaseUrl = new URL(supabaseUrl);
    if (parsedSupabaseUrl.protocol !== "https:") {
      return res.status(503).json({ ok: false, error: "SUPABASE_URL harus menggunakan HTTPS." });
    }
    const response = await fetch(`${parsedSupabaseUrl.origin}/auth/v1/user`, {
      headers: {
        apikey: supabaseAnonKey,
        Authorization: `Bearer ${accessToken}`,
      },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) {
      return res.status(401).json({ ok: false, error: "Sesi OAuth tidak valid." });
    }

    const user = await response.json();
    const email = String(user.email || "").toLowerCase();
    const identities = Array.isArray(user.identities) ? user.identities : [];
    const providers = identities.map(identity => identity.provider);
    if (providers.length === 0 && user.app_metadata?.provider) {
      providers.push(user.app_metadata.provider);
    }
    if (!providers.includes(provider)) {
      return res.status(403).json({
        ok: false,
        error: `Akun ini tidak terhubung melalui ${provider}.`,
      });
    }
    if (!email || !user.email_confirmed_at || !allowedEmails.includes(email)) {
      return res.status(403).json({
        ok: false,
        error: "Email belum diverifikasi atau tidak diizinkan mengakses dashboard admin.",
      });
    }

    res.setHeader("Set-Cookie", createAdminSessionCookie(adminPassword));
    return res.status(200).json({ ok: true });
  } catch {
    return res.status(502).json({
      ok: false,
      error: "Tidak dapat memverifikasi akun melalui Supabase.",
    });
  }
}
