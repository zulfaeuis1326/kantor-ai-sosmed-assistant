import { read, write } from "./store";

// Satu profil per provider; masing-masing simpan key + model sendiri, jadi ganti provider tinggal pilih.
// Semua selain "anthropic" memakai format OpenAI (/chat/completions).
export const PRESETS = {
  anthropic: { name: "Claude (Anthropic)", model: "claude-sonnet-5-5" },
  gemini: { name: "Google Gemini", baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai", model: "gemini-flash-latest" },
  openai: { name: "OpenAI", baseUrl: "https://api.openai.com/v1", model: "" },
  openrouter: { name: "OpenRouter", baseUrl: "https://openrouter.ai/api/v1", model: "" },
  groq: { name: "Groq", baseUrl: "https://api.groq.com/openai/v1", model: "" },
  ollama: { name: "Ollama (lokal)", baseUrl: "http://localhost:11434/v1", model: "", noKey: true },
  custom: { name: "Lainnya (kompatibel OpenAI)", baseUrl: "", model: "", editUrl: true },
};

export function getSettings() {
  let s = read("settings", {});
  if (!s.profiles) {
    // format lama: { provider, anthropic:{key,model}, openai:{key,model,baseUrl} }
    const p = {};
    if (s.anthropic) p.anthropic = s.anthropic;
    if (s.openai?.key) {
      const id = Object.keys(PRESETS).find((k) => PRESETS[k].baseUrl && PRESETS[k].baseUrl === s.openai.baseUrl) || "custom";
      p[id] = s.openai;
    }
    const oldActive = s.provider === "openai" ? Object.keys(p).find((k) => k !== "anthropic") : "anthropic";
    s = { active: oldActive || "anthropic", profiles: p };
  }
  const profiles = {};
  for (const [id, pr] of Object.entries(PRESETS)) {
    const saved = s.profiles[id] || {};
    profiles[id] = {
      key: saved.key || (id === "anthropic" ? process.env.ANTHROPIC_API_KEY : id === "openai" ? process.env.OPENAI_API_KEY : "") || "",
      model: saved.model || pr.model,
      baseUrl: (pr.editUrl && saved.baseUrl) || pr.baseUrl || "",
    };
  }
  return { active: PRESETS[s.active] ? s.active : "anthropic", profiles };
}

function profile(id) {
  const s = getSettings(), pid = id || s.active, p = s.profiles[pid];
  if (!p.key && !PRESETS[pid].noKey) throw new Error(`API key ${PRESETS[pid].name} belum diisi (menu Pengaturan).`);
  return { id: pid, ...p };
}
const errOf = (j, status) => (Array.isArray(j) ? j[0] : j)?.error?.message || `API ${status}`; // Gemini: [{error}]
const oaHeaders = (p) => ({ "content-type": "application/json", ...(p.key ? { authorization: `Bearer ${p.key}` } : {}) });
const base = (p) => p.baseUrl.replace(/\/$/, "");

// Provider kadang menutup model lama dan menyebut penggantinya di pesan error
// (Gemini: "...use models/gemini-3.5-flash-lite..."). Pindah otomatis sekali, lalu simpan.
export async function chat(system, user) {
  try { return await chatOnce(system, user); }
  catch (e) {
    const m = /no longer available[\s\S]*?use models\/([\w.-]+)/i.exec(e.message);
    if (!m) throw e;
    // ubah model saja di file tersimpan (jangan menyalin key dari env ke file)
    const raw = read("settings", {}), s = getSettings();
    const prof = raw.profiles || {}, cur = prof[s.active] || { ...s.profiles[s.active] };
    if (!raw.profiles && s.active === "anthropic" && process.env.ANTHROPIC_API_KEY === cur.key) delete cur.key;
    write("settings", { ...raw, active: s.active, profiles: { ...prof, [s.active]: { ...cur, model: m[1] } } });
    return await chatOnce(system, user);
  }
}

async function chatOnce(system, user) {
  const p = profile();
  if (!p.model) throw new Error(`Model untuk ${PRESETS[p.id].name} belum dipilih (menu Pengaturan).`);
  if (p.id === "anthropic") {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": p.key, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model: p.model, max_tokens: 4096, system, messages: [{ role: "user", content: user }] }),
    });
    const j = await r.json();
    if (!r.ok) throw new Error(errOf(j, r.status));
    return j.content.map((b) => b.text || "").join("");
  }
  const r = await fetch(base(p) + "/chat/completions", {
    method: "POST", headers: oaHeaders(p),
    body: JSON.stringify({ model: p.model, messages: [{ role: "system", content: system }, { role: "user", content: user }] }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(errOf(j, r.status));
  return j.choices[0].message.content;
}

// Daftar model dari provider, untuk dropdown.
export async function listModels(id) {
  const p = profile(id);
  const r = p.id === "anthropic"
    ? await fetch("https://api.anthropic.com/v1/models?limit=100", { headers: { "x-api-key": p.key, "anthropic-version": "2023-06-01" } })
    : await fetch(base(p) + "/models", { headers: oaHeaders(p) });
  const j = await r.json();
  if (!r.ok) throw new Error(errOf(j, r.status));
  let ids = (j.data || []).map((m) => String(m.id).replace(/^models\//, ""));
  // buang model non-teks (gambar, suara, embedding) supaya daftar pendek
  ids = ids.filter((x) => !/embed|tts|audio|image|transcribe|live|robotics|whisper|dall-e|moderation|banana|computer-use/i.test(x));
  return [...new Set(ids)].sort();
}
