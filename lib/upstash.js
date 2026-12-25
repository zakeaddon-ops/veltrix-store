export function getRedisConfig() {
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

export async function redisCommand(config, key, value, { onlyIfMissing = false } = {}) {
  const path = value === undefined
    ? `get/${encodeURIComponent(key)}`
    : `set/${encodeURIComponent(key)}/${encodeURIComponent(value)}${onlyIfMissing ? "/NX" : ""}`;
  const usePost = value !== undefined && path.length > 1800;
  const command = value === undefined
    ? ["GET", key]
    : ["SET", key, value, ...(onlyIfMissing ? ["NX"] : [])];
  const response = await fetch(`${config.url}/${usePost ? "" : path}`, {
    method: usePost ? "POST" : "GET",
    headers: {
      Authorization: `Bearer ${config.token}`,
      ...(usePost ? { "Content-Type": "application/json" } : {}),
    },
    ...(usePost ? { body: JSON.stringify({ command }) } : {}),
    signal: AbortSignal.timeout(8000),
  });
  const data = await response.json();
  if (!response.ok || data.error) {
    throw new Error("Permintaan ke Upstash Redis gagal.");
  }
  return data.result;
}
