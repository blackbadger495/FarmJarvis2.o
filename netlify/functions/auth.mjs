// Register, log in, change password and reset a forgotten password. Accounts live in Netlify Blobs.
import crypto from "node:crypto";
import { store, json, sign, verify, hashPw, same, limited, clean, validUser, makeCode } from "../lib/auth.mjs";

export default async (req, context) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  let b;
  try { b = await req.json(); } catch { return json({ error: "Bad request" }, 400); }
  const ip = (context && context.ip) || req.headers.get("x-nf-client-connection-ip") || "x";
  const st = store();
  const action = b.action;
  const u = clean(b.username);

  // Admin: create a one-time reset code (needs ADMIN_KEY set in Netlify)
  if (action === "adminReset") {
    if (limited("adm:" + ip, 8, 900000)) return json({ error: "Too many attempts. Wait 15 minutes." }, 429);
    const ak = process.env.ADMIN_KEY || "";
    if (!ak) return json({ error: "ADMIN_KEY is not set in Netlify yet." }, 503);
    if (!same(String(b.adminKey || ""), ak)) return json({ error: "Wrong admin key." }, 401);
    const rec = validUser(u) ? await st.get("user:" + u, { type: "json" }) : null;
    if (!rec) return json({ error: "No account with that username." }, 404);
    const code = makeCode(), salt = crypto.randomBytes(16).toString("hex");
    await st.setJSON("reset:" + u, { salt, hash: hashPw(code, salt), exp: Date.now() + 30 * 60000, tries: 0 });
    return json({ code, minutes: 30, name: rec.name, username: u });
  }

  // Farmer: use the code to set a new password
  if (action === "reset") {
    if (limited("a:" + ip, 30, 900000) || limited("r:" + u, 10, 900000))
      return json({ error: "Too many attempts. Wait 15 minutes and try again." }, 429);
    const bad = () => json({ error: "The reset code is wrong or has expired. Ask support for a new code." }, 400);
    const np = String(b.newPassword || "");
    if (np.length < 6 || np.length > 100) return json({ error: "New password must be 6 to 100 characters." }, 400);
    if (!validUser(u)) return bad();
    const rec = await st.get("user:" + u, { type: "json" });
    const r = await st.get("reset:" + u, { type: "json" });
    if (!rec || !r || r.exp < Date.now()) return bad();
    if ((r.tries || 0) >= 5) { await st.delete("reset:" + u); return bad(); }
    const code = String(b.code || "").trim().toUpperCase();
    if (!same(hashPw(code, r.salt), r.hash)) { r.tries = (r.tries || 0) + 1; await st.setJSON("reset:" + u, r); return bad(); }
    rec.salt = crypto.randomBytes(16).toString("hex");
    rec.hash = hashPw(np, rec.salt);
    rec.ver = (rec.ver || 0) + 1; // signs out every other device
    await st.setJSON("user:" + u, rec);
    await st.delete("reset:" + u);
    return json({ token: await sign(st, u, rec.ver), name: rec.name, username: u });
  }

  if (action === "register" || action === "login") {
    if (limited("a:" + ip, 30, 900000) || limited("u:" + u, 12, 900000))
      return json({ error: "Too many attempts. Wait 15 minutes and try again." }, 429);
    if (!validUser(u)) return json({ error: "Username must be 3 to 30 letters, numbers, dot, dash or underscore." }, 400);
    const pw = String(b.password || "");
    if (pw.length < 6 || pw.length > 100) return json({ error: "Password must be 6 to 100 characters." }, 400);
    const key = "user:" + u;
    const rec = await st.get(key, { type: "json" });
    if (action === "register") {
      if (rec) return json({ error: "That username is taken. Try another." }, 409);
      const name = String(b.name || "").trim().slice(0, 60) || u;
      const salt = crypto.randomBytes(16).toString("hex");
      await st.setJSON(key, { name, salt, hash: hashPw(pw, salt), ver: 0, created: Date.now() });
      return json({ token: await sign(st, u, 0), name, username: u });
    }
    if (!rec || !same(hashPw(pw, rec.salt), rec.hash))
      return json({ error: "Username or password is wrong. Check and try again." }, 401);
    return json({ token: await sign(st, u, rec.ver || 0), name: rec.name, username: u });
  }

  if (action === "passwd") {
    const who = await verify(st, req);
    if (!who) return json({ error: "Please log in again." }, 401);
    const rec = await st.get("user:" + who, { type: "json" });
    const np = String(b.newPassword || "");
    if (!rec || !same(hashPw(String(b.oldPassword || ""), rec.salt), rec.hash)) return json({ error: "Current password is wrong." }, 401);
    if (np.length < 6 || np.length > 100) return json({ error: "New password must be 6 to 100 characters." }, 400);
    rec.salt = crypto.randomBytes(16).toString("hex");
    rec.hash = hashPw(np, rec.salt);
    rec.ver = (rec.ver || 0) + 1;
    await st.setJSON("user:" + who, rec);
    return json({ ok: true, token: await sign(st, who, rec.ver) });
  }
  return json({ error: "Unknown action" }, 400);
};
export const config = { path: "/api/auth" };
