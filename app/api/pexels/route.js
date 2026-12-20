import { guard } from "@/lib/auth";
import { fetchTo, mediaKeys } from "@/lib/media";

const key = () => { const k = mediaKeys().pexels; if (!k) throw new Error("API key Pexels belum diisi (menu Pengaturan)."); return k; };

// GET ?q=...&type=photo|video -> daftar kandidat vertikal
export async function GET(req) {
  const deny = guard(req); if (deny) return deny;
  const u = new URL(req.url), q = (u.searchParams.get("q") || "").slice(0, 100), video = u.searchParams.get("type") === "video";
  if (!q.trim()) return Response.json({ error: "Kata kunci kosong." }, { status: 400 });
  try {
    const r = await fetch(`https://api.pexels.com/${video ? "videos/" : "v1/"}search?per_page=12&orientation=portrait&query=${encodeURIComponent(q)}`, { headers: { authorization: key() } });
    const j = await r.json();
    if (!r.ok) throw new Error(j.error || `Pexels ${r.status}`);
    const items = video
      ? (j.videos || []).map((v) => {
          const f = (v.video_files || []).filter((x) => x.file_type === "video/mp4").sort((a, b) => Math.abs((a.height || 0) - 1920) - Math.abs((b.height || 0) - 1920))[0];
          return f && { id: v.id, type: "video", thumb: v.image, src: f.link, by: v.user?.name, dur: v.duration };
        }).filter(Boolean)
      : (j.photos || []).map((p) => ({ id: p.id, type: "image", thumb: p.src.medium, src: p.src.large2x || p.src.original, by: p.photographer }));
    return Response.json(items);
  } catch (e) { return Response.json({ error: e.message }, { status: 400 }); }
}

// POST { src } -> unduh ke penyimpanan lokal, hanya dari domain Pexels
export async function POST(req) {
  const deny = guard(req); if (deny) return deny;
  const { src, type } = (await req.json().catch(() => null)) || {};
  try {
    const id = await fetchTo(String(src), ["pexels.com"], 80);
    return Response.json({ id, type: type === "video" ? "video" : "image" });
  } catch (e) { return Response.json({ error: e.message }, { status: 400 }); }
}
