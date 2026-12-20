// Login satu pemilik. Password di-hash scrypt + salt, session acak disimpan sebagai hash SHA-256.
// Reset password: hapus data/auth.json dan data/sessions.json, lalu buka aplikasi untuk setup ulang.
import crypto from "crypto";
import { cookies } from "next/headers";
import { read, write } from "./store";

export const COOKIE = "kai_session";
const TTL = 7 * 24 * 3600 * 1000; // 7 hari
const SCRYPT = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
export const MIN_PW = 10;

const sha = (s) => crypto.createHash("sha256").update(s).digest("hex");
const scrypt = (pw, salt) => new Promise((res, rej) => crypto.scrypt(pw, salt, 64, SCRYPT, (e, k) => (e ? rej(e) : res(k))));

export const isSetup = () => !!read("auth", null)?.hash;

export async function setPassword(pw) {
  const salt = crypto.randomBytes(16);
  write("auth", { salt: salt.toString("hex"), hash: (await scrypt(pw, salt)).toString("hex") });
  write("sessions", {}); // ganti password = semua session lama keluar
}

export async function checkPassword(pw) {
  const a = read("auth", null);
  if (!a?.hash) return false;
  const got = await scrypt(String(pw), Buffer.from(a.salt, "hex")), want = Buffer.from(a.hash, "hex");
  return got.length === want.length && crypto.timingSafeEqual(got, want);
}

function sessions() {
  const now = Date.now(), all = read("sessions", {});
  for (const k in all) if (all[k].exp < now) delete all[k];
  return all;
}
export function createSession() {
  const token = crypto.randomBytes(32).toString("base64url"), all = sessions();
  all[sha(token)] = { exp: Date.now() + TTL };
  write("sessions", all);
  return token;
}
export function destroySession(token) {
  if (!token) return;
  const all = sessions(); delete all[sha(token)]; write("sessions", all);
}
export function validToken(token) {
  return !!token && !!sessions()[sha(token)];
}
export async function isAuthed() {
  return validToken((await cookies()).get(COOKIE)?.value);
}
export const cookieOpts = (req) => ({
  httpOnly: true, sameSite: "strict", path: "/", maxAge: TTL / 1000,
  secure: new URL(req.url).protocol === "https:",
});

// Tolak request lintas situs (CSRF): Origin harus sama dengan Host.
export function sameOrigin(req) {
  if (["GET", "HEAD"].includes(req.method)) return true;
  const o = req.headers.get("origin");
  try { return !!o && new URL(o).host === req.headers.get("host"); } catch { return false; }
}

// Dipanggil di awal setiap API route. Mengembalikan Response error, atau null kalau boleh lanjut.
export function guard(req) {
  if (!sameOrigin(req)) return Response.json({ error: "Origin ditolak" }, { status: 403 });
  const token = req.cookies?.get?.(COOKIE)?.value ?? /(?:^|;\s*)kai_session=([^;]+)/.exec(req.headers.get("cookie") || "")?.[1];
  if (!validToken(token)) return Response.json({ error: "Belum login" }, { status: 401 });
  return null;
}

// Batas percobaan login: 5 gagal per IP -> kunci 15 menit.
const fails = new Map();
const ipOf = (req) => req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "lokal";
export function locked(req) {
  const f = fails.get(ipOf(req));
  return f && f.until > Date.now() ? Math.ceil((f.until - Date.now()) / 60000) : 0;
}
export function noteFail(req) {
  const ip = ipOf(req), f = fails.get(ip) || { n: 0, until: 0 };
  f.n++; if (f.n >= 5) { f.until = Date.now() + 15 * 60000; f.n = 0; }
  fails.set(ip, f);
}
export const clearFails = (req) => fails.delete(ipOf(req));
