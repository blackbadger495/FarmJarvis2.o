// Shared helpers for the account functions. (c) Junior Keche.
import crypto from "node:crypto";
import { getStore } from "@netlify/blobs";

export const store = () => getStore({ name: "farm-jarvis", consistency: "strong" });
export const json = (o, s = 200) =>
  new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json", "cache-control": "no-store" } });

const b64 = (x) => Buffer.from(x).toString("base64url");

export async function secret(st) {
  let s = await st.get("secret");
  if (!s) {
    await st.set("secret", crypto.randomBytes(32).toString("hex"));
    s = await st.get("secret");
  }
  return s;
}
export async function sign(st, u, v = 0) {
  const sec = await secret(st);
  const p = b64(JSON.stringify({ u, v, exp: Date.now() + 90 * 864e5 }));
  return p + "." + crypto.createHmac("sha256", sec).update(p).digest("base64url");
}
export async function verify(st, req) {
  const h = req.headers.get("authorization") || "";
  const t = h.startsWith("Bearer ") ? h.slice(7) : "";
  const [p, m] = t.split(".");
  if (!p || !m) return null;
  const sec = await secret(st);
  const good = crypto.createHmac("sha256", sec).update(p).digest("base64url");
  const a = Buffer.from(m), b = Buffer.from(good);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const o = JSON.parse(Buffer.from(p, "base64url").toString());
    if (!(o.exp > Date.now())) return null;
    const rec = await st.get("user:" + o.u, { type: "json" });
    return rec && (rec.ver || 0) === (o.v || 0) ? o.u : null;
  } catch { return null; }
}
export const hashPw = (pw, saltHex) => crypto.scryptSync(pw, Buffer.from(saltHex, "hex"), 32).toString("hex");
export function same(a, b) {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}
const hits = new Map();
export function limited(k, max, ms) {
  const now = Date.now();
  const a = (hits.get(k) || []).filter((t) => now - t < ms);
  a.push(now); hits.set(k, a);
  return a.length > max;
}
export const clean = (u) => String(u || "").trim().toLowerCase();
export const validUser = (u) => /^[a-z0-9._-]{3,30}$/.test(u);

const CODE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export function makeCode() {
  let c = "";
  for (let i = 0; i < 8; i++) c += CODE_CHARS[crypto.randomInt(CODE_CHARS.length)];
  return c;
}
