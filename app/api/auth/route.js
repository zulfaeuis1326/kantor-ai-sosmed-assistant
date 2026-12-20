import { cookies } from "next/headers";
import { COOKIE, MIN_PW, checkPassword, clearFails, cookieOpts, createSession, destroySession, isSetup, locked, noteFail, sameOrigin, setPassword } from "@/lib/auth";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// POST { action: "setup" | "login" | "logout", password }
export async function POST(req) {
  if (!sameOrigin(req)) return Response.json({ error: "Origin ditolak" }, { status: 403 });
  const { action, password = "" } = await req.json().catch(() => ({}));
  const jar = await cookies();

  if (action === "logout") {
    destroySession(jar.get(COOKIE)?.value); jar.delete(COOKIE);
    return Response.json({ ok: true });
  }
  if (typeof password !== "string" || password.length > 200) return Response.json({ error: "Password tidak valid." }, { status: 400 });

  if (action === "setup") {
    // hanya boleh sekali, saat belum ada pemilik
    if (isSetup()) return Response.json({ error: "Pemilik sudah dibuat. Silakan masuk." }, { status: 409 });
    if (password.length < MIN_PW) return Response.json({ error: `Password minimal ${MIN_PW} karakter.` }, { status: 400 });
    await setPassword(password);
  } else if (action === "login") {
    const m = locked(req);
    if (m) return Response.json({ error: `Terlalu banyak percobaan. Coba lagi dalam ${m} menit.` }, { status: 429 });
    if (!(await checkPassword(password))) {
      noteFail(req); await sleep(600);
      return Response.json({ error: "Password salah." }, { status: 401 });
    }
    clearFails(req);
  } else return Response.json({ error: "Aksi tidak dikenal." }, { status: 400 });

  jar.set(COOKIE, createSession(), cookieOpts(req));
  return Response.json({ ok: true });
}
