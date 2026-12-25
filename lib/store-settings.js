const SETTINGS_KEY = "veltrix:store-settings";

export function defaultStoreSettings() {
  return {
    name: "Veltrix Store",
    logoUrl: "",
  };
}

function getRedisConfig() {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || "";
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || "";
  if (!url && !token) return null;
  if (!url || !token) {
    throw new Error("Environment variable Upstash Redis belum lengkap.");
  }

  const parsedUrl = new URL(url);
  if (parsedUrl.protocol !== "https:") {
    throw new Error("URL Upstash Redis harus menggunakan HTTPS.");
  }

  return { url: parsedUrl.origin, token };
}

function validateSettings(settings) {
  const name = String(settings?.name || "").trim();
  const logoUrl = String(settings?.logoUrl || "").trim();
  if (!name || name.length > 60) {
    throw new Error("Nama toko wajib diisi dan maksimal 60 karakter.");
  }
  if (logoUrl.length > 1500) {
    throw new Error("Link logo terlalu panjang.");
  }
  if (logoUrl) {
    const url = new URL(logoUrl);
    if (url.protocol !== "https:" || url.username || url.password) {
      throw new Error("Link logo harus berupa URL HTTPS yang valid.");
    }
  }
  return { name, logoUrl };
}

async function redisCommand(config, key, value) {
  const path = value === undefined
    ? `get/${encodeURIComponent(key)}`
    : `set/${encodeURIComponent(key)}/${encodeURIComponent(value)}`;
  const response = await fetch(`${config.url}/${path}`, {
    headers: { Authorization: `Bearer ${config.token}` },
  });
  const data = await response.json();
  if (!response.ok || data.error) {
    throw new Error("Permintaan ke Upstash Redis gagal.");
  }
  return data.result;
}

export async function readStoreSettings() {
  const config = getRedisConfig();
  if (!config) {
    return { settings: defaultStoreSettings(), storageAvailable: false };
  }

  const result = await redisCommand(config, SETTINGS_KEY);
  if (!result) {
    return { settings: defaultStoreSettings(), storageAvailable: true };
  }

  let savedSettings;
  try {
    savedSettings = JSON.parse(result);
  } catch {
    throw new Error("Data pengaturan toko di Upstash Redis tidak valid.");
  }

  return {
    settings: validateSettings(savedSettings),
    storageAvailable: true,
  };
}

export async function saveStoreSettings(settings) {
  const config = getRedisConfig();
  if (!config) {
    throw new Error("Upstash Redis belum dikonfigurasi di Vercel.");
  }

  const validatedSettings = validateSettings(settings);
  const result = await redisCommand(config, SETTINGS_KEY, JSON.stringify(validatedSettings));
  if (result !== "OK") {
    throw new Error("Pengaturan toko gagal disimpan.");
  }
  return validatedSettings;
}
