"use client";
import dynamic from "next/dynamic";
import { useState } from "react";

const Office3D = dynamic(() => import("./Office3D"), { ssr: false, loading: () => <div className="stage loading" /> });
const MIN = 10;

function greet() {
  const h = new Date().getHours();
  return "Selamat " + (h >= 4 && h < 11 ? "pagi" : h < 15 ? "siang" : h < 18 ? "sore" : "malam") + ", Bos.";
}

export default function Login({ setup }) {
  const [pw, setPw] = useState(""), [pw2, setPw2] = useState(""), [show, setShow] = useState(false);
  const [err, setErr] = useState(""), [wait, setWait] = useState(false);

  const submit = async (e) => {
    e.preventDefault(); setErr("");
    if (setup && pw.length < MIN) return setErr(`Password minimal ${MIN} karakter.`);
    if (setup && pw !== pw2) return setErr("Kedua password belum sama.");
    if (!pw) return setErr("Isi password dulu.");
    setWait(true);
    const r = await fetch("/api/auth", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: setup ? "setup" : "login", password: pw }) });
    const j = await r.json().catch(() => ({}));
    if (r.ok) return location.reload();
    setWait(false); setErr(j.error || "Gagal masuk."); setPw(""); setPw2("");
  };

  return (
    <div className="login">
      <div className="scene rise">
        <div className="card stagecard"><Office3D /></div>
        <p>Tim kamu sudah siap kerja.</p>
      </div>
      <div className="formside">
        <form className="card pad loginbox rise" style={{ "--d": 1 }} onSubmit={submit} noValidate>
          <div className="logo">Kantor Konten AI</div>
          <h1>{setup ? "Buat kunci kantor" : greet()}</h1>
          <p className="sub">{setup ? "Pertama kali dibuka. Buat password pemilik untuk melindungi API key dan data kamu." : "Masukkan password untuk melihat apa yang dikerjakan tim."}</p>
          {err && <div className="err" role="alert">{err}</div>}
          {/* username tersembunyi agar password manager bisa menyimpan akun ini */}
          <input type="text" name="username" autoComplete="username" value="pemilik" readOnly hidden />
          <div className="fld">
            <label htmlFor="pw">Password</label>
            <div className="pw">
              <input id="pw" type={show ? "text" : "password"} autoComplete={setup ? "new-password" : "current-password"} value={pw} onChange={(e) => setPw(e.target.value)} autoFocus aria-describedby={setup ? "pwhint" : undefined} />
              <button type="button" onClick={() => setShow(!show)} aria-pressed={show}>{show ? "Sembunyikan" : "Tampilkan"}</button>
            </div>
            {setup && <p className="hint" id="pwhint">Minimal {MIN} karakter. Kalimat pendek yang mudah diingat lebih kuat daripada kata acak.</p>}
          </div>
          {setup && (
            <div className="fld">
              <label htmlFor="pw2">Ulangi password</label>
              <input id="pw2" type={show ? "text" : "password"} autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} />
            </div>
          )}
          <button className="btn pri wide" disabled={wait}>{wait ? "Membuka pintu kantor…" : setup ? "Buat dan masuk" : "Masuk ke kantor"}</button>
          <p className="hint fine">Lupa password? Hapus <code>data/auth.json</code> di folder aplikasi, lalu buka lagi untuk membuat password baru.</p>
        </form>
      </div>
    </div>
  );
}
