// Voiceover lewat Gemini TTS. Butuh key Google Gemini di Pengaturan (tidak harus provider aktif).
import { getSettings } from "./llm";

export const VOICES = { Kore: "Perempuan, tegas", Aoede: "Perempuan, hangat", Puck: "Laki-laki, ceria", Charon: "Laki-laki, berat" };
const MODELS = ["gemini-3.8-flash-tts", "gemini-3.1-flash-tts-preview"]; // dicoba berurutan

// PCM 16-bit mono -> WAV (sebagian model mengirim audio/l16 mentah)
function wav(pcm, rate) {
  const h = Buffer.alloc(44);
  h.write("RIFF", 0); h.writeUInt32LE(36 + pcm.length, 4); h.write("WAVE", 8); h.write("fmt ", 12);
  h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(rate, 24);
  h.writeUInt32LE(rate * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write("data", 36); h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}

export async function speak(text, voice) {
  const key = getSettings().profiles.gemini.key;
  if (!key) throw new Error("Voiceover butuh API key Google Gemini (menu Pengaturan).");
  const body = JSON.stringify({
    contents: [{ parts: [{ text }] }], // hanya narasi: instruksi gaya di sini ikut dibacakan model
    generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICES[voice] ? voice : "Kore" } } } },
  });
  let last = "";
  for (const m of MODELS) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, { method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": key }, body });
    const j = await r.json().catch(() => ({}));
    const d = j?.candidates?.[0]?.content?.parts?.find((p) => p.inlineData)?.inlineData;
    if (r.ok && d) {
      const buf = Buffer.from(d.data, "base64");
      if (/wav/i.test(d.mimeType)) return buf;
      return wav(buf, Number(/rate=(\d+)/.exec(d.mimeType)?.[1]) || 24000);
    }
    last = (Array.isArray(j) ? j[0] : j)?.error?.message || `TTS ${r.status}`;
    if (r.status === 429) { const e = new Error(last); e.status = 429; e.retry = Number(/retry in ([\d.]+)s/i.exec(last)?.[1]) || 20; throw e; }
    if (r.status !== 404) break; // 404 = model tidak ada, coba model berikutnya
  }
  throw new Error(last);
}
