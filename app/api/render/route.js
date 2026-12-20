import { guard } from "@/lib/auth";
import { validId } from "@/lib/media";
import { renderJob, startRender } from "@/lib/render";

const okScene = (s) => s && typeof s.text === "string" && s.text.length < 300 && (!s.vo || (typeof s.vo === "string" && s.vo.length < 1500))
  && (!s.voId || validId(s.voId)) && (!s.media || validId(s.media.id));

// POST { scenes, sub } -> { job }
export async function POST(req) {
  const deny = guard(req); if (deny) return deny;
  const { scenes, sub } = (await req.json().catch(() => null)) || {};
  if (!Array.isArray(scenes) || !scenes.length || scenes.length > 20 || !scenes.every(okScene)) return Response.json({ error: "Data adegan tidak valid." }, { status: 400 });
  const clean = scenes.map(({ text, vo, bg, seconds, voId, voDur, media }) => ({ text, vo, bg, seconds: Number(seconds) || 3, voId, voDur: Number(voDur) || 0, media: media && { id: media.id, type: media.type === "video" ? "video" : "image" } }));
  return Response.json({ job: startRender({ scenes: clean, sub: !!sub }, new URL(req.url).port || "3000") });
}

// GET ?job=... -> status, progress (0-1), file
export async function GET(req) {
  const deny = guard(req); if (deny) return deny;
  const j = renderJob(new URL(req.url).searchParams.get("job"));
  return j ? Response.json(j) : Response.json({ error: "Job tidak ditemukan" }, { status: 404 });
}
