// Load and save one farmer's records so they follow the account to any device.
import { store, json, verify } from "../lib/auth.mjs";

export default async (req) => {
  const st = store();
  const u = await verify(st, req);
  if (!u) return json({ error: "Please log in again." }, 401);
  const key = "data:" + u;

  if (req.method === "GET") {
    const d = await st.get(key, { type: "json" });
    return json(d || { updatedAt: 0, data: null });
  }
  if (req.method === "PUT") {
    const raw = await req.text();
    if (raw.length > 900000) return json({ error: "Data too large." }, 413);
    let b;
    try { b = JSON.parse(raw); } catch { return json({ error: "Bad request" }, 400); }
    if (!b || typeof b.data !== "object" || b.data === null) return json({ error: "No data" }, 400);
    const cur = await st.get(key, { type: "json" });
    const ts = Number(b.updatedAt) || Date.now();
    if (cur && cur.updatedAt > ts) return json({ stale: true, updatedAt: cur.updatedAt, data: cur.data });
    await st.setJSON(key, { updatedAt: ts, data: b.data });
    return json({ ok: true, updatedAt: ts });
  }
  return json({ error: "Method not allowed" }, 405);
};
export const config = { path: "/api/data" };
