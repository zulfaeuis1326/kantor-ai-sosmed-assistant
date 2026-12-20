import fs from "fs";
import path from "path";
import { guard } from "@/lib/auth";
import { DIR, validId } from "@/lib/media";
import { read, write } from "@/lib/store";

export async function GET(req) {
  const deny = guard(req); if (deny) return deny;
  return Response.json(read("history", []));
}

// PUT { t, agent, out } -> simpan perubahan hasil video (voiceover & media per adegan) atau carousel (foto per slide)
export async function PUT(req) {
  const deny = guard(req); if (deny) return deny;
  const { t, agent, out } = (await req.json().catch(() => null)) || {};
  const list = agent === "video" ? out?.scenes : agent === "gambar" ? out?.slides : null;
  if (!Array.isArray(list) || list.length > 20 || JSON.stringify(out).length > 50000) return Response.json({ error: "Data tidak valid." }, { status: 400 });
  const hist = read("history", []), it = hist.find((h) => h.t === t && h.agent === agent);
  if (!it) return Response.json({ error: "Hasil tidak ditemukan." }, { status: 404 });
  it.out = out; write("history", hist);
  return Response.json({ ok: true });
}

// DELETE { all: true } atau { items: [{ t, agent }] } -> hapus hasil + file media yang tidak dipakai lagi
export async function DELETE(req) {
  const deny = guard(req); if (deny) return deny;
  const b = (await req.json().catch(() => null)) || {};
  const del = new Set(Array.isArray(b.items) ? b.items.slice(0, 500).map((x) => `${x?.t}|${x?.agent}`) : []);
  if (b.all !== true && !del.size) return Response.json({ error: "Tidak ada yang dihapus." }, { status: 400 });
  const keep = b.all === true ? [] : read("history", []).filter((h) => !del.has(`${h.t}|${h.agent}`));
  write("history", keep);
  return Response.json({ ok: true, files: cleanMedia(keep) });
}

// Hapus file media yang tidak dirujuk riwayat mana pun. File < 10 menit dibiarkan (upload/render yang sedang berjalan).
function cleanMedia(hist) {
  if (!fs.existsSync(DIR)) return 0;
  const used = new Set();
  for (const h of hist) for (const s of h.out?.scenes || []) { if (s.voId) used.add(s.voId); if (s.media?.id) used.add(s.media.id); }
    for (const s of h.out?.slides || []) if (s.photo) used.add(s.photo);
  let n = 0;
  for (const f of fs.readdirSync(DIR)) {
    const p = path.join(DIR, f);
    if (!validId(f) || used.has(f) || Date.now() - fs.statSync(p).mtimeMs < 10 * 60000) continue;
    fs.unlinkSync(p); n++;
  }
  return n;
}
