// Shared posts for all farmers: knowledge, jobs, price reports, and admin updates.
// Farmers must be logged in. Jobs wait for approval unless POSTS_APPROVAL=off. (c) Junior Keche.
import crypto from "node:crypto";
import { store, json, verify, limited, same, validUser } from "../lib/auth.mjs";

const clip = (s, n) => String(s == null ? "" : s).replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);
const clipText = (s, n) => String(s == null ? "" : s).replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, "").trim().slice(0, n);
const newId = () => String(9999999999999 - Date.now()).padStart(13, "0") + "-" + crypto.randomBytes(3).toString("hex");
const okId = (s) => /^\d{13}-[0-9a-f]{6}$/.test(String(s));
const TYPES = ["knowledge", "job", "price", "update"];
const DAY = 864e5;
const CATS = ["Office and admin", "Practical farm work", "Skilled and technical", "Driver and transport", "Management", "Other"];
const CONTRACTS = ["Full time", "Part time", "Contract", "Seasonal", "Casual or daily"];
const PAYTYPES = ["Monthly salary", "Weekly wage", "Daily wage", "Per task or piece rate", "Commission or share", "Unpaid or volunteer", "To be agreed"];
const pick = (v, L, d) => (L.includes(String(v)) ? String(v) : d);

export default async (req, context) => {
  const st = store();
  const ip = (context && context.ip) || req.headers.get("x-nf-client-connection-ip") || "x";
  const hk = req.headers.get("x-admin-key");
  let admin = false;
  if (hk) {
    if (limited("adm:" + ip, 30, 900000)) return json({ error: "Too many attempts. Wait 15 minutes." }, 429);
    const ak = process.env.ADMIN_KEY || "";
    if (!ak) return json({ error: "ADMIN_KEY is not set in Netlify yet." }, 503);
    if (!same(hk, ak)) return json({ error: "Wrong admin key." }, 401);
    admin = true;
  }
  const u = admin ? "admin" : await verify(st, req);
  if (!u) return json({ error: "Please log in again." }, 401);

  if (req.method === "GET") {
    const q = new URL(req.url).searchParams, type = q.get("type") || "", want = admin ? (q.get("status") || "all") : "live";
    const { blobs } = await st.list({ prefix: "cm:" });
    const keys = blobs.map((b) => b.key).sort().slice(0, admin ? 300 : 150);
    const posts = (await Promise.all(keys.map((k) => st.get(k, { type: "json" })))).filter(Boolean);
    const out = [];
    for (const p of posts) {
      if (type && p.type !== type) continue;
      const mine = !admin && p.user === u;
      if (admin) { if (want !== "all" && p.status !== want) continue; }
      else {
        if (!(p.status === "live" || (mine && p.status === "pending"))) continue;
        const age = Date.now() - p.created;
        if ((p.type === "price" && age > 30 * DAY) || (p.type === "job" && age > 60 * DAY)) continue;
      }
      const o = { id: p.id, type: p.type, title: p.title, text: p.text, name: p.name, created: p.created, f: p.f || {}, mine };
      if (admin || mine) o.status = p.status;
      if (admin) { o.user = p.user; o.reports = (p.reports || []).length; }
      out.push(o);
    }
    return json({ posts: out });
  }
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  let b;
  try { b = await req.json(); } catch { return json({ error: "Bad request" }, 400); }
  const a = b.action;

  if (a === "create") {
    const type = String(b.type || "");
    if (!TYPES.includes(type)) return json({ error: "Unknown post type." }, 400);
    if (type === "update" && !admin) return json({ error: "Only the admin can post updates." }, 403);
    let rk = "", rl = { n: 0 };
    if (!admin) {
      if (await st.get("ban:" + u)) return json({ error: "Posting is switched off for your account. Contact support." }, 403);
      rk = "rl:" + u + ":" + new Date().toISOString().slice(0, 10);
      rl = (await st.get(rk, { type: "json" })) || { n: 0 };
      if (rl.n >= 8) return json({ error: "You have reached today's posting limit. Try again tomorrow." }, 429);
    }
    const f = b.f && typeof b.f === "object" ? b.f : {};
    let title = clip(b.title, 100), text = clipText(b.text, 1500), F = {};
    if (type === "knowledge") {
      if (title.length < 3 || text.length < 10) return json({ error: "Please add a title and what you know (at least 10 characters)." }, 400);
      F = { topic: clip(f.topic, 60) };
    } else if (type === "job") {
      F = { farm: clip(f.farm, 80), place: clip(f.place, 80), category: pick(f.category, CATS, "Other"), type: pick(f.type, CONTRACTS, "Full time"), payType: pick(f.payType, PAYTYPES, "To be agreed"), pay: clip(f.pay, 40), apply: clip(f.apply, 200) };
      if (title.length < 3 || !F.farm || !F.place || F.apply.length < 6) return json({ error: "Please fill in the job title, farm name, location and how to apply." }, 400);
    } else if (type === "price") {
      const price = Number(f.price);
      F = { crop: clip(f.crop, 60), price: Math.round(price * 100) / 100, unit: clip(f.unit, 30), market: clip(f.market, 80) };
      if (!F.crop || !(price > 0 && price < 1e7) || !F.unit) return json({ error: "Please give the product, price and unit." }, 400);
      title = F.crop + " $" + F.price + " per " + F.unit; text = "";
    } else {
      if (title.length < 3) return json({ error: "Please add a title." }, 400);
      F = { link: /^https?:\/\//i.test(String(f.link || "")) ? clip(f.link, 300) : "" };
    }
    const rec = admin ? { name: "Farm J.A.R.V.I.S. team" } : await st.get("user:" + u, { type: "json" });
    const status = type === "job" && !admin && process.env.POSTS_APPROVAL !== "off" ? "pending" : "live";
    const id = newId();
    await st.setJSON("cm:" + id, { id, type, title, text, name: admin ? rec.name : clip(String((rec && rec.name) || "A farmer").split(" ")[0], 30), user: u, created: Date.now(), status, f: F, reports: [] });
    if (!admin) { rl.n++; await st.setJSON(rk, rl); }
    return json({ ok: true, id, status });
  }

  if (a === "report") {
    if (admin) return json({ error: "Use moderate." }, 400);
    if (limited("rp:" + u, 20, 3600000)) return json({ error: "Too many reports. Try again later." }, 429);
    if (!okId(b.id)) return json({ error: "Post not found." }, 404);
    const p = await st.get("cm:" + b.id, { type: "json" });
    if (!p || p.status === "removed") return json({ error: "Post not found." }, 404);
    if (p.user === u) return json({ error: "You cannot report your own post." }, 400);
    p.reports = p.reports || [];
    if (!p.reports.includes(u)) p.reports.push(u);
    if (p.reports.length >= 3 && p.status === "live") p.status = "hidden";
    await st.setJSON("cm:" + p.id, p);
    return json({ ok: true, hidden: p.status === "hidden" });
  }

  if (a === "delete") {
    if (!okId(b.id)) return json({ error: "Post not found." }, 404);
    const p = await st.get("cm:" + b.id, { type: "json" });
    if (!p) return json({ error: "Post not found." }, 404);
    if (!admin && p.user !== u) return json({ error: "You can only delete your own posts." }, 403);
    await st.delete("cm:" + b.id);
    return json({ ok: true });
  }

  if (admin && a === "moderate") {
    if (!okId(b.id) || !["live", "removed", "pending", "hidden"].includes(b.status)) return json({ error: "Bad request." }, 400);
    const p = await st.get("cm:" + b.id, { type: "json" });
    if (!p) return json({ error: "Post not found." }, 404);
    p.status = b.status; if (b.status === "live") p.reports = [];
    await st.setJSON("cm:" + p.id, p);
    return json({ ok: true });
  }
  if (admin && a === "ban") {
    const name = String(b.username || "").trim().toLowerCase();
    if (!validUser(name)) return json({ error: "Bad username." }, 400);
    if (b.off) await st.delete("ban:" + name); else await st.set("ban:" + name, "1");
    return json({ ok: true });
  }
  return json({ error: "Unknown action." }, 400);
};
export const config = { path: "/api/community" };
