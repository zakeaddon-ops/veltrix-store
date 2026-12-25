export default async function handler(req, res) {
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

  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      body = {};
    }
  }

  const amount = Number(body?.amount);
  if (!Number.isFinite(amount) || amount <= 0) {
    return res.status(400).json({ error: "Amount tidak valid." });
  }

  const authHeader =
    process.env.QRIS_AUTH_HEADER ||
    `Bearer ${apiKey}`;

  const payload = {
    amount,
    currency: String(body?.currency || "IDR"),
    reference: String(body?.reference || `VELTRIX-${Date.now()}`),
    description: String(body?.description || "Pembayaran Veltrix Store"),
    customer: {
      name: String(body?.customer?.name || ""),
      phone: String(body?.customer?.phone || ""),
      note: String(body?.customer?.note || ""),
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
      amount,
      reference: payload.reference,
    });
  } catch {
    return res.status(502).json({
      error: "Tidak dapat terhubung ke provider QRIS.",
    });
  }
}
