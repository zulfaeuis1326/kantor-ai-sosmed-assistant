import { getSettings, PRESETS } from "@/lib/llm";
import { read, write } from "@/lib/store";
import { guard } from "@/lib/auth";

const str = (v, max) => (typeof v === "string" && v.length <= max ? v : undefined);

// Key tidak pernah dikirim ke browser, hanya status terisi atau belum.
export async function GET(req) {
  const deny = guard(req); if (deny) return deny;
  const s = getSettings();
  return Response.json({
    active: s.active,
    hasPexels: !!read("settings", {}).media?.pexels,
    providers: Object.entries(PRESETS).map(([id, p]) => ({
      id, name: p.name, model: s.profiles[id].model, baseUrl: s.profiles[id].baseUrl,
      hasKey: !!s.profiles[id].key, noKey: !!p.noKey, editUrl: !!p.editUrl,
    })),
  });
}

// Body: { active?, profiles?: { [id]: { key?, model?, baseUrl? } } }. Key kosong = key lama dipakai.
export async function PUT(req) {
  const deny = guard(req); if (deny) return deny;
  const b = (await req.json().catch(() => null)) || {}, cur = getSettings();
  const profiles = {};
  for (const id of Object.keys(PRESETS)) {
    const c = cur.profiles[id], n = b.profiles?.[id] || {};
    let url = (str(n.baseUrl, 300) ?? c.baseUrl).trim();
    if (url && !/^https?:\/\//i.test(url)) return Response.json({ error: "Base URL harus http:// atau https://" }, { status: 400 });
    profiles[id] = { key: str(n.key, 500)?.trim() || c.key, model: (str(n.model, 200) ?? c.model).trim(), baseUrl: url };
  }
  const media = { ...(read("settings", {}).media || {}) };
  if (str(b.pexels, 200)?.trim()) media.pexels = b.pexels.trim();
  write("settings", { active: PRESETS[b.active] ? b.active : cur.active, profiles, media });
  return Response.json({ ok: true });
}
