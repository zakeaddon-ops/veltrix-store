const SETTINGS_KEY = "veltrix:store-settings";

export function defaultStoreSettings() {
  return {
    name: "Veltrix Store",
    logoUrl: "",
    adminLoginProviders: {
      password: true,
      google: false,
      github: false,
    },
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

function validateSettings(settings, requireOAuthConfig = false) {
  const name = String(settings?.name || "").trim();
  const logoUrl = String(settings?.logoUrl || "").trim();
  const configuredProviders = settings?.adminLoginProviders || {};
  const adminLoginProviders = {
    password: configuredProviders.password ?? true,
    google: configuredProviders.google ?? false,
    github: configuredProviders.github ?? false,
  };
  if (!name || name.length > 60) {
    throw new Error("Nama toko wajib diisi dan maksimal 60 karakter.");
  }
  if (Object.values(adminLoginProviders).some(value => typeof value !== "boolean")) {
    throw new Error("Pilihan metode login admin tidak valid.");
  }
  if (!Object.values(adminLoginProviders).some(Boolean)) {
    throw new Error("Aktifkan setidaknya satu metode login admin.");
  }
  if (requireOAuthConfig && (adminLoginProviders.google || adminLoginProviders.github)) {
    const hasAdminEmails = (process.env.ADMIN_EMAILS || "")
      .split(",")
      .some(email => email.trim());
    let hasValidSupabaseUrl = false;
    try {
      hasValidSupabaseUrl = new URL(process.env.SUPABASE_URL).protocol === "https:";
    } catch {
      hasValidSupabaseUrl = false;
    }
    if (!hasValidSupabaseUrl || !process.env.SUPABASE_ANON_KEY || !hasAdminEmails) {
      throw new Error("Atur SUPABASE_URL, SUPABASE_ANON_KEY, dan ADMIN_EMAILS sebelum mengaktifkan login OAuth admin.");
    }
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
  return { name, logoUrl, adminLoginProviders };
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

  const validatedSettings = validateSettings(settings, true);
  const result = await redisCommand(config, SETTINGS_KEY, JSON.stringify(validatedSettings));
  if (result !== "OK") {
    throw new Error("Pengaturan toko gagal disimpan.");
  }
  return validatedSettings;
}
