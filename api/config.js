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

  // Normalisasi nomor WA (hapus +, spasi, tanda hubung; ubah 08... menjadi 628...)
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
  });
}
