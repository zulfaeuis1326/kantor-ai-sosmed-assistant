import { read, write } from "@/lib/store";
import { guard } from "@/lib/auth";

const ok = (x) => x && typeof x.date === "string" && x.date.length < 40 && typeof x.platform === "string" && x.platform.length < 30 && typeof x.caption === "string" && x.caption.length < 5000;

// Hanya kalender konten. GET daftar, PUT ganti seluruh daftar.
export async function GET(req) { const deny = guard(req); if (deny) return deny; return Response.json(read("calendar", [])); }
export async function PUT(req) {
  const deny = guard(req); if (deny) return deny;
  const list = await req.json().catch(() => null);
  if (!Array.isArray(list) || list.length > 1000 || !list.every(ok)) return Response.json({ error: "harus array" }, { status: 400 });
  write("calendar", list);
  return Response.json({ ok: true });
}
