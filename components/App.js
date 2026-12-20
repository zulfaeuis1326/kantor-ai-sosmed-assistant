"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { STAFF, ST } from "@/components/officeEngine";
import { Hasil, Portrait, ResultBody } from "@/components/Results";

const Office3D = dynamic(() => import("@/components/Office3D"), { ssr: false, loading: () => <div className="stage loading" /> });

const INTRO = {
  ide: ["Kasih topik atau niche, nanti aku carikan ide konten yang lagi naik.", "Contoh: kopi susu untuk mahasiswa"],
  naskah: ["Tempel ide, sebut platform dan durasi. Aku tulis naskahnya.", "Contoh: ide nomor 3, TikTok 30 detik"],
  video: ["Tempel naskah, aku jadikan storyboard video yang bisa langsung diputar.", "Tempel naskah di sini"],
  gambar: ["Kasih brief, aku buatkan carousel siap unduh.", "Contoh: 5 tips seduh kopi di rumah, warna hangat"],
  marketing: ["Tempel naskah atau ide, aku racik caption, hashtag, dan jam posting.", "Tempel naskah di sini"],
};
const NEXT = { ide: ["naskah"], naskah: ["video", "gambar", "marketing"], marketing: [] };
const TXT = { siaga: "siaga di meja", kerja: "sedang bekerja", ngobrol: "lagi ngobrol", makan: "lagi makan", ngopi: "lagi ngopi", istirahat: "lagi istirahat", game: "lagi main game", jalan: "lagi jalan", selesai: "baru selesai", error: "ada kendala" };
const staff = (id) => STAFF.find((s) => s.id === id);

const Icon = ({ d }) => <svg viewBox="0 0 24 24" aria-hidden="true">{d.map((p, i) => <path key={i} d={p} />)}</svg>;
const ICONS = {
  kantor: ["M3 21V10l9-7 9 7v11z", "M9.5 21v-6h5v6"],
  hasil: ["M5 3h10l4 4v14H5z", "M14 3v5h5", "M8 12h8", "M8 16h6"],
  jadwal: ["M4 6h16v14H4z", "M4 10h16", "M8 3v5", "M16 3v5"],
  out: ["M15 4h4v16h-4", "M10 8l-4 4 4 4", "M6 12h10"],
  set: ["M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z", "M19 12l2-1-1-3-2 .3-1.3-1.3L17 5l-3-1-1 2h-2L10 4 7 5l.3 2L6 8.3 4 8 3 11l2 1v0l-2 1 1 3 2-.3 1.3 1.3L7 19l3 1 1-2h2l1 2 3-1-.3-2 1.3-1.3 2 .3 1-3z"],
};

async function run(agent, input, team) {
  const r = await fetch("/api/run", { method: "POST", body: JSON.stringify({ agent, input, team }) });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error);
  return j;
}

// ---------- Kantor ----------
function Kantor({ toast }) {
  const office = useRef();
  const [sel, setSel] = useState("ide"), [busy, setBusy] = useState({}), [outs, setOuts] = useState({}), [errs, setErrs] = useState({}), [inputs, setInputs] = useState({}), [ts, setTs] = useState({});
  const [counts, setCounts] = useState({}), [live, setLive] = useState(null), [hl, setHl] = useState(null);
  const s = staff(sel);

  useEffect(() => {
    const t = setInterval(() => { setCounts(office.current?.counts() || {}); setLive(office.current?.status(sel)); }, 500);
    return () => clearInterval(t);
  }, [sel]);
  useEffect(() => { office.current?.select(sel); }, [sel]);

  const choose = (id, focus) => { setSel(id); office.current?.select(id, focus); };
  // Satu karyawan mengerjakan satu tugas. Mengembalikan hasil, atau melempar error.
  const exec = async (id, input, team) => {
    setInputs((x) => ({ ...x, [id]: input }));
    setBusy((b) => ({ ...b, [id]: true })); setErrs((e) => ({ ...e, [id]: "" }));
    office.current?.work(id);
    try {
      const { out, t } = await run(id, input, team);
      setOuts((o) => ({ ...o, [id]: out })); setTs((x) => ({ ...x, [id]: t })); office.current?.done(id, true);
      return out;
    } catch (e) {
      setErrs((x) => ({ ...x, [id]: e.message })); office.current?.done(id, false);
      throw e;
    } finally { setBusy((b) => ({ ...b, [id]: false })); }
  };
  const go = () => exec(sel, inputs[sel] || "").then(() => toast(`${s.n} selesai. Hasilnya sudah siap.`), () => {});

  // Kerjakan semua tim: Ide -> Naskah -> (Video, Gambar, Marketing bersamaan).
  const [brief, setBrief] = useState(""), [team, setTeam] = useState(null), [mode, setMode] = useState("tim");
  const mark = (id, v) => setTeam((t) => ({ ...t, st: { ...t.st, [id]: v } }));
  const runTeam = async () => {
    const b = brief.trim(); if (!b) return;
    setTeam({ step: 1, st: { ide: "antri", naskah: "antri", video: "antri", gambar: "antri", marketing: "antri" } });
    const tid = "t" + Date.now();
    const one = async (id, input) => { mark(id, "kerja"); try { const o = await exec(id, input, tid); mark(id, "selesai"); return o; } catch (e) { mark(id, "gagal"); throw e; } };
    try {
      choose("ide");
      const ide = await one("ide", b);
      setTeam((t) => ({ ...t, step: 2 })); choose("naskah");
      const naskah = await one("naskah", `Brief: ${b}\n\nIde dari Rina:\n${ide}\n\nPilih SATU ide terkuat yang paling cocok dengan brief, sebutkan pilihanmu, lalu tulis naskahnya.`);
      setTeam((t) => ({ ...t, step: 3 }));
      const jobs = [["video", `Naskah:\n${naskah}`], ["gambar", `Brief: ${b}\n\nJadikan inti naskah ini carousel:\n${naskah}`], ["marketing", `Brief: ${b}\n\nNaskah:\n${naskah}`]];
      // mulai berjeda supaya tidak semua berdiri bersamaan
      const res = await Promise.allSettled(jobs.map(([id, inp], i) => new Promise((r) => setTimeout(r, i * 1500)).then(() => one(id, inp))));
      const bad = res.filter((r) => r.status === "rejected").length;
      toast(bad ? `Tim selesai, ${bad} tugas ada kendala.` : "Semua tim selesai. Klik karyawan untuk melihat hasilnya.");
    } catch { toast("Alur tim berhenti karena ada kendala. Lihat panel karyawan."); }
    setTeam((t) => ({ ...t, step: 4 }));
  };
  const teamRunning = team && team.step < 4;
  const pass = (to) => { setInputs((x) => ({ ...x, [to]: outs[sel] })); choose(to, true); toast(`Hasil ${s.n} diteruskan ke ${staff(to).n}.`); };

  const working = Object.keys(busy).filter((k) => busy[k]);
  const chip = working.length ? working.map((k) => staff(k).n).join(", ") + " sedang bekerja" : "Tim sedang santai";
  const out = outs[sel];
  const talk = busy[sel] ? s.msg : errs[sel] ? "Maaf Bos, ada kendala. Detailnya di bawah." : out ? "Sudah selesai, hasilnya di bawah ya." : live && live.st !== "siaga" ? `Aku ${TXT[live.st]}. ${INTRO[sel][0]}` : INTRO[sel][0];

  return (
    <div className="view">
      <header className="top rise">
        <h2>Kantor</h2>
        <ProviderSwitch toast={toast} />
        <span className={"chip" + (working.length ? " live" : "")}><i />{chip}</span>
      </header>

      <div className="office">
        <section className="rise" style={{ "--d": 2 }}>
          <div className="card stagecard"><Office3D ref={office} onSelect={(id) => { setMode("satu"); choose(id); }} /></div>
          <div className="legend">
            <div className="chips">{Object.entries(ST).filter(([k]) => !["selesai", "error"].includes(k) || counts[k]).map(([k, [name, col]]) => (
              <button key={k} className={hl && hl !== k ? "dim" : ""} onClick={() => setHl(office.current?.highlight(k))}><i style={{ background: col }} />{name}<b>{counts[k] || 0}</b></button>
            ))}</div>
            <span className="zoom"><button className="btn sm ghost" aria-label="Perkecil" onClick={() => office.current?.zoom(0.8)}>−</button><button className="btn sm ghost" aria-label="Perbesar" onClick={() => office.current?.zoom(1.25)}>+</button><button className="btn sm ghost" onClick={() => office.current?.center()}>Pusatkan</button></span>
          </div>
        </section>

        <aside className="card panel rise" style={{ "--d": 3, "--team": mode === "satu" ? s.team : undefined }} key={mode === "tim" ? "tim" : sel}>
          <div className="crew" role="group" aria-label="Pilih karyawan">
            {STAFF.map((x) => (
              <button key={x.id} className={"mate" + (mode === "satu" && sel === x.id ? " on" : "")} style={{ "--team": x.team }} onClick={() => { setMode("satu"); choose(x.id, true); }} title={`${x.n} · ${x.r}`} aria-label={`${x.n}, ${x.r}${busy[x.id] ? ", sedang bekerja" : ""}`}>
                <Portrait s={x} size={36} /><b>{x.n}</b>
                {busy[x.id] && <em className="pulse" />}
              </button>
            ))}
          </div>
          <div className="seg" role="tablist" aria-label="Cara kerja">
            <button role="tab" aria-selected={mode === "tim"} className={mode === "tim" ? "on" : ""} onClick={() => setMode("tim")}>Semua tim</button>
            <button role="tab" aria-selected={mode === "satu"} className={mode === "satu" ? "on" : ""} onClick={() => setMode("satu")}>Per karyawan</button>
          </div>
          {mode === "tim" ? (
            <>
              <div className="who"><span className="faces">{STAFF.map((x) => <Portrait key={x.id} s={x} size={34} />)}</span><div><h3>Seluruh tim</h3><div className="hint">Ide, naskah, lalu video, gambar, dan marketing</div></div></div>
              <label htmlFor="brief">Brief untuk seluruh tim</label>
              <textarea id="brief" value={brief} onChange={(e) => setBrief(e.target.value)} placeholder="Contoh: promo kopi susu gula aren untuk mahasiswa, TikTok 30 detik" maxLength={2000} />
              <button className="btn pri wide" disabled={teamRunning || !brief.trim()} onClick={runTeam}>
                {teamRunning ? <>Tim sedang bekerja<span className="dots"><i /><i /><i /></span></> : "Kerjakan semua tim"}
              </button>
              {team && (
                <ol className="steps" aria-live="polite">
                  {[["Riset ide", ["ide"]], ["Tulis naskah", ["naskah"]], ["Produksi bersamaan", ["video", "gambar", "marketing"]]].map(([label, ids], i) => (
                    <li key={label} className={team.step > i + 1 ? "done" : team.step === i + 1 ? "now" : ""}>
                      <span className="n">{i + 1}</span><b>{label}</b>
                      <span className="who-row">{ids.map((id) => <button key={id} className={"wchip " + (team.st[id] || "")} onClick={() => choose(id, true)} title={`Lihat hasil ${staff(id).n}`}><Portrait s={staff(id)} size={22} />{staff(id).n}<small>{team.st[id]}</small></button>)}</span>
                    </li>
                  ))}
                </ol>
              )}
            </>
          ) : (
            <>
              <div className="who"><Portrait s={s} /><div><h3>{s.n}</h3><div className="hint">{s.r}</div></div></div>
              <div className="talk" key={talk}>
                {talk}{busy[sel] && <span className="dots"><i /><i /><i /></span>}
              </div>
              <label htmlFor="task">Tugas untuk {s.n}</label>
              <textarea id="task" value={inputs[sel] || ""} onChange={(e) => setInputs((x) => ({ ...x, [sel]: e.target.value }))} placeholder={INTRO[sel][1]} />
              <button className="btn pri wide" disabled={busy[sel] || !(inputs[sel] || "").trim()} onClick={go}>
                {busy[sel] ? <>Sedang dikerjakan<span className="dots"><i /><i /><i /></span></> : `Kirim ke ${s.n}`}
              </button>
              {errs[sel] && <div className="err">{errs[sel]}</div>}
            </>
          )}
        </aside>
      </div>

      {out && (
        <section className="card result" key={sel + JSON.stringify(out).length}>
          <div className="rhead">
            <Portrait s={s} size={34} /><h3>Hasil {s.n}</h3>
            <span className="grow" />
            {typeof out === "string" && <button className="btn sm ghost" onClick={() => { navigator.clipboard.writeText(out); toast("Disalin."); }}>Salin</button>}
            {typeof out === "string" && (NEXT[sel] || []).map((to) => <button key={to} className="btn sm" onClick={() => pass(to)}>Teruskan ke {staff(to).n}</button>)}
          </div>
          <ResultBody agent={sel} out={out} t={ts[sel]} onChange={(o) => setOuts((x) => ({ ...x, [sel]: o }))} />
        </section>
      )}
    </div>
  );
}

// ---------- Jadwal ----------
function Jadwal({ toast }) {
  const [list, setList] = useState([]), [f, setF] = useState({ date: "", platform: "Instagram", caption: "" });
  useEffect(() => { fetch("/api/db").then((r) => r.json()).then(setList); }, []);
  const save = (l) => { setList(l); fetch("/api/db", { method: "PUT", body: JSON.stringify(l) }); };
  const fmt = (d) => new Date(d).toLocaleString("id-ID", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  return (
    <div className="view">
      <header className="top rise"><h2>Jadwal konten</h2><span className="hint">Pengingat lokal. Posting otomatis belum ada.</span></header>
      <div className="split">
        <div className="card pad rise" style={{ "--d": 1 }}>
          <div className="fld"><label htmlFor="jd">Waktu</label><input id="jd" type="datetime-local" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></div>
          <div className="fld"><label>Platform</label>
            <div className="opts">{["Instagram", "TikTok", "YouTube", "X", "LinkedIn"].map((p) => <button key={p} className={f.platform === p ? "on" : ""} onClick={() => setF({ ...f, platform: p })}>{p}</button>)}</div></div>
          <div className="fld"><label htmlFor="jc">Caption atau judul</label><textarea id="jc" value={f.caption} onChange={(e) => setF({ ...f, caption: e.target.value })} /></div>
          <button className="btn pri" disabled={!f.date || !f.caption.trim()} onClick={() => { save([...list, f].sort((a, b) => a.date.localeCompare(b.date))); setF({ ...f, caption: "" }); toast("Masuk jadwal."); }}>Tambah ke jadwal</button>
        </div>
        <div className="list">
          {!list.length && <div className="card empty rise" style={{ "--d": 2 }}><h3>Belum ada jadwal</h3><p className="hint">Tambahkan konten pertama dari form di samping.</p></div>}
          {list.map((x, i) => (
            <div className="card it rise" key={x.date + i} style={{ "--d": i + 2 }}>
              <small>{fmt(x.date)}</small><span className="pill">{x.platform}</span>
              <p>{x.caption}</p>
              <button className="btn sm bad" onClick={() => save(list.filter((_, j) => j !== i))}>Hapus</button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ---------- Pengaturan ----------
const useSettings = () => {
  const [s, setS] = useState(null);
  const load = () => fetch("/api/settings").then((r) => r.json()).then(setS);
  useEffect(() => { load(); const f = () => load(); addEventListener("settings-changed", f); return () => removeEventListener("settings-changed", f); }, []);
  return s;
};
const putSettings = async (body) => { await fetch("/api/settings", { method: "PUT", body: JSON.stringify(body) }); dispatchEvent(new Event("settings-changed")); };
const ready = (p) => p.hasKey || p.noKey;

// Dropdown cepat di header kantor: ganti otak karyawan tanpa buka Pengaturan.
function ProviderSwitch({ toast }) {
  const s = useSettings();
  if (!s) return null;
  const list = s.providers.filter((p) => ready(p) || p.id === s.active);
  return (
    <label className="switch">
      <span>Otak AI</span>
      <select value={s.active} onChange={async (e) => { await putSettings({ active: e.target.value }); toast("Sekarang pakai " + s.providers.find((p) => p.id === e.target.value).name + "."); }}>
        {list.map((p) => <option key={p.id} value={p.id}>{p.name}{p.model ? ` · ${p.model}` : ""}</option>)}
      </select>
    </label>
  );
}

// Kunci layanan media (bukan otak AI): Pexels untuk foto/video stok gratis.
function MediaKeys({ s, toast }) {
  const [k, setK] = useState("");
  return (
    <div className="card pad narrow rise" style={{ "--d": 2, marginTop: 16 }}>
      <h3 className="cardtitle">Kunci media</h3>
      <div className="fld">
        <label htmlFor="px">API key Pexels {s.hasPexels && <span className="pill pass">terisi</span>}</label>
        <div className="row">
          <input id="px" type="password" autoComplete="off" value={k} onChange={(e) => setK(e.target.value)} placeholder={s.hasPexels ? "Kosongkan untuk tetap pakai key lama" : "Tempel API key Pexels"} />
          <button className="btn sm" disabled={!k.trim()} onClick={async () => { await putSettings({ pexels: k }); setK(""); toast("Key Pexels tersimpan."); }}>Simpan</button>
        </div>
        <p className="hint">Gratis: daftar di pexels.com/api, lalu salin key-nya. Dipakai untuk mencari foto dan video stok per adegan.</p>
      </div>
      <p className="hint">Gambar AI memakai key Google Gemini di atas dan <b>berbayar</b> (perlu billing aktif di Google AI Studio).</p>
    </div>
  );
}

function Pengaturan({ toast }) {
  const s = useSettings();
  const [edit, setEdit] = useState(null), [form, setForm] = useState({}), [models, setModels] = useState([]), [mErr, setMErr] = useState(""), [loading, setLoading] = useState(false);
  const id = edit || s?.active, p = s?.providers.find((x) => x.id === id);
  useEffect(() => { if (p) { setForm({ key: "", model: p.model, baseUrl: p.baseUrl }); setModels([]); setMErr(""); } }, [id, s]);
  const loadModels = async () => {
    setLoading(true); setMErr("");
    const r = await fetch("/api/models?p=" + id), j = await r.json();
    setLoading(false);
    if (!r.ok) return setMErr(j.error);
    setModels(j); if (!form.model && j.length) setForm((f) => ({ ...f, model: j[0] }));
  };
  useEffect(() => { if (p && ready(p)) loadModels(); }, [id, p?.hasKey]);
  if (!s || !p) return null;
  const save = async (makeActive) => {
    await putSettings({ ...(makeActive ? { active: id } : {}), profiles: { [id]: form } });
    toast(makeActive ? `${p.name} dipakai sekarang.` : "Tersimpan.");
  };
  const opts = models.includes(form.model) || !form.model ? models : [form.model, ...models];
  return (
    <div className="view">
      <header className="top rise"><h2>Pengaturan</h2></header>
      <div className="card pad narrow rise" style={{ "--d": 1 }}>
        <div className="fld">
          <label htmlFor="pv">Provider</label>
          <select id="pv" value={id} onChange={(e) => setEdit(e.target.value)}>
            {s.providers.map((x) => <option key={x.id} value={x.id}>{x.name}{x.id === s.active ? " (dipakai)" : ready(x) ? " (siap)" : ""}</option>)}
          </select>
        </div>
        {p.editUrl || p.noKey ? (
          <div className="fld"><label htmlFor="bu">Base URL</label><input id="bu" value={form.baseUrl || ""} onChange={(e) => setForm({ ...form, baseUrl: e.target.value })} placeholder="https://.../v1" disabled={!p.editUrl} /></div>
        ) : null}
        {!p.noKey && (
          <div className="fld">
            <label htmlFor="ak">API key {p.hasKey && <span className="pill pass">terisi</span>}</label>
            <input id="ak" type="password" autoComplete="off" value={form.key || ""} onChange={(e) => setForm({ ...form, key: e.target.value })} placeholder={p.hasKey ? "Kosongkan untuk tetap pakai key lama" : "Tempel API key"} />
          </div>
        )}
        <div className="fld">
          <label htmlFor="md">Model</label>
          <div className="row">
            {opts.length ? (
              <select id="md" value={form.model || ""} onChange={(e) => setForm({ ...form, model: e.target.value })}>{opts.map((m) => <option key={m}>{m}</option>)}</select>
            ) : (
              <input id="md" value={form.model || ""} onChange={(e) => setForm({ ...form, model: e.target.value })} placeholder="Simpan key dulu, lalu muat daftar model" />
            )}
            <button className="btn sm ghost" disabled={loading || !ready(p)} onClick={loadModels}>{loading ? "Memuat…" : "Muat ulang"}</button>
          </div>
          {mErr && <div className="err">{mErr}</div>}
        </div>
        <div className="row">
          <button className="btn pri" onClick={() => save(true)}>Simpan dan pakai</button>
          {id !== s.active && <button className="btn" onClick={() => save(false)}>Simpan saja</button>}
        </div>
        <p className="hint">Key disimpan di <code>data/settings.json</code> di komputer ini dan tidak dikirim balik ke browser. Tiap provider menyimpan key dan model sendiri.</p>
      </div>
      <MediaKeys s={s} toast={toast} />
    </div>
  );
}


export default function App() {
  const [view, setView] = useState("kantor"), [t, setT] = useState(null);
  const tt = useRef();
  const toast = (msg) => { setT({ msg, k: Date.now() }); clearTimeout(tt.current); tt.current = setTimeout(() => setT(null), 3200); };
  const NAV = [["kantor", "Kantor"], ["hasil", "Hasil"], ["jadwal", "Jadwal"], ["set", "Pengaturan"]];
  return (
    <div className="shell">
      <nav className="dock" aria-label="Navigasi">
        <b className="brand">Kantor<br />Konten AI</b>
        {NAV.map(([id, name]) => <button key={id} className={view === id ? "on" : ""} aria-current={view === id ? "page" : undefined} onClick={() => setView(id)}><Icon d={ICONS[id]} />{name}</button>)}
        <button className="out" onClick={async () => { await fetch("/api/auth", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "logout" }) }); location.reload(); }}><Icon d={ICONS.out} />Keluar</button>
      </nav>
      <main>
        {/* Kantor tetap terpasang agar karyawan tidak reset saat pindah tab */}
        <div hidden={view !== "kantor"}><Kantor toast={toast} /></div>
        {view === "hasil" && <Hasil toast={toast} />}
        {view === "jadwal" && <Jadwal toast={toast} />}
        {view === "set" && <Pengaturan toast={toast} />}
      </main>
      {t && <div className="toast" key={t.k} role="status">{t.msg}</div>}
    </div>
  );
}
