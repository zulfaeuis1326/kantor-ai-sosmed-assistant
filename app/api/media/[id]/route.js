import fs from "fs";
import { guard } from "@/lib/auth";
import { MIME, filePath, tokenOk } from "@/lib/media";

// Kirim file media. Boleh dengan session login, atau token render (untuk Chrome renderer). Mendukung Range untuk video.
export async function GET(req, { params }) {
  const { id } = await params, url = new URL(req.url);
  if (!tokenOk(url.searchParams.get("rt"))) { const deny = guard(req); if (deny) return deny; }
  const p = filePath(id);
  if (!p || !fs.existsSync(p)) return Response.json({ error: "Tidak ditemukan" }, { status: 404 });
  const size = fs.statSync(p).size, type = MIME[id.split(".").pop()];
  const base = { "content-type": type, "accept-ranges": "bytes", "cache-control": "private, max-age=3600", "x-content-type-options": "nosniff",
    ...(url.searchParams.has("download") ? { "content-disposition": `attachment; filename="${id}"` } : {}) };
  const m = /bytes=(\d*)-(\d*)/.exec(req.headers.get("range") || "");
  if (m) {
    const start = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2])), end = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
    if (start >= size || start > end) return new Response(null, { status: 416, headers: { "content-range": `bytes */${size}` } });
    return new Response(fs.createReadStream(p, { start, end }), { status: 206, headers: { ...base, "content-range": `bytes ${start}-${end}/${size}`, "content-length": String(end - start + 1) } });
  }
  return new Response(fs.createReadStream(p), { headers: { ...base, "content-length": String(size) } });
}
