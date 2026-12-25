export default function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const rawOwnerWa =
    process.env.OWNER_WHATSAPP ||
    process.env.CHAT_OWNER ||
    process.env.NEXT_PUBLIC_OWNER_WHATSAPP ||
    "";

  const adminPassword =
    process.env.ADMIN_PASSWORD ||
    process.env.ADMIN_PASS ||
    "";

  const qrisApiKey =
    process.env.QRIS_API_KEY ||
    process.env.PAYMENT_API_KEY ||
    "";

  const qrisApiUrl =
    process.env.QRIS_API_URL ||
    process.env.PAYMENT_API_URL ||
    "";

  const rawSupabaseUrl = process.env.SUPABASE_URL || "";
  const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || "";
  const hasAdminEmails = (process.env.ADMIN_EMAILS || "")
    .split(",")
    .some(email => email.trim());
  let supabaseUrl = "";
  try {
    const parsedSupabaseUrl = new URL(rawSupabaseUrl);
    if (parsedSupabaseUrl.protocol === "https:") {
      supabaseUrl = parsedSupabaseUrl.origin;
    }
  } catch {
    supabaseUrl = "";
  }

  let normalizedWa = rawOwnerWa.replace(/[^\d]/g, "");
  if (normalizedWa.startsWith("0")) {
    normalizedWa = "62" + normalizedWa.slice(1);
  }

  res.setHeader("Cache-Control", "no-store");
  return res.status(200).json({
    mode: "env",
    ownerWhatsapp: normalizedWa,
    hasOwnerWhatsapp: Boolean(normalizedWa),
    hasAdminPassword: Boolean(adminPassword),
    hasQrisConfig: Boolean(qrisApiKey && qrisApiUrl),
    hasQrisApiKey: Boolean(qrisApiKey),
    hasQrisApiUrl: Boolean(qrisApiUrl),
    supabaseUrl: supabaseUrl && supabaseAnonKey ? supabaseUrl : "",
    supabaseAnonKey: supabaseUrl && supabaseAnonKey ? supabaseAnonKey : "",
    hasSupabaseAuth: Boolean(supabaseUrl && supabaseAnonKey),
    hasAdminOAuthLogin: Boolean(
      supabaseUrl && supabaseAnonKey && hasAdminEmails && adminPassword,
    ),
  });
}
