import { guard } from "@/lib/auth";
import { save, wavDur } from "@/lib/media";
import { speak } from "@/lib/tts";

// POST { text, voice } -> simpan WAV ke media, balas { id, dur }
export async function POST(req) {
  const deny = guard(req); if (deny) return deny;
  const { text, voice } = (await req.json().catch(() => null)) || {};
  if (typeof text !== "string" || !text.trim() || text.length > 1500) return Response.json({ error: "Teks narasi kosong atau terlalu panjang." }, { status: 400 });
  try {
    const audio = await speak(text, voice);
    return Response.json({ id: save(audio, "wav"), dur: wavDur(audio) });
  } catch (e) { return Response.json({ error: e.message, retry: e.retry }, { status: e.status === 429 ? 429 : 502 }); }
}
