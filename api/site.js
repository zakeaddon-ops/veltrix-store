import { readFile } from "node:fs/promises";
import path from "node:path";
import { readStoreSettings } from "../lib/store-settings.js";

function getSiteUrl(req) {
  const configuredUrl = process.env.SITE_URL;
  if (configuredUrl) {
    const url = new URL(configuredUrl);
    if (url.protocol !== "https:" || url.username || url.password) {
      throw new Error("SITE_URL harus berupa URL HTTPS yang valid.");
    }
    return `${url.origin}/`;
  }

  const hostHeader = req.headers["x-forwarded-host"] || req.headers.host;
  const host = String(hostHeader || "").split(",")[0].trim();
  const forwardedProtocol = String(req.headers["x-forwarded-proto"] || "https")
    .split(",")[0]
    .trim();
  if (!host || !["http", "https"].includes(forwardedProtocol)) {
    throw new Error("Tidak dapat menentukan URL situs.");
  }

  return `${new URL(`${forwardedProtocol}://${host}`).origin}/`;
}

export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  let siteUrl;
  try {
    siteUrl = getSiteUrl(req);
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }

  let storeSettings;
  try {
    ({ settings: storeSettings } = await readStoreSettings());
  } catch {
    return res.status(502).json({ error: "Pengaturan toko gagal dimuat." });
  }

  const htmlPath = path.join(process.cwd(), "index.html");
  const html = await readFile(htmlPath, "utf8");
  const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[char]);
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  return res.status(200).send(
    html
      .replaceAll("__SITE_URL__", escapeHtml(siteUrl))
      .replaceAll("__STORE_NAME__", escapeHtml(storeSettings.name)),
  );
}
