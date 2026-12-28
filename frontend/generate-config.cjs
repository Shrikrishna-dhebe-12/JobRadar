const fs = require("node:fs");
const raw = process.env.JOBRADAR_API_BASE_URL;
if (!raw) throw new Error("Set JOBRADAR_API_BASE_URL to the public API URL ending in /api/v1");
const url = new URL(raw);
if (url.protocol !== "https:" || url.username || url.password) {
  throw new Error("JOBRADAR_API_BASE_URL must be an HTTPS URL without credentials");
}
fs.writeFileSync("config.js", "window.JOBRADAR_API_BASE_URL = " + JSON.stringify(raw.replace(/\/$/, "")) + ";\n");
