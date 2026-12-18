import { discoverAvailablePlugins } from "../brain/plugins/intelligence.js";

export default function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); }
    catch { return res.status(400).json({ error: "Invalid JSON." }); }
  }
  try {
    return res.status(200).json({ ok: true, ...discoverAvailablePlugins(body?.task, body?.availablePlugins ?? []) });
  } catch (error) {
    return res.status(400).json({ ok: false, error: String(error?.message || "Invalid plugin discovery request.").slice(0, 200) });
  }
}
