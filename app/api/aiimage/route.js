import { guard } from "@/lib/auth";
import { getSettings } from "@/lib/llm";
import { EXT, save } from "@/lib/media";

const MODELS = ["gemini-3.1-flash-image", "gemini-3-pro-image", "gemini-nano-banana-3"]; // dicoba berurutan

// POST { prompt, confirm: true } -> gambar AI 9:16. Berbayar: butuh billing aktif di Google AI Studio.
export async function POST(req) {
  const deny = guard(req); if (deny) return deny;
  const { prompt, confirm } = (await req.json().catch(() => null)) || {};
  if (confirm !== true) return Response.json({ error: "Gambar AI berbayar. Konfirmasi dulu." }, { status: 400 });
  if (typeof prompt !== "string" || !prompt.trim() || prompt.length > 1000) return Response.json({ error: "Deskripsi gambar kosong atau terlalu panjang." }, { status: 400 });
  const key = getSettings().profiles.gemini.key;
  if (!key) return Response.json({ error: "Gambar AI butuh API key Google Gemini." }, { status: 400 });
  let last = "";
  for (const m of MODELS) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, {
      method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({ contents: [{ parts: [{ text: `Foto realistis, komposisi vertikal 9:16, tanpa teks: ${prompt}` }] }], generationConfig: { responseModalities: ["IMAGE"], imageConfig: { aspectRatio: "9:16" } } }),
    });
    const j = await r.json().catch(() => ({}));
    const d = j?.candidates?.[0]?.content?.parts?.find((p) => p.inlineData)?.inlineData;
    if (r.ok && d && EXT[d.mimeType]) return Response.json({ id: save(Buffer.from(d.data, "base64"), EXT[d.mimeType]), type: "image" });
    last = (Array.isArray(j) ? j[0] : j)?.error?.message || `Gambar AI ${r.status}`;
    if (r.status === 429) return Response.json({ error: "Kuota gambar AI habis atau billing belum aktif di Google AI Studio. Mode ini berbayar." }, { status: 429 });
    if (r.status !== 404) break;
  }
  return Response.json({ error: last }, { status: 502 });
}
