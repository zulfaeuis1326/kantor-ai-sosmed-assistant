// File media (upload, stok Pexels, gambar AI, voiceover, hasil render) disimpan di data/media.
import crypto from "crypto";
import fs from "fs";
import path from "path";
import { read } from "./store";

export const DIR = path.join(process.cwd(), "data", "media");
export const MIME = { jpg: "image/jpeg", png: "image/png", webp: "image/webp", mp4: "video/mp4", webm: "video/webm", wav: "audio/wav" };
export const EXT = Object.fromEntries(Object.entries(MIME).map(([k, v]) => [v, k]));
const ID = /^[a-f0-9]{24}\.(jpg|png|webp|mp4|webm|wav)$/;

export const validId = (id) => ID.test(id || "");
export function save(buf, ext) {
  if (!MIME[ext]) throw new Error("Jenis file tidak didukung.");
  fs.mkdirSync(DIR, { recursive: true });
  const id = crypto.randomBytes(12).toString("hex") + "." + ext;
  fs.writeFileSync(path.join(DIR, id), buf);
  return id;
}
export const newId = (ext) => crypto.randomBytes(12).toString("hex") + "." + ext;
export const filePath = (id) => (validId(id) ? path.join(DIR, id) : null);
export const kindOf = (id) => (/\.(mp4|webm)$/.test(id) ? "video" : /\.wav$/.test(id) ? "audio" : "image");

// Durasi WAV PCM dari header (detik)
export function wavDur(buf) {
  const rate = buf.readUInt32LE(24), ch = buf.readUInt16LE(22), bits = buf.readUInt16LE(34);
  let o = 12;
  while (o < buf.length - 8) { const id = buf.toString("ascii", o, o + 4), n = buf.readUInt32LE(o + 4); if (id === "data") return Math.min(n, buf.length - o - 8) / (rate * ch * (bits / 8)); o += 8 + n + (n % 2); }
  return 0;
}

// Token sekali pakai untuk Chrome renderer (tidak punya cookie login). Berlaku 30 menit.
const tokens = new Map();
export function renderToken() { const t = crypto.randomBytes(24).toString("base64url"); tokens.set(t, Date.now() + 30 * 60000); return t; }
export function tokenOk(t) { const e = t && tokens.get(t); if (!e) return false; if (e < Date.now()) { tokens.delete(t); return false; } return true; }
export const dropToken = (t) => tokens.delete(t);

export const mediaKeys = () => read("settings", {}).media || {};

// Unduh file dari host yang diizinkan saja (cegah SSRF), dengan batas ukuran.
export async function fetchTo(url, hosts, maxMB) {
  const u = new URL(url);
  if (u.protocol !== "https:" || !hosts.some((h) => u.hostname === h || u.hostname.endsWith("." + h))) throw new Error("Sumber file tidak diizinkan.");
  const r = await fetch(u, { redirect: "follow" });
  if (!r.ok) throw new Error(`Unduh gagal (${r.status}).`);
  const ext = EXT[(r.headers.get("content-type") || "").split(";")[0].trim()];
  if (!ext) throw new Error("Jenis file sumber tidak didukung.");
  const buf = Buffer.from(await r.arrayBuffer());
  if (buf.length > maxMB * 1024 * 1024) throw new Error(`File lebih dari ${maxMB} MB.`);
  return save(buf, ext);
}
