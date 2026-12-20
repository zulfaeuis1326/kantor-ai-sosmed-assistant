"use client";
// Tampilan hasil kerja karyawan: teks (markdown), video storyboard + voiceover, carousel gambar, dan halaman Hasil.
import { useEffect, useMemo, useState } from "react";
import { Player } from "@remotion/player";
import { FPS, LEAD, Movie, TAIL, sceneFrames, totalFrames } from "@/remotion/Movie";
import { STAFF } from "./officeEngine";

export const staff = (id) => STAFF.find((s) => s.id === id);
// warna dari AI masuk ke style/atribut SVG: hanya terima hex (cegah injeksi)
export const hex = (c, d) => (/^#[0-9a-f]{3,8}$/i.test(c || "") ? c : d);

export function Portrait({ s, size = 58 }) {
  return <div className="por" style={{ background: s.team, "--sk": s.sk, "--hr": s.st === "cap" ? s.cap : s.hr, width: size, height: size }}><s /></div>;
}

// ---------- Markdown ringan (tanpa innerHTML) ----------
function inline(t, k = 0) {
  return t.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*\s][^*]*\*)/g).map((p, i) =>
    p.startsWith("**") && p.endsWith("**") && p.length > 4 ? <strong key={k + "-" + i}>{p.slice(2, -2)}</strong>
    : p.startsWith("`") && p.endsWith("`") && p.length > 2 ? <code key={k + "-" + i}>{p.slice(1, -1)}</code>
    : p.startsWith("*") && p.endsWith("*") && p.length > 2 ? <em key={k + "-" + i}>{p.slice(1, -1)}</em>
    : p);
}
export function Markdown({ text }) {
  const out = [], lines = String(text).replace(/\r/g, "").split("\n");
  let list = null, para = [];
  const flushP = () => { if (para.length) out.push(<p key={out.length}>{inline(para.join(" "), out.length)}</p>); para = []; };
  const flushL = () => { if (list) out.push(list.ord ? <ol key={out.length}>{list.items}</ol> : <ul key={out.length}>{list.items}</ul>); list = null; };
  for (const raw of lines) {
    const l = raw.trim(); let m;
    if (!l) { flushP(); flushL(); continue; }
    if ((m = /^(#{1,4})\s+(.*)/.exec(l))) { flushP(); flushL(); const H = m[1].length <= 2 ? "h3" : "h4"; out.push(<H key={out.length}>{inline(m[2].replace(/\*\*/g, ""))}</H>); continue; }
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(l)) { flushP(); flushL(); out.push(<hr key={out.length} />); continue; }
    if ((m = /^(?:[-*•]\s+|(\d+)[.)]\s+)(.*)/.exec(l))) {
      flushP(); const ord = !!m[1];
      if (!list || list.ord !== ord) { flushL(); list = { ord, items: [] }; }
      list.items.push(<li key={list.items.length}>{inline(m[2], list.items.length)}</li>); continue;
    }
    flushL(); para.push(l);
  }
  flushP(); flushL();
  return <div className="md">{out}</div>;
}

// ---------- Video (Remotion) + voiceover + media per adegan + render MP4 ----------
const VOICES = [["Kore", "Perempuan, tegas"], ["Aoede", "Perempuan, hangat"], ["Puck", "Laki-laki, ceria"], ["Charon", "Laki-laki, berat"]];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const media = (id) => "/api/media/" + encodeURIComponent(id);
async function api(url, opt) {
  const r = await fetch(url, opt), j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(j.error || `Gagal (${r.status})`); e.status = r.status; e.retry = j.retry; throw e; }
  return j;
}
const post = (url, body) => api(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

// Gabung WAV per adegan (format sama) jadi satu file, dengan jeda yang sama seperti di video.
async function mergeWav(ids) {
  const parts = await Promise.all(ids.map((id) => fetch(media(id)).then((r) => r.arrayBuffer())));
  const pcm = (buf) => { const v = new DataView(buf); let o = 12; while (o < v.byteLength - 8) { const id = String.fromCharCode(v.getUint8(o), v.getUint8(o + 1), v.getUint8(o + 2), v.getUint8(o + 3)), n = v.getUint32(o + 4, true); if (id === "data") return new Uint8Array(buf, o + 8, Math.min(n, v.byteLength - o - 8)); o += 8 + n + (n % 2); } return new Uint8Array(0); };
  const rate = new DataView(parts[0]).getUint32(24, true), gap = (s) => new Uint8Array(Math.round(s * rate * 2) & ~1);
  const chunks = parts.flatMap((p) => [gap(LEAD / FPS), pcm(p), gap(TAIL)]);
  const len = chunks.reduce((n, c) => n + c.length, 0), out = new Uint8Array(44 + len); out.set(new Uint8Array(parts[0], 0, 44));
  const v = new DataView(out.buffer); v.setUint32(4, 36 + len, true); v.setUint32(40, len, true);
  let o = 44; chunks.forEach((c) => { out.set(c, o); o += c.length; });
  return new Blob([out], { type: "audio/wav" });
}

// Pilih media untuk satu adegan: upload, stok Pexels, atau gambar AI (berbayar).
function MediaPicker({ s, onPick, onClose, imageOnly }) {
  const [mode, setMode] = useState("upload"), [q, setQ] = useState(s.visual || s.text || ""), [kind, setKind] = useState("photo");
  const [list, setList] = useState(null), [busy, setBusy] = useState(""), [err, setErr] = useState(""), [prompt, setPrompt] = useState(s.visual ? `${s.visual}, ${s.text}` : s.text || ""), [paid, setPaid] = useState(false);
  const run = async (label, fn) => { setBusy(label); setErr(""); try { await fn(); } catch (e) { setErr(e.message); } setBusy(""); };
  const upload = (file) => run("Mengunggah…", async () => { const fd = new FormData(); fd.append("file", file); onPick(await api("/api/media", { method: "POST", body: fd })); });
  const search = () => run("Mencari…", async () => setList(await api(`/api/pexels?type=${kind}&q=${encodeURIComponent(q)}`)));
  const choose = (it) => run("Mengunduh dari Pexels…", async () => onPick(await post("/api/pexels", { src: it.src, type: it.type })));
  const gen = () => run("Membuat gambar AI…", async () => onPick(await post("/api/aiimage", { prompt, confirm: true })));
  return (
    <div className="picker">
      <div className="ptabs" role="tablist">
        {[["upload", "Upload sendiri"], ["pexels", "Stok Pexels"], ["ai", "Gambar AI"]].map(([id, n]) => <button key={id} role="tab" aria-selected={mode === id} className={mode === id ? "on" : ""} onClick={() => setMode(id)}>{n}{id === "ai" && <em className="paid">berbayar</em>}</button>)}
        <span className="grow" /><button className="btn sm ghost" onClick={onClose}>Tutup</button>
      </div>
      {mode === "upload" && (
        <label className="drop">
          <input type="file" accept={imageOnly ? "image/jpeg,image/png,image/webp" : "image/jpeg,image/png,image/webp,video/mp4,video/webm"} onChange={(e) => e.target.files[0] && upload(e.target.files[0])} />
          <b>{imageOnly ? "Pilih foto" : "Pilih foto atau video"}</b><span className="hint">{imageOnly ? "JPG, PNG, WEBP, maks 60 MB. Foto persegi paling pas." : "JPG, PNG, WEBP, MP4, WEBM, maks 60 MB. Foto vertikal paling pas."}</span>
        </label>
      )}
      {mode === "pexels" && (
        <>
          <div className="row">
            <input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && search()} aria-label="Kata kunci Pexels" />
            {!imageOnly && <select value={kind} onChange={(e) => { setKind(e.target.value); setList(null); }} aria-label="Jenis"><option value="photo">Foto</option><option value="video">Video</option></select>}
            <button className="btn sm" onClick={search} disabled={!!busy}>Cari</button>
          </div>
          {list && (list.length ? (
            <div className="pgrid">{list.map((it) => (
              <button key={it.id} onClick={() => choose(it)} disabled={!!busy} title={it.by ? `oleh ${it.by}` : ""}>
                <img src={it.thumb} alt="" loading="lazy" />{it.type === "video" && <span className="dur">{it.dur}s</span>}
              </button>))}
            </div>) : <p className="hint">Tidak ada hasil. Coba kata kunci bahasa Inggris.</p>)}
          <p className="hint">Foto dan video dari Pexels, gratis dipakai. Hasil pilihan diunduh ke komputer ini.</p>
        </>
      )}
      {mode === "ai" && (
        <>
          <p className="paidnote">Mode ini <b>berbayar</b>. Butuh billing aktif di Google AI Studio, ada biaya per gambar sesuai tarif Google.</p>
          <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} aria-label="Deskripsi gambar" />
          <label className="check"><input type="checkbox" checked={paid} onChange={(e) => setPaid(e.target.checked)} /> Saya paham ini memakai kuota berbayar</label>
          <button className="btn sm pri" disabled={!paid || !prompt.trim() || !!busy} onClick={gen}>Buat gambar</button>
        </>
      )}
      {busy && <p className="hint" aria-live="polite">{busy}</p>}
      {err && <div className="err">{err}</div>}
    </div>
  );
}

export function VideoOut({ out, t, onChange }) {
  const [scenes, setScenes] = useState(out.scenes || []);
  const [voice, setVoice] = useState(out.voice || "Kore"), [sub, setSub] = useState(true), [wait, setWait] = useState(""), [err, setErr] = useState("");
  const [pick, setPick] = useState(null), [render, setRender] = useState(null), [wavUrl, setWavUrl] = useState("");
  useEffect(() => () => wavUrl && URL.revokeObjectURL(wavUrl), [wavUrl]);
  const hasVo = scenes.length && scenes.every((s) => s.voId);
  const frames = totalFrames(scenes);

  // simpan ke riwayat supaya voiceover & media tidak hilang saat halaman dibuka lagi
  const commit = (next, extra = {}) => {
    setScenes(next); const o = { ...out, ...extra, scenes: next }; onChange?.(o);
    if (t) fetch("/api/history", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ t, agent: "video", out: o }) });
  };

  // Rekam narasi per adegan. Kuota gratis Gemini terbatas per menit: kalau kena batas, tunggu lalu ulang.
  const makeVo = async () => {
    setErr(""); const next = scenes.map((s) => ({ ...s }));
    try {
      for (let i = 0; i < next.length; i++) {
        for (let tries = 0; ; tries++) {
          setWait(`Merekam adegan ${i + 1} dari ${next.length}…`);
          try { const r = await post("/api/tts", { text: next[i].vo || next[i].text, voice }); next[i].voId = r.id; next[i].voDur = r.dur; break; }
          catch (e) {
            if (e.status !== 429 || tries >= 4) throw e;
            for (let w = Math.ceil(e.retry || 20); w > 0; w--) { setWait(`Batas kuota gratis, lanjut dalam ${w} detik…`); await sleep(1000); }
          }
        }
      }
      commit(next, { voice }); setWavUrl("");
    } catch (e) { setErr(e.message); }
    setWait("");
  };
  const downloadWav = async () => { const url = wavUrl || URL.createObjectURL(await mergeWav(scenes.map((s) => s.voId))); setWavUrl(url); const a = document.createElement("a"); a.href = url; a.download = "voiceover.wav"; a.click(); };

  const startRender = async () => {
    setErr("");
    try {
      const { job } = await post("/api/render", { scenes, sub });
      setRender({ status: "menyiapkan", progress: 0 });
      for (;;) {
        await sleep(1500);
        const j = await api("/api/render?job=" + job); setRender(j);
        if (j.status === "selesai" || j.status === "gagal") break;
      }
    } catch (e) { setErr(e.message); setRender(null); }
  };
  const browserSpeak = () => { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(scenes.map((s) => s.vo || s.text).join(" ")); u.lang = "id-ID"; speechSynthesis.speak(u); };

  return (
    <div className="vidwrap">
      <div className="vleft">
        <div className="phone">
          <Player component={Movie} inputProps={{ scenes, sub }} durationInFrames={frames} fps={FPS} compositionWidth={1080} compositionHeight={1920} controls loop style={{ width: "100%", aspectRatio: "9/16" }} />
        </div>
        <div className="vo card">
          <b>Ekspor</b>
          <button className="btn pri" disabled={render && !["selesai", "gagal"].includes(render.status)} onClick={startRender}>{render?.status === "selesai" ? "Render ulang MP4" : "Render MP4"}</button>
          {render && render.status !== "selesai" && render.status !== "gagal" && (
            <div className="prog" role="progressbar" aria-valuenow={Math.round(render.progress * 100)} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${Math.round(render.progress * 100)}%` }} /><span>{render.status} {render.status === "merender" ? Math.round(render.progress * 100) + "%" : "…"}</span></div>
          )}
          {render?.status === "gagal" && <div className="err">Render gagal: {render.error}</div>}
          {render?.status === "selesai" && <a className="btn" href={media(render.file) + "?download=1"} download>Unduh MP4</a>}
          <p className="hint">Render pertama mengunduh Chrome Headless (~100 MB), jadi lebih lama.</p>
        </div>
      </div>
      <div className="vside">
        {out.title && <h4 className="vtitle">{out.title}</h4>}
        <div className="vo card">
          <b>Voiceover</b>
          <div className="row">
            <select aria-label="Suara narator" value={voice} onChange={(e) => setVoice(e.target.value)}>{VOICES.map(([v, d]) => <option key={v} value={v}>{v} · {d}</option>)}</select>
            <button className="btn sm pri" disabled={!!wait} onClick={makeVo}>{hasVo ? "Rekam ulang" : "Buat voiceover"}</button>
          </div>
          <label className="check"><input type="checkbox" checked={sub} onChange={(e) => setSub(e.target.checked)} /> Tampilkan subtitle</label>
          {wait && <div className="hint" aria-live="polite">{wait}</div>}
          {hasVo && !wait && <div className="row"><span className="hint">Direkam per adegan: tiap adegan sepanjang suaranya.</span><button className="btn sm ghost" onClick={downloadWav}>Unduh WAV</button></div>}
          {err && <div className="err">{err} {!hasVo && <button className="btn sm ghost" onClick={browserSpeak}>Dengarkan pakai suara browser</button>}</div>}
        </div>
        <ol className="scenes">{scenes.map((s, i) => (
          <li key={i} style={{ "--d": i }}>
            <button className="thumb" onClick={() => setPick(pick === i ? null : i)} aria-label={`Pilih media adegan ${i + 1}`}>
              {s.media ? (s.media.type === "video" ? <video src={media(s.media.id)} muted /> : <img src={media(s.media.id)} alt="" />) : <span>+ media</span>}
            </button>
            <div className="sbody">
              <span className="sec">{(sceneFrames(s) / FPS).toFixed(1)}s</span>
              <b>{s.text}</b>{s.vo && <p>{s.vo}</p>}
              {s.media && <button className="link" onClick={() => commit(scenes.map((x, j) => (j === i ? { ...x, media: undefined } : x)))}>Hapus media</button>}
            </div>
            {pick === i && <MediaPicker s={s} onClose={() => setPick(null)} onPick={(m) => { commit(scenes.map((x, j) => (j === i ? { ...x, media: m } : x))); setPick(null); }} />}
          </li>))}
        </ol>
      </div>
    </div>
  );
}

// ---------- Gambar ----------
const wrap = (t, n) => String(t || "").split(" ").reduce((l, w) => { const c = l[l.length - 1]; c !== undefined && (c + " " + w).length <= n ? (l[l.length - 1] = c + " " + w) : l.push(w); return l; }, []);
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
// photo: URL (tampilan) atau data URL (unduh PNG). Font sistem saja: SVG yang dijadikan gambar tidak bisa memuat web font.
function svgOf(s, i, n, photo) {
  const fg = photo ? "#FFFFFF" : hex(s.fg, "#ffffff"), bg = hex(s.bg, "#2B1B14");
  const H = wrap(s.headline, 24), B = wrap(s.body, 46), hs = 62, bs = 30, hl = hs * 1.14, bl = bs * 1.5, gap = 30;
  const block = H.length * hl + gap + B.length * bl;
  const top = photo ? 1080 - 150 - block : Math.max(220, (1080 - block) / 2 - 10);
  const text = (arr, y0, size, lh, attrs) => arr.map((l, k) => `<text x="96" y="${(y0 + k * lh).toFixed(0)}" font-size="${size}" fill="${fg}" ${attrs}>${esc(l)}</text>`).join("");
  const sans = `font-family="Helvetica, Arial, sans-serif"`;
  const back = photo
    ? `<image href="${esc(photo)}" width="1080" height="1080" preserveAspectRatio="xMidYMid slice"/><defs><linearGradient id="sh${i}" x1="0" y1="0" x2="0" y2="1"><stop offset=".3" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".8"/></linearGradient></defs><rect width="1080" height="1080" fill="url(#sh${i})"/>`
    : `<circle cx="960" cy="120" r="260" fill="${fg}" opacity=".06"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080"><rect width="1080" height="1080" fill="${bg}"/>${back}`
    + `<rect x="96" y="${(top - 34).toFixed(0)}" width="52" height="5" rx="2.5" fill="${fg}" opacity=".85"/>`
    + text(H, top + hs * 0.82, hs, hl, `font-weight="700" letter-spacing="-0.5" font-family="Georgia, 'Times New Roman', serif"`)
    + text(B, top + H.length * hl + gap + bs * 0.8, bs, bl, `font-weight="400" opacity=".86" ${sans}`)
    + `<text x="96" y="1012" font-size="22" fill="${fg}" opacity=".55" letter-spacing="1" ${sans}>${i + 1} / ${n}</text></svg>`;
}
const toDataUrl = (url) => fetch(url).then((r) => r.blob()).then((b) => new Promise((res) => { const f = new FileReader(); f.onload = () => res(f.result); f.readAsDataURL(b); }));
async function downloadPng(s, i, n) {
  const photo = s.photo ? await toDataUrl(media(s.photo)) : null;
  const img = new Image();
  img.onload = () => { const c = document.createElement("canvas"); c.width = c.height = 1080; c.getContext("2d").drawImage(img, 0, 0); const a = document.createElement("a"); a.download = `slide-${i + 1}.png`; a.href = c.toDataURL("image/png"); a.click(); };
  img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svgOf(s, i, n, photo));
}
export function ImageOut({ out, t, onChange }) {
  const [slides, setSlides] = useState(out.slides || []), [pick, setPick] = useState(null), n = slides.length;
  // simpan ke riwayat supaya foto tidak hilang saat halaman dibuka lagi
  const commit = (next) => {
    setSlides(next); const o = { ...out, slides: next }; onChange?.(o);
    if (t) fetch("/api/history", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ t, agent: "gambar", out: o }) });
  };
  const setPhoto = (i, id) => commit(slides.map((x, j) => (j === i ? { ...x, photo: id } : x)));
  return (
    <div className="slides">{slides.map((s, i) => (
      <figure key={i} style={{ "--d": i }}>
        <div dangerouslySetInnerHTML={{ __html: svgOf(s, i, n, s.photo && media(s.photo)).replace("<svg ", '<svg viewBox="0 0 1080 1080" ').replace(/width="1080" height="1080"/, "") }} />
        <figcaption>
          <span>{i + 1}/{n}</span>
          <button className="btn sm ghost" onClick={() => setPick(pick === i ? null : i)}>{s.photo ? "Ganti foto" : "Tambah foto"}</button>
          {s.photo && <button className="btn sm ghost" onClick={() => setPhoto(i, undefined)} aria-label={`Hapus foto slide ${i + 1}`}>Hapus foto</button>}
          <button className="btn sm ghost" onClick={() => downloadPng(s, i, n)}>Unduh PNG</button>
        </figcaption>
        {pick === i && <MediaPicker imageOnly s={{ text: s.headline }} onClose={() => setPick(null)} onPick={(m) => { setPhoto(i, m.id); setPick(null); }} />}
      </figure>))}
    </div>
  );
}

export function ResultBody({ agent, out, t, onChange }) {
  if (agent === "video" && out?.scenes) return <VideoOut key={t} out={out} t={t} onChange={onChange} />;
  if (agent === "gambar" && out?.slides) return <ImageOut key={t} out={out} t={t} onChange={onChange} />;
  return <Markdown text={typeof out === "string" ? out : JSON.stringify(out, null, 2)} />;
}

// ---------- Halaman Hasil ----------
const ago = (t) => {
  const m = Math.round((Date.now() - t) / 60000);
  return m < 1 ? "baru saja" : m < 60 ? `${m} menit lalu` : m < 1440 ? `${Math.round(m / 60)} jam lalu` : new Date(t).toLocaleDateString("id-ID", { day: "numeric", month: "short" });
};
const asText = (agent, out) => typeof out === "string" ? out
  : agent === "video" ? (out.scenes || []).map((s, i) => `${i + 1}. ${s.text}\n   VO: ${s.vo || "-"}`).join("\n")
  : (out.slides || []).map((s, i) => `${i + 1}. ${s.headline}\n   ${s.body}`).join("\n");

export function Hasil({ toast }) {
  const [items, setItems] = useState(null), [filter, setFilter] = useState("semua"), [cur, setCur] = useState(null), [tab, setTab] = useState(null);
  useEffect(() => { fetch("/api/history").then((r) => r.json()).then((j) => setItems(Array.isArray(j) ? j : [])); }, []);

  // satu "proyek tim" = semua hasil dengan id tim yang sama
  const groups = useMemo(() => {
    const g = [], byTeam = {};
    for (const it of items || []) {
      if (filter !== "semua" && it.agent !== filter) continue;
      if (it.team && filter === "semua") {
        if (!byTeam[it.team]) { byTeam[it.team] = { key: it.team, team: true, t: it.t, items: [] }; g.push(byTeam[it.team]); }
        byTeam[it.team].items.push(it);
      } else g.push({ key: String(it.t) + it.agent, t: it.t, items: [it] });
    }
    g.forEach((x) => x.items.sort((a, b) => STAFF.findIndex((s) => s.id === a.agent) - STAFF.findIndex((s) => s.id === b.agent)));
    return g;
  }, [items, filter]);
  const sel = groups.find((g) => g.key === cur) || groups[0];
  const it = sel && (sel.items.find((x) => x.agent === tab) || sel.items[0]);
  const brief = sel?.team ? sel.items.find((x) => x.agent === "ide")?.input : null;

  const copy = () => { navigator.clipboard.writeText(asText(it.agent, it.out)); toast("Disalin."); };
  const download = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([asText(it.agent, it.out)], { type: "text/markdown" }));
    a.download = `${staff(it.agent).n}-${new Date(it.t).toISOString().slice(0, 10)}.md`; a.click();
  };

  // hapus permanen: riwayat + file voiceover/media yang tidak dipakai lagi
  const remove = async (all) => {
    const what = all ? `SEMUA ${items.length} hasil kerja` : sel.team ? `proyek tim ini (${sel.items.length} hasil)` : "hasil ini";
    if (!confirm(`Hapus ${what} beserta file voiceover dan medianya? Tidak bisa dibatalkan.`)) return;
    const r = await fetch("/api/history", { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify(all ? { all: true } : { items: sel.items.map(({ t, agent }) => ({ t, agent })) }) });
    if (!r.ok) return toast("Gagal menghapus.");
    setItems((xs) => (all ? [] : xs.filter((x) => !sel.items.includes(x)))); setCur(null); setTab(null);
    toast(all ? "Semua hasil dihapus." : "Hasil dihapus.");
  };

  return (
    <div className="view">
      <header className="top rise">
        <h2>Hasil kerja</h2>
        {!!items?.length && <button className="btn sm ghost danger" onClick={() => remove(true)}>Hapus semua</button>}
        <div className="opts" role="group" aria-label="Saring per karyawan">
          <button className={filter === "semua" ? "on" : ""} aria-pressed={filter === "semua"} onClick={() => setFilter("semua")}>Semua</button>
          {STAFF.map((s) => <button key={s.id} className={filter === s.id ? "on" : ""} aria-pressed={filter === s.id} onClick={() => setFilter(s.id)}>{s.n}</button>)}
        </div>
      </header>
      {items && !groups.length ? (
        <div className="card empty rise"><h3>Belum ada hasil</h3><p className="hint">Kirim tugas ke karyawan atau jalankan seluruh tim dari Kantor.</p></div>
      ) : (
        <div className="hasil">
          <div className="hlist rise" style={{ "--d": 1 }}>
            {groups.map((g) => (
              <button key={g.key} className={"hitem" + (sel === g ? " on" : "")} onClick={() => { setCur(g.key); setTab(null); }}>
                <span className="faces">{g.items.map((x) => <Portrait key={x.agent} s={staff(x.agent)} size={g.team ? 24 : 32} />)}</span>
                <span className="htxt">
                  <small>{g.team ? "Proyek tim" : `${staff(g.items[0].agent).n} · ${staff(g.items[0].agent).r}`} · {ago(g.t)}</small>
                  <b>{(g.team ? g.items.find((x) => x.agent === "ide")?.input : g.items[0].input)?.split("\n")[0].slice(0, 90) || "Tanpa judul"}</b>
                </span>
              </button>
            ))}
          </div>
          {it && (
            <article className="card viewer rise" style={{ "--d": 2 }} key={sel.key + it.agent}>
              {sel.team && (
                <div className="vtabs" role="tablist">
                  {sel.items.map((x) => (
                    <button key={x.agent} role="tab" aria-selected={x === it} className={x === it ? "on" : ""} style={{ "--team": staff(x.agent).team }} onClick={() => setTab(x.agent)}>
                      <Portrait s={staff(x.agent)} size={22} />{staff(x.agent).n}
                    </button>
                  ))}
                </div>
              )}
              <header className="vhead">
                <Portrait s={staff(it.agent)} size={44} />
                <div><h3>{staff(it.agent).n}</h3><span className="hint">{staff(it.agent).r} · {new Date(it.t).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })}</span></div>
                <span className="grow" />
                <button className="btn sm ghost" onClick={copy}>Salin</button>
                <button className="btn sm ghost" onClick={download}>Unduh .md</button>
                <button className="btn sm ghost danger" onClick={() => remove(false)}>{sel.team ? "Hapus proyek" : "Hapus"}</button>
              </header>
              {brief && <p className="brief"><b>Brief:</b> {brief}</p>}
              <details className="task"><summary>Lihat tugas yang dikirim</summary><Markdown text={it.input} /></details>
              <div className="vbody"><ResultBody agent={it.agent} out={it.out} t={it.t} onChange={(o) => setItems((xs) => xs.map((x) => (x === it ? { ...x, out: o } : x)))} /></div>
            </article>
          )}
        </div>
      )}
    </div>
  );
}
