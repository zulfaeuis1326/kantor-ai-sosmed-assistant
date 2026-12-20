// Kantor 3D isometrik (vanilla three.js). Diadaptasi dari prototipe "Kantor Konten AI".
import * as T from "three";

export const STAFF = [
  { id: "ide", n: "Rina", r: "Riset & Ide", team: "#E08A3C", msg: "Mencari tren di web…", sk: "#F0C8A0", hr: "#3a2a20", st: "bun", top: "#6B8FB8", bt: "#4A5568", acc: "glasses", h: 1 },
  { id: "naskah", n: "Sari", r: "Penulis Naskah", team: "#5E9C4A", msg: "Menulis naskah…", sk: "#E8B98F", hr: "#6b3b1e", st: "long", top: "#E8A53A", bt: "#5B4636", acc: "phones", h: 0.96 },
  { id: "video", n: "Bayu", r: "Editor Video", team: "#3E6FA6", msg: "Menyusun storyboard…", sk: "#A8714A", hr: "#222", st: "cap", cap: "#3E6FA6", top: "#4E8B3A", bt: "#2B2F3A", acc: "", h: 1.04 },
  { id: "gambar", n: "Dimas", r: "Desainer Gambar", team: "#3F9C94", msg: "Mendesain carousel…", sk: "#C68E65", hr: "#16202D", st: "short", top: "#2F6B73", bt: "#3B3B4F", acc: "", h: 1.06 },
  { id: "marketing", n: "Maya", r: "Marketing", team: "#C2453D", msg: "Meracik caption…", sk: "#F0C8A0", hr: "#B05A7A", st: "scarf", top: "#EFE6D2", bt: "#3E4A6B", acc: "glasses", h: 0.98 },
];

export const ST = {
  kerja: ["Kerja", "#3E6FA6"], ngobrol: ["Ngobrol", "#3F9C94"], makan: ["Makan", "#E08A3C"], ngopi: ["Ngopi", "#8C6232"],
  istirahat: ["Istirahat", "#5E9C4A"], game: ["Main game", "#C2453D"], jalan: ["Jalan", "#8A8F98"], siaga: ["Siaga", "#B8A27A"],
  selesai: ["Selesai", "#D9A21B"], error: ["Kendala", "#A23B30"],
};

const RM = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const rnd = (a, b) => a + Math.random() * (b - a), pick = (a) => a[Math.floor(Math.random() * a.length)];
const sl = (ms) => new Promise((r) => setTimeout(r, RM ? Math.min(ms, 120) : ms));

const DESKS = [[3, 2.6], [7, 2.6], [11, 2.6], [3, 6.6], [7, 6.6], [11, 6.6]];
const N = { A1: [1, 5.2], A3: [3, 5.2], A5: [5, 5.2], A7: [7, 5.2], A9: [9, 5.2], A11: [11, 5.2], A14: [14, 5.2], B1: [1, 9.4], B3: [3, 9.4], B5: [5, 9.4], B7: [7, 9.4], B9: [9, 9.4], B11: [11, 9.4], B14: [14, 9.4], M: [14, 7.2], CH1: [13.2, 7.2], CH2: [14.8, 7.2], C: [14, 11.8],
  P: [16.3, 5.2], Q: [19.5, 5.2], BS: [19.5, 3.9], E1: [16.3, 9.4], E2: [19.5, 9.4], DD: [23, 9.4], F1: [16.3, 13.2], T1: [18.6, 13.2], T2: [21.6, 13.2], L1: [1, 13.6], S1: [3.2, 14.2], S2: [4.8, 14.2], GJ: [11, 12.2], G1: [10.6, 13.8], G2: [12.2, 13.8] };
DESKS.forEach(([x, z], i) => (N["D" + i] = [x, z + 1.1]));
const E = [["A1","A3"],["A3","A5"],["A5","A7"],["A7","A9"],["A9","A11"],["A11","A14"],["B1","B3"],["B3","B5"],["B5","B7"],["B7","B9"],["B9","B11"],["B11","B14"],["A1","B1"],["A5","B5"],["A9","B9"],["A14","M"],["M","B14"],["CH1","M"],["CH2","M"],["D0","A3"],["D1","A7"],["D2","A11"],["D3","B3"],["D4","B7"],["D5","B11"],["A14","P"],["P","Q"],["Q","BS"],["B14","E1"],["E1","E2"],["E2","DD"],["E1","F1"],["F1","T1"],["T1","T2"],["B1","L1"],["L1","S1"],["S1","S2"],["B11","GJ"],["GJ","G1"],["GJ","G2"],["B14","C"]];
const G = {};
E.forEach(([a, b]) => { (G[a] = G[a] || []).push(b); (G[b] = G[b] || []).push(a); });
function bfs(a, b) {
  if (a === b) return [a];
  const pr = { [a]: null }, q = [a];
  while (q.length) {
    const u = q.shift();
    for (const v of G[u] || []) if (!(v in pr)) {
      pr[v] = u;
      if (v === b) { const p = []; for (let x = b; x; x = pr[x]) p.unshift(x); return p; }
      q.push(v);
    }
  }
  return null;
}
const F = { E2: 0, T1: 0, T2: 0, S1: Math.PI, S2: Math.PI, G1: 0, G2: 0, BS: Math.PI, CH1: Math.PI / 2, CH2: -Math.PI / 2, D0: Math.PI, D1: Math.PI, D2: Math.PI, D3: Math.PI, D4: Math.PI, D5: Math.PI };
const SP = { ngopi: ["E2"], makan: ["T1", "T2"], istirahat: ["S1", "S2"], game: ["G1", "G2"] };
const AN = { ngopi: "drink", makan: "eat", istirahat: "rest", game: "play", ngobrol: "talk" };
// durasi aktivitas (detik). Dibuat panjang supaya kantor terasa tenang, bukan mondar-mandir.
const DUR = { ngopi: [25, 45], makan: [45, 90], istirahat: [30, 60], game: [25, 50], meja: [40, 90] };
const WALK = 0.4; // kecepatan jalan (unit/detik): langkah santai orang kantor pada skala ini
const CADENCE = 11; // ayunan kaki per unit jarak: langkah pendek dengan irama manusia (~1,4 langkah/detik), tidak meluncur
const SAY = { ngopi: ["Ngopi dulu", "Kopinya enak"], makan: ["Makan dulu ya"], istirahat: ["zzz…"], game: ["Satu ronde lagi"], ngobrol: ["Sudah makan?", "Lagi viral apa ya?", "Weekend ke mana?", "Ide bagus tuh"] };
const WAND = ["A14", "B14", "A5", "B9", "C", "E1", "A9"];
const wpick = (l) => { let s = l.reduce((a, b) => a + b[1], 0) * Math.random(); for (const [x, w] of l) { s -= w; if (s <= 0) return x; } return l[0][0]; };

export function createOffice(cv, tagsEl, { onSelect } = {}) {
  const M = {}, mat = (c) => M[c] || (M[c] = new T.MeshStandardMaterial({ color: c, roughness: 0.82, metalness: 0 }));
  const glass = new T.MeshLambertMaterial({ color: "#BFE3EE", transparent: true, opacity: 0.3 }), glow = (c) => new T.MeshBasicMaterial({ color: c });
  const sway = [];
  function bx(p, w, h, d, c, x, y, z, sh = 1, m) { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m || mat(c)); o.position.set(x, y, z); if (sh) o.castShadow = o.receiveShadow = true; p.add(o); return o; }
  function cy(p, r, h, c, x, y, z, seg = 10, r2) { const o = new T.Mesh(new T.CylinderGeometry(r2 || r, r, h, seg), mat(c)); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; }
  function plant(p, x, z, s = 1) {
    cy(p, 0.3 * s, 0.4 * s, "#A8573E", x, 0.2 * s, z);
    const a = new T.Mesh(new T.ConeGeometry(0.4 * s, 0.9 * s, 6), mat("#2F5F23")); a.position.set(x, 0.85 * s, z); a.castShadow = true; p.add(a);
    const b = new T.Mesh(new T.ConeGeometry(0.3 * s, 0.7 * s, 6), mat("#4E8B3A")); b.position.set(x, 1.35 * s, z); b.castShadow = true; p.add(b);
    sway.push(a, b);
  }
  const screens = [];
  // --- tekstur prosedural (tanpa file gambar) ---
  function canvasTex(w, h, draw, rep) {
    const cv2 = document.createElement("canvas"); cv2.width = w; cv2.height = h; draw(cv2.getContext("2d"), w, h);
    const tx = new T.CanvasTexture(cv2); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 4;
    if (rep) { tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.repeat.set(rep[0], rep[1]); }
    return tx;
  }
  const rnd2 = (a, b) => a + Math.random() * (b - a);
  const planks = canvasTex(512, 512, (g, w, h) => {
    const rows = 8, rh = h / rows;
    for (let r = 0; r < rows; r++) {
      let x = -rnd2(0, 200);
      while (x < w) {
        const len = rnd2(160, 300), l = rnd2(58, 68), hue = rnd2(28, 34);
        g.fillStyle = `hsl(${hue},45%,${l}%)`; g.fillRect(x, r * rh, len, rh);
        g.strokeStyle = `hsla(${hue},40%,35%,.12)`; g.lineWidth = 1;
        for (let i = 0; i < 5; i++) { const y = r * rh + rnd2(4, rh - 4); g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + len / 3, y + rnd2(-3, 3), x + (2 * len) / 3, y + rnd2(-3, 3), x + len, y); g.stroke(); }
        g.fillStyle = "rgba(70,40,20,.35)"; g.fillRect(x, r * rh, 2, rh);
        x += len;
      }
      g.fillStyle = "rgba(70,40,20,.3)"; g.fillRect(0, r * rh, w, 2);
    }
  }, [6, 4]);
  const carpet = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = "#8E959C"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? "255,255,255" : "0,0,0"},.06)`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    g.strokeStyle = "rgba(0,0,0,.12)"; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.strokeRect(0, 0, (w / 4) * i, h); g.strokeRect(0, 0, w, (h / 4) * i); }
  }, [3, 2]);
  const sky = canvasTex(256, 160, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#8EC3E6"); gr.addColorStop(0.75, "#DCEBF2"); gr.addColorStop(1, "#EEF3EC");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = "rgba(255,255,255,.85)"; [[50, 40], [170, 28], [120, 60]].forEach(([x, y]) => { g.beginPath(); g.ellipse(x, y, 34, 10, 0, 0, 7); g.ellipse(x + 18, y - 6, 22, 9, 0, 0, 7); g.fill(); });
    for (let x = 0; x < w; x += rnd2(18, 30)) { const bh = rnd2(20, 55); g.fillStyle = `rgba(110,135,150,${rnd2(0.35, 0.55)})`; g.fillRect(x, h - bh, rnd2(14, 26), bh); }
    g.fillStyle = "#7FA36A"; g.fillRect(0, h - 10, w, 10);
  });
  const paint = (c) => canvasTex(128, 128, (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.025})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }, [8, 2]);
  const tm = (map, extra = {}) => new T.MeshStandardMaterial({ map, roughness: 0.9, ...extra });

  let clock = null;
  function chair(sc, x, z, cushion, face = 0) {
    const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = face; sc.add(g);
    for (let i = 0; i < 5; i++) { const leg = bx(g, 0.04, 0.03, 0.3, "#2B2F3A", 0, 0.06, 0, 0); leg.geometry.translate(0, 0, 0.15); leg.rotation.y = (i / 5) * Math.PI * 2; cy(g, 0.035, 0.05, "#1F2328", Math.sin((i / 5) * Math.PI * 2) * 0.3, 0.03, Math.cos((i / 5) * Math.PI * 2) * 0.3, 6); }
    cy(g, 0.035, 0.34, "#3A3F47", 0, 0.24, 0, 8);
    bx(g, 0.5, 0.08, 0.48, cushion, 0, 0.45, 0); bx(g, 0.46, 0.5, 0.07, cushion, 0, 0.78, 0.26); bx(g, 0.06, 0.04, 0.3, "#2B2F3A", -0.27, 0.6, 0.02); bx(g, 0.06, 0.04, 0.3, "#2B2F3A", 0.27, 0.6, 0.02);
  }
  function world(sc) {
    // lantai parket + karpet area kerja
    const floor = bx(sc, 24, 0.2, 16, 0, 12, -0.1, 8, 0, tm(planks, { roughness: 0.75 })); floor.receiveShadow = true;
    bx(sc, 13, 0.02, 9, 0, 6.8, 0.01, 4.6, 0, tm(carpet)).receiveShadow = true;
    bx(sc, 8, 0.02, 6, "#EFE6D2", 20, 0.012, 12.5, 0); // ubin pantry
    bx(sc, 5.6, 0.02, 3.6, "#6F8FAF", 4, 0.012, 13.4, 0); bx(sc, 5.2, 0.022, 3.2, "#7E9DBB", 4, 0.013, 13.4, 0);
    // dinding bercat + plint
    bx(sc, 24, 3.2, 0.3, 0, 12, 1.6, -0.15, 1, tm(paint("#EFE4CC"))); bx(sc, 0.3, 3.2, 16, 0, -0.15, 1.6, 8, 1, tm(paint("#E8DCC0")));
    bx(sc, 24, 0.18, 0.34, "#8A5E3A", 12, 0.09, -0.12, 0); bx(sc, 0.34, 0.18, 16, "#8A5E3A", -0.12, 0.09, 8, 0);
    // jendela dengan pemandangan
    const skyM = new T.MeshBasicMaterial({ map: sky });
    [3.5, 7.5, 11.5].forEach((x) => {
      bx(sc, 2.2, 1.4, 0.02, 0, x, 1.85, 0.005, 0, skyM);
      bx(sc, 2.36, 0.08, 0.1, "#F5F1E8", x, 2.59, 0.03); bx(sc, 2.36, 0.08, 0.1, "#F5F1E8", x, 1.11, 0.03);
      bx(sc, 0.08, 1.5, 0.1, "#F5F1E8", x - 1.14, 1.85, 0.03); bx(sc, 0.08, 1.5, 0.1, "#F5F1E8", x + 1.14, 1.85, 0.03); bx(sc, 0.05, 1.4, 0.06, "#F5F1E8", x, 1.85, 0.03);
      bx(sc, 2.5, 0.06, 0.22, "#D9CBB0", x, 1.06, 0.1);
    });
    // jam dinding (waktu asli)
    const cf = cy(sc, 0.32, 0.05, "#F7F3EA", 5.5, 2.15, 0.04, 24); cf.rotation.x = Math.PI / 2; const rim = cy(sc, 0.35, 0.04, "#3A2A20", 5.5, 2.15, 0.02, 24); rim.rotation.x = Math.PI / 2;
    const hand = (len, w, c) => { const p = new T.Group(); p.position.set(5.5, 2.15, 0.08); sc.add(p); bx(p, w, len, 0.015, c, 0, len / 2, 0, 0); return p; };
    clock = { h: hand(0.17, 0.035, "#2B1B14"), m: hand(0.25, 0.025, "#2B1B14"), s: hand(0.27, 0.01, "#C2453D") };
    // whiteboard + sticky notes
    bx(sc, 2.7, 1.5, 0.06, "#C9CED3", 14.7, 1.85, 0.03); bx(sc, 2.55, 1.35, 0.02, "#FBFBF8", 14.7, 1.85, 0.065, 0);
    [0, 1, 2, 3, 4].forEach((i) => [0, 1].forEach((j) => bx(sc, 0.26, 0.26, 0.01, ["#F7D98A", "#F4B6B0", "#BFE0C6", "#BFD6EE"][(i + j) % 4], 13.75 + i * 0.42, 2.2 - j * 0.38, 0.08, 0)));
    [[13.9, 1.45, 1.1], [14.8, 1.5, 0.8]].forEach(([x, y, w]) => bx(sc, w, 0.02, 0.01, "#3E6FA6", x + w / 2 - 0.3, y, 0.08, 0));
    bx(sc, 1.2, 0.05, 0.1, "#9AA1A8", 14.7, 1.08, 0.1);
    // poster berbingkai di dinding kiri
    [[3.2, "#C2453D"], [6.2, "#3F9C94"]].forEach(([z, c]) => { bx(sc, 0.05, 0.9, 0.7, "#3A2A20", 0.03, 1.9, z); bx(sc, 0.02, 0.78, 0.58, c, 0.06, 1.9, z, 0); bx(sc, 0.02, 0.2, 0.4, "#F7EACB", 0.075, 2.0, z, 0); });
    DESKS.forEach(([x, z], i) => {
      const team = STAFF[i]?.team || "#8A8F98";
      bx(sc, 2.4, 0.06, 1, "#C89B6A", x, 0.76, z); bx(sc, 2.36, 0.4, 0.04, "#B88A5A", x, 0.53, z - 0.46);
      [[-1.12, -0.42], [1.12, -0.42], [-1.12, 0.42], [1.12, 0.42]].forEach(([a, b]) => bx(sc, 0.05, 0.73, 0.05, "#3A3F47", x + a, 0.365, z + b));
      // monitor tipis + stand
      bx(sc, 1.0, 0.58, 0.04, "#1F2328", x, 1.22, z - 0.28); screens[i] = bx(sc, 0.92, 0.5, 0.01, 0, x, 1.22, z - 0.255, 0, glow("#9FD8CC"));
      bx(sc, 0.06, 0.26, 0.05, "#3A3F47", x, 0.92, z - 0.3); bx(sc, 0.3, 0.02, 0.2, "#3A3F47", x, 0.8, z - 0.3);
      // keyboard, mouse, kertas, mug, lampu meja
      bx(sc, 0.62, 0.025, 0.2, "#2E3138", x, 0.805, z + 0.13); bx(sc, 0.58, 0.01, 0.16, "#55595F", x, 0.82, z + 0.13, 0);
      const ms = new T.Mesh(new T.SphereGeometry(0.05, 10, 8), mat("#2E3138")); ms.scale.set(1, 0.5, 1.4); ms.position.set(x + 0.48, 0.8, z + 0.15); sc.add(ms);
      const pa = bx(sc, 0.3, 0.01, 0.4, "#FAFAF5", x - 0.75, 0.8, z + 0.05, 0); pa.rotation.y = 0.2; const pb = bx(sc, 0.3, 0.01, 0.4, "#F2EFE6", x - 0.7, 0.81, z + 0.08, 0); pb.rotation.y = -0.1;
      cy(sc, 0.07, 0.13, i % 2 ? "#F7EACB" : team, x + 0.85, 0.86, z + 0.05, 12);
      if (i % 2 === 0) { cy(sc, 0.09, 0.03, "#2B2F3A", x + 0.95, 0.8, z - 0.3, 10); const arm = bx(sc, 0.03, 0.45, 0.03, "#2B2F3A", x + 0.95, 1.0, z - 0.25); arm.rotation.x = 0.35; const sh = new T.Mesh(new T.ConeGeometry(0.12, 0.16, 12, 1, true), mat("#2B2F3A")); sh.position.set(x + 0.95, 1.22, z - 0.12); sh.rotation.x = 0.9; sc.add(sh); }
      chair(sc, x, z + 1.15, team, 0);
    });
    // ruang rapat kaca
    bx(sc, 0.06, 2.2, 4.4, 0, 16, 1.1, 2.2, 0, glass); bx(sc, 2.8, 2.2, 0.06, 0, 17.4, 1.1, 4.4, 0, glass); bx(sc, 3.8, 2.2, 0.06, 0, 22.1, 1.1, 4.4, 0, glass);
    bx(sc, 0.08, 2.2, 0.08, "#3A3F47", 16, 1.1, 4.4); bx(sc, 0.08, 2.2, 0.08, "#3A3F47", 18.8, 1.1, 4.4); bx(sc, 0.08, 2.2, 0.08, "#3A3F47", 20.2, 1.1, 4.4); bx(sc, 0.08, 2.2, 0.08, "#3A3F47", 24, 1.1, 4.4);
    bx(sc, 3, 0.06, 1.2, "#5B3E26", 20.5, 0.78, 1.5); [[19.2, 1.0], [21.8, 1.0], [19.2, 2.0], [21.8, 2.0]].forEach(([a, b]) => bx(sc, 0.06, 0.75, 0.06, "#3A3F47", a, 0.38, b));
    [19.7, 21.3].forEach((x) => chair(sc, x, 2.5, "#4A5568", 0));
    bx(sc, 1.9, 1.1, 0.05, "#1F2328", 20.5, 1.85, 0.03); bx(sc, 1.8, 1.0, 0.01, 0, 20.5, 1.85, 0.06, 0, glow("#2F5F94"));
    bx(sc, 0.35, 0.22, 0.25, "#2B2F3A", 19.3, 0.92, 1.2); // speakerphone
    // pantry: counter, mesin kopi, wastafel, mug, kulkas, dispenser
    bx(sc, 5, 1.0, 1, "#6B4A2F", 19.5, 0.5, 11); bx(sc, 5.2, 0.06, 1.15, "#E9E4DA", 19.5, 1.03, 11);
    bx(sc, 0.5, 0.6, 0.42, "#2B2F3A", 18.0, 1.36, 11); bx(sc, 0.3, 0.12, 0.05, 0, 18.0, 1.5, 11.22, 0, glow("#E8B04A")); cy(sc, 0.06, 0.1, "#F7EACB", 18.0, 1.11, 11.12, 10);
    bx(sc, 0.8, 0.02, 0.5, "#AEB4BA", 20.6, 1.065, 11); cy(sc, 0.025, 0.3, "#AEB4BA", 20.6, 1.2, 10.8, 6);
    [19.0, 19.2, 19.4].forEach((x, i) => cy(sc, 0.06, 0.11, ["#C2453D", "#F7EACB", "#3E6FA6"][i], x, 1.11, 11.2, 10));
    [18.6, 19.6, 20.6, 21.6].forEach((x) => { cy(sc, 0.22, 0.08, "#5B3E26", x, 0.72, 12.4, 12); cy(sc, 0.03, 0.68, "#3A3F47", x, 0.35, 12.4, 6); cy(sc, 0.18, 0.02, "#3A3F47", x, 0.02, 12.4, 10); });
    [[18.6, 14.4], [21.6, 14.4]].forEach(([x, z]) => { cy(sc, 0.75, 0.05, "#E9E4DA", x, 0.8, z, 20); cy(sc, 0.05, 0.75, "#3A3F47", x, 0.4, z, 8); cy(sc, 0.3, 0.02, "#3A3F47", x, 0.02, z, 12); cy(sc, 0.18, 0.04, "#fff", x, 0.84, z, 12); });
    bx(sc, 0.9, 1.9, 0.8, "#DDE3E6", 23, 0.95, 10.3); bx(sc, 0.02, 0.5, 0.04, "#9AA1A8", 22.53, 1.3, 10.6); bx(sc, 0.02, 0.5, 0.04, "#9AA1A8", 22.53, 0.6, 10.6);
    bx(sc, 0.4, 0.9, 0.4, "#E9ECEF", 23.2, 0.45, 8.7); cy(sc, 0.16, 0.42, "#8EC3E6", 23.2, 1.11, 8.7, 14);
    // lounge: sofa berbantal, meja kopi, lampu lantai
    bx(sc, 3.4, 0.45, 1, "#4F6F8F", 4, 0.23, 14.6); bx(sc, 3.4, 0.75, 0.25, "#45627F", 4, 0.75, 15.05);
    bx(sc, 0.3, 0.65, 1, "#45627F", 2.15, 0.45, 14.6); bx(sc, 0.3, 0.65, 1, "#45627F", 5.85, 0.45, 14.6);
    [3.1, 4.0, 4.9].forEach((x) => bx(sc, 0.85, 0.14, 0.85, "#5A7C9E", x, 0.52, 14.55));
    [[2.7, "#E8A53A"], [5.3, "#F7EACB"]].forEach(([x, c]) => { const pl = bx(sc, 0.45, 0.4, 0.14, c, x, 0.78, 14.85); pl.rotation.x = -0.25; });
    bx(sc, 1.3, 0.06, 0.7, "#5B3E26", 4, 0.4, 12.7); [[3.45, 12.45], [4.55, 12.45], [3.45, 12.95], [4.55, 12.95]].forEach(([a, b]) => bx(sc, 0.05, 0.38, 0.05, "#3A3F47", a, 0.19, b));
    bx(sc, 0.25, 0.04, 0.32, "#C2453D", 3.8, 0.44, 12.7, 0); cy(sc, 0.06, 0.1, "#F7EACB", 4.3, 0.48, 12.75, 10);
    cy(sc, 0.15, 0.03, "#2B2F3A", 6.4, 0.02, 15.2, 12); cy(sc, 0.02, 1.6, "#2B2F3A", 6.4, 0.82, 15.2, 6);
    const shade = cy(sc, 0.16, 0.28, "#F7EACB", 6.4, 1.7, 15.2, 16, 0.22); shade.material = new T.MeshStandardMaterial({ color: "#FFF3D6", emissive: "#FFE2A8", emissiveIntensity: 0.6 });
    // rak buku
    bx(sc, 0.45, 2.2, 2.2, "#6B4A2F", 0.22, 1.1, 11.4); [0.5, 1.1, 1.7].forEach((y) => bx(sc, 0.42, 0.04, 2.1, "#5B3E26", 0.25, y - 0.25, 11.4));
    for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) { const hgt = rnd2(0.3, 0.45); bx(sc, 0.22, hgt, 0.16, ["#C2453D", "#3E6FA6", "#5E9C4A", "#D9A21B", "#7A4E2B", "#E9E4DA"][(i + r * 2) % 6], 0.45, 0.27 + r * 0.6 + hgt / 2, 10.55 + i * 0.2, 0); }
    // pojok game
    [11, 12.7].forEach((x) => { bx(sc, 0.8, 1.7, 0.7, "#2B2F3A", x, 0.85, 14.9); bx(sc, 0.82, 0.25, 0.72, "#C2453D", x, 1.6, 14.9); bx(sc, 0.6, 0.45, 0.05, 0, x, 1.25, 14.53, 0, glow("#7FD1C0")); bx(sc, 0.7, 0.06, 0.25, "#3A3F47", x, 0.95, 14.5); });
    plant(sc, 0.9, 1, 1.1); plant(sc, 23, 6.8, 1); plant(sc, 15.2, 0.9, 1); plant(sc, 13.2, 15, 1.1); plant(sc, 0.9, 9, 1); plant(sc, 16.4, 15, 1);
  }

  function mkChar(sp) {
    const g = new T.Group(), body = new T.Group(); g.add(body);
    const k = { body };
    const part = (w, h, d, c, x, y, z) => bx(body, w, h, d, c, x, y, z);
    const piv = (x, y, len, w, c) => { const p = new T.Group(); p.position.set(x, y, 0); body.add(p); bx(p, w, len, w, c, 0, -len / 2, 0); return p; };
    k.legL = piv(-0.12, 0.85, 0.8, 0.19, sp.bt); k.legR = piv(0.12, 0.85, 0.8, 0.19, sp.bt);
    k.torso = part(0.5, 0.6, 0.28, sp.top, 0, 1.15, 0);
    k.armL = piv(-0.34, 1.4, 0.62, 0.14, sp.top); k.armR = piv(0.34, 1.4, 0.62, 0.14, sp.top);
    [k.armL, k.armR].forEach((a) => bx(a, 0.13, 0.13, 0.13, sp.sk, 0, -0.66, 0));
    k.head = new T.Group(); k.head.position.set(0, 1.62, 0); body.add(k.head);
    bx(k.head, 0.34, 0.34, 0.34, sp.sk, 0, 0, 0);
    k.eyes = [bx(k.head, 0.05, 0.06, 0.02, "#2B1B14", -0.08, 0.02, 0.175, 0), bx(k.head, 0.05, 0.06, 0.02, "#2B1B14", 0.08, 0.02, 0.175, 0)];
    const h = (w, hh, d, x, y, z, c) => bx(k.head, w, hh, d, c || sp.hr, x, y, z);
    h(0.38, 0.12, 0.38, 0, 0.21, 0); h(0.38, 0.22, 0.1, 0, 0.06, -0.17);
    if (sp.st === "long") { h(0.38, 0.5, 0.1, 0, -0.1, -0.18); h(0.05, 0.3, 0.3, -0.19, 0, 0); h(0.05, 0.3, 0.3, 0.19, 0, 0); }
    if (sp.st === "bun") { const b = new T.Mesh(new T.IcosahedronGeometry(0.13, 0), mat(sp.hr)); b.position.set(0, 0.33, -0.1); k.head.add(b); }
    if (sp.st === "cap") { h(0.4, 0.1, 0.4, 0, 0.25, 0, sp.cap); h(0.38, 0.04, 0.22, 0, 0.2, 0.27, sp.cap); }
    if (sp.st === "scarf") { h(0.42, 0.1, 0.42, 0, 0.22, 0); h(0.42, 0.42, 0.12, 0, 0, -0.17); h(0.06, 0.42, 0.36, -0.2, 0, 0); h(0.06, 0.42, 0.36, 0.2, 0, 0); bx(k.head, 0.34, 0.08, 0.36, sp.hr, 0, -0.2, 0); }
    if (sp.acc === "glasses") bx(k.head, 0.3, 0.07, 0.03, "#2B2F3A", 0, 0.05, 0.19, 0);
    if (sp.acc === "phones") { bx(k.head, 0.42, 0.04, 0.1, "#2B2F3A", 0, 0.24, 0, 0); bx(k.head, 0.07, 0.14, 0.14, "#2B2F3A", -0.22, 0, 0, 0); bx(k.head, 0.07, 0.14, 0.14, "#2B2F3A", 0.22, 0, 0, 0); }
    k.cup = cy(k.armR, 0.07, 0.14, "#F7EACB", 0, -0.7, 0.1, 8); k.plate = cy(k.armL, 0.15, 0.03, "#fff", 0, -0.7, 0.1, 10); k.paper = bx(k.armR, 0.26, 0.02, 0.34, "#fff", 0, -0.7, 0.12);
    g.scale.setScalar(sp.h);
    const hit = new T.Mesh(new T.BoxGeometry(0.9, 2, 0.9), new T.MeshBasicMaterial()); hit.position.y = 1; hit.visible = false; g.add(hit); k.hit = hit;
    const sh = new T.Mesh(new T.CircleGeometry(0.38, 16), new T.MeshBasicMaterial({ color: "#2B1B14", transparent: true, opacity: 0.2 })); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.02; g.add(sh);
    k.ring = new T.Mesh(new T.RingGeometry(0.5, 0.62, 32), new T.MeshBasicMaterial({ color: sp.team, transparent: true, opacity: 0.9 }));
    k.ring.rotation.x = -Math.PI / 2; k.ring.position.y = 0.03; k.ring.visible = false; g.add(k.ring);
    return { g, k };
  }

  // Pose dihitung sebagai target, lalu tiap sendi bergerak halus ke target (tidak patah-patah).
  function pose(c, t, dt) {
    const k = c.k, s = Math.sin, p = c.i || 0;
    const T = { lL: 0, lR: 0, aL: 0, aR: 0, aLz: 0.06, aRz: -0.06, y: 0, tx: 0, hx: 0, hy: 0, hz: 0 };
    let cup = false, plate = false, paper = false;
    // kedip acak tiap ~3-6 detik
    const blink = (t * (0.9 + p * 0.07) + p * 1.7) % 4.6 < 0.13 ? 0.15 : 1; k.eyes.forEach((e) => (e.scale.y = blink));
    const sit = () => { T.lL = T.lR = -1.5; T.y = -0.38; };
    const breathe = s(t * 1.6 + p) * 0.012;
    const a = c.moving ? "walk" : c.anim;
    if (c.pause > 0 && c.path) { T.hy = 0; } // berdiri, siap melangkah
    else if (a === "walk") {
      const amp = Math.min(1, c.v / WALK), w = s(c.ph) * 0.32 * amp;
      T.lL = w; T.lR = -w; T.aL = -w * 0.6; T.aR = w * 0.6;
      T.y = Math.abs(s(c.ph)) * 0.02 * amp; T.tx = 0.02 * amp; T.hz = s(c.ph) * 0.015 * amp; T.hy = s(t * 0.35 + p) * 0.12; // sesekali menoleh
      if (c.carry) { T.aR = -1.2; paper = true; }
    } else if (a === "sit") { sit(); T.hy = s(t * 0.25 + p) * 0.15; T.tx = breathe; }
    else if (a === "browse") {
      // kebiasaan di meja, siklus ~40 detik per orang: kerja, bersandar, minum kopi, peregangan
      sit(); const ph = (t + p * 9) % 40;
      if (ph < 26) { const burst = s(t * 0.4 + p * 2) > 0.3; T.aL = T.aR = -1.1; if (burst) { T.aL += s(t * 10) * 0.06; T.aR += s(t * 9.3 + p) * 0.06; } T.hx = 0.1; T.hy = burst ? 0 : s(t * 0.5 + p) * 0.12; }
      else if (ph < 32) { T.tx = -0.18; T.hx = -0.12; T.aL = T.aR = -0.3; T.hy = s(t * 0.3) * 0.25; }
      else if (ph < 36) { T.aR = -2.2 + s(t * 1.5) * 0.05; T.aL = -1.0; cup = true; T.hx = -0.08; }
      else { T.aL = T.aR = -2.9; T.aLz = 0.25; T.aRz = -0.25; T.tx = -0.12; T.hx = -0.2; }
    }
    else if (a === "type") { sit(); T.aL = -1.12 + s(t * 9) * 0.05; T.aR = -1.12 + s(t * 8.3 + p) * 0.05; T.hx = 0.12 + s(t * 0.7) * 0.03; T.tx = 0.05; }
    else if (a === "nod") { sit(); T.aL = T.aR = -1.0; T.hx = 0.05 + Math.max(0, s(t * 2.5)) * 0.16; }
    else if (a === "ponder") { sit(); T.aR = -2.0; T.aL = -1.0; T.hx = 0.15; T.hz = s(t * 0.7) * 0.06; }
    else if (a === "drink") { T.aR = -2.2 + s(t * 0.9) * 0.15; cup = true; T.hx = -0.08; T.y = breathe; }
    else if (a === "eat") { T.aR = -1.6 + Math.max(0, s(t * 1.8)) * 0.45; T.aL = -1.1; plate = true; T.hx = 0.12; }
    else if (a === "talk") { T.aR = -0.6 + s(t * 2.2 + p) * 0.35; T.aL = -0.2 + s(t * 1.7) * 0.15; T.hy = s(t * 1.1 + p) * 0.18; T.hx = s(t * 2.4) * 0.05; T.y = breathe; }
    else if (a === "play") { T.aL = -1 + s(t * 9) * 0.08; T.aR = -1 + s(t * 7.5) * 0.08; T.hx = 0.05; }
    else if (a === "rest") { sit(); T.tx = -0.22; T.hx = 0.35; T.hz = 0.1; T.aL = T.aR = -0.2; }
    else { T.y = breathe; T.hy = s(t * 0.4 + p) * 0.12; }
    k.cup.visible = cup; k.plate.visible = plate; k.paper.visible = paper;
    // jalan butuh respons cepat; perpindahan pose lain lambat seperti orang sungguhan
    const f = Math.min(1, dt * (a === "walk" ? 14 : 4.5)), L = (o, key, v) => (o[key] += (v - o[key]) * f);
    L(k.legL.rotation, "x", T.lL); L(k.legR.rotation, "x", T.lR); L(k.armL.rotation, "x", T.aL); L(k.armR.rotation, "x", T.aR);
    L(k.armL.rotation, "z", T.aLz); L(k.armR.rotation, "z", T.aRz); L(k.body.position, "y", T.y); L(k.torso.rotation, "x", T.tx);
    L(k.head.rotation, "x", T.hx); L(k.head.rotation, "y", T.hy); L(k.head.rotation, "z", T.hz);
  }

  // --- scene ---
  const sc = new T.Scene(), ch = [];
  const ren = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
  ren.setPixelRatio(Math.min(devicePixelRatio, 2)); ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFShadowMap;
  ren.toneMapping = T.ACESFilmicToneMapping; ren.toneMappingExposure = 1.05;
  // intensitas x PI: three r155+ memakai satuan fisik
  sc.add(new T.HemisphereLight("#FFF6E4", "#B08A5E", 2.0));
  // cahaya jendela dari belakang-kiri + lampu ruangan hangat dari depan
  const fill = new T.DirectionalLight("#DCEBFF", 0.9); fill.position.set(10, 8, 20); sc.add(fill);
  const sun = new T.DirectionalLight("#FFE7BF", 2.6);
  sun.position.set(-6, 16, -2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 3;
  Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, far: 50 }); sun.shadow.camera.updateProjectionMatrix();
  sun.target.position.set(12, 0, 8); sc.add(sun, sun.target);
  world(sc);

  const HOME = new T.Vector3(12, 0, 8), off = new T.Vector3(30, 30, 30);
  const tg = HOME.clone(), tgGoal = HOME.clone();
  const cam = new T.OrthographicCamera(-16, 16, 10, -10, 0.1, 200);
  let fitZ = 1, zoomGoal = 1; cam.zoom = RM ? 1 : 0.6;
  // Zoom "pas": seluruh ruangan (lantai 24x16 + dinding) terlihat penuh di kanvas, berapa pun ukurannya.
  const BOX = [0, 24].flatMap((x) => [0, 3.2].flatMap((y) => [0, 16].map((z) => new T.Vector3(x, y, z))));
  function fitZoom(a) {
    cam.position.copy(HOME).add(off); cam.lookAt(HOME); cam.updateMatrixWorld();
    let mx = 0, my = 0;
    for (const p of BOX) { const q = p.clone().applyMatrix4(cam.matrixWorldInverse); mx = Math.max(mx, Math.abs(q.x)); my = Math.max(my, Math.abs(q.y)); }
    return Math.min((10.2 * a) / mx, 10.2 / my) * 0.96;
  }
  const clampZ = (z) => Math.max(fitZ * 0.85, Math.min(fitZ * 3, z));
  const S = { sel: null, hl: null };
  const occ = {};
  const release = (c) => { for (const k in occ) if (occ[k] === c) delete occ[k]; };

  STAFF.forEach((sp, i) => {
    const { g, k } = mkChar(sp);
    const c = { i, sp, g, k, n: sp.n, node: "D" + i, anim: "sit", st: "siaga", say: "", gen: 0, path: null, yaw: Math.PI, tyaw: Math.PI, seat: "D" + i, moving: 0, busy: false, v: 0, ph: 0, pause: 0 };
    const p = N[c.node]; g.position.set(p[0], 0, p[1]); g.rotation.y = Math.PI; sc.add(g); g.userData.c = c; ch.push(c);
    c.tag = document.createElement("div"); c.tag.className = "tag";
    c.bub = document.createElement("div"); c.bub.className = "bub"; c.bub.hidden = true;
    tagsEl.append(c.tag, c.bub);
  });

  function step(c, dt) {
    const g = c.g; c.moving = 0;
    if (c.path && c.path.length) {
      // berdiri dari kursi dulu sebelum melangkah
      if (c.pause > 0) { c.pause -= dt; c.tyaw = Math.atan2(N[c.path[0]][0] - g.position.x, N[c.path[0]][1] - g.position.z); }
      else {
        const n = c.path[0], tp = N[n], dx = tp[0] - g.position.x, dz = tp[1] - g.position.z, d = Math.hypot(dx, dz);
        c.moving = 1; c.tyaw = Math.atan2(dx, dz);
        // melambat di titik terakhir, pelan saat masih berbelok tajam
        let df = c.tyaw - c.yaw; df = Math.atan2(Math.sin(df), Math.cos(df));
        const last = c.path.length === 1, target = WALK * Math.max(0.04, Math.cos(Math.min(Math.abs(df), 1.55))) * (last ? Math.min(1, 0.3 + d / 0.8) : 1);
        c.v += (target - c.v) * Math.min(1, dt * 1.2);
        const sp = RM ? 60 * dt : c.v * dt;
        c.ph += sp * CADENCE;
        if (d <= sp) {
          g.position.x = tp[0]; g.position.z = tp[1]; c.node = n; c.path.shift();
          if (!c.path.length) { c.path = null; c.moving = 0; c.v = 0; if (F[n] !== undefined) c.tyaw = F[n]; const r = c.res; c.res = null; r && r(true); }
        } else { g.position.x += (dx / d) * sp; g.position.z += (dz / d) * sp; }
      }
    }
    let df = c.tyaw - c.yaw; df = Math.atan2(Math.sin(df), Math.cos(df)); c.yaw += df * Math.min(1, dt * 2.4); g.rotation.y = c.yaw;
  }
  const cancel = (c) => { c.path = null; c.pause = 0; c.v = 0; if (c.res) { const r = c.res; c.res = null; r(false); } };
  const walk = (c, to, gen) => new Promise((res) => {
    if (c.gen !== gen) return res(false);
    const p = bfs(c.node, to); if (!p) return res(false);
    if (p.length === 1) { if (F[to] !== undefined) c.tyaw = F[to]; return res(true); }
    c.path = p.slice(1); c.res = res; c.pause = ["sit", "type", "browse", "rest", "eat", "nod", "ponder"].includes(c.anim) ? 1.5 : 0.6; c.v = 0;
  });
  const wt = async (c, g, ms) => { await sl(ms); return c.gen === g; };
  async function back(c, g) { c.st = "jalan"; c.anim = "idle"; c.say = ""; c.carry = 0; if ((await walk(c, c.seat, g)) && c.gen === g) { c.anim = "browse"; c.st = "siaga"; } }
  function stop(c) { c.gen++; cancel(c); release(c); c.say = ""; c.carry = 0; return c.gen; }

  async function life(c) {
    const g = c.gen;
    while (c.gen === g) {
      if (!(await wt(c, g, rnd(DUR.meja[0], DUR.meja[1]) * 1000))) return;
      // kebanyakan waktu tetap di meja; sesekali istirahat
      const a = wpick([["meja", 45], ["ngopi", 15], ["ngobrol", 14], ["makan", 9], ["istirahat", 7], ["game", 4], ["jalan", 6]]);
      if (a === "meja") continue;
      if (ch.filter((o) => o !== c && (o.node !== o.seat || o.path)).length >= 2) continue; // kantor tenang: maks 2 orang di luar meja
      if (a === "jalan") { c.st = "jalan"; c.anim = "idle"; if (!(await walk(c, pick(WAND), g))) return; if (!(await wt(c, g, rnd(2500, 6000)))) return; }
      else if (a === "ngobrol") {
        const p = ch.find((o) => o !== c && o.st === "siaga" && !o.busy);
        if (!p || occ.CH1 || occ.CH2) continue;
        occ.CH1 = c; occ.CH2 = p; const gp = stop(p), dur = rnd(7000, 12000); occ.CH2 = p; p.st = "jalan"; p.anim = "idle";
        walk(p, "CH2", gp).then(async (ok) => {
          if (!ok || p.gen !== gp) return;
          p.st = "ngobrol"; p.anim = "talk"; p.say = pick(SAY.ngobrol);
          await sl(dur + 2500); if (p.gen !== gp) return;
          if (occ.CH2 === p) delete occ.CH2; p.say = ""; await back(p, gp); if (p.gen === gp) life(p);
        });
        c.st = "jalan"; c.anim = "idle"; if (!(await walk(c, "CH1", g))) return;
        c.st = "ngobrol"; c.anim = "talk"; c.say = pick(SAY.ngobrol); if (!(await wt(c, g, dur))) return;
      } else {
        const fr = SP[a].filter((n) => !occ[n]); if (!fr.length) continue;
        const n = pick(fr); occ[n] = c; c.st = "jalan"; c.anim = "idle";
        if (!(await walk(c, n, g))) return;
        c.st = a; c.anim = AN[a]; c.say = pick(SAY[a]);
        if (!(await wt(c, g, rnd(DUR[a][0], DUR[a][1]) * 1000))) return;
      }
      release(c); c.say = ""; await back(c, g); if (c.gen !== g) return;
    }
  }
  ch.forEach((c) => { c.anim = "browse"; setTimeout(() => c.gen === 0 && life(c), rnd(2000, 15000)); });

  // --- render loop ---
  let lw = 0, lh = 0, raf = 0, last = 0, alive = true, last0 = 0;
  const v = new T.Vector3();
  function frame(ms) {
    if (!alive) return;
    raf = requestAnimationFrame(frame);
    const t = ms / 1000, dt = Math.min(0.05, t - last); last = t;
    const w = cv.clientWidth, hgt = cv.clientHeight;
    if (!w) return;
    if (w !== lw || hgt !== lh) { lw = w; lh = hgt; ren.setSize(w, hgt, false); const a = w / hgt; cam.left = -10.2 * a; cam.right = 10.2 * a; cam.top = 10.2; cam.bottom = -10.2;
      const nf = fitZoom(a); zoomGoal *= nf / fitZ; if (!last0) { cam.zoom = RM ? nf : nf * 0.6; last0 = 1; } fitZ = nf; }
    const ease = RM ? 1 : Math.min(1, dt * 4);
    tg.lerp(tgGoal, ease); cam.zoom += (zoomGoal - cam.zoom) * ease; cam.updateProjectionMatrix();
    cam.position.copy(tg).add(off); cam.lookAt(tg);
    ch.forEach((c) => {
      step(c, dt); pose(c, t, dt);
      const sel = S.sel === c; c.k.ring.visible = sel;
      if (sel) { const s = 1 + Math.sin(t * 4) * 0.08; c.k.ring.scale.set(s, s, s); }
    });
    sway.forEach((m, i) => (m.rotation.z = Math.sin(t * 0.8 + i) * 0.025));
    if (clock) { const d = new Date(), tau = Math.PI * 2, sec = d.getSeconds(), min = d.getMinutes() + sec / 60; clock.s.rotation.z = -(sec / 60) * tau; clock.m.rotation.z = -(min / 60) * tau; clock.h.rotation.z = -(((d.getHours() % 12) + min / 60) / 12) * tau; }
    screens.forEach((m, i) => { const c = ch[i]; if (m && c) m.material.color.set(c.busy ? (Math.sin(t * 6) > 0 ? "#9FE8D8" : "#7FD1C0") : "#7FD1C0"); });
    ren.render(sc, cam);
    ch.forEach((c) => {
      v.set(c.g.position.x, 2.3 * c.sp.h, c.g.position.z).project(cam);
      const x = (v.x * 0.5 + 0.5) * w, y = (-v.y * 0.5 + 0.5) * hgt, dim = S.hl && S.hl !== c.st;
      c.tag.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`;
      c.tag.classList.toggle("dim", !!dim); c.tag.classList.toggle("sel", S.sel === c);
      const html = `<i style="background:${(ST[c.st] || ST.siaga)[1]}"></i>${c.n}<small>${(ST[c.st] || ST.siaga)[0]}</small>`;
      if (c._html !== html) { c.tag.innerHTML = html; c._html = html; }
      const show = !!c.say && !dim;
      if (c.bub.hidden === show) c.bub.hidden = !show;
      if (show) { if (c.bub.textContent !== c.say) c.bub.textContent = c.say; c.bub.style.transform = `translate(${x}px,${y - 40}px) translate(-50%,-100%)`; }
    });
  }
  raf = requestAnimationFrame(frame);

  // --- kamera: geser, zoom, klik ---
  const rays = new T.Raycaster();
  let dn = null, mv = 0;
  const onDown = (e) => { dn = [e.clientX, e.clientY]; mv = 0; cv.setPointerCapture(e.pointerId); cv.style.cursor = "grabbing"; };
  const onMove = (e) => {
    if (!dn) return;
    const dx = e.clientX - dn[0], dy = e.clientY - dn[1]; dn = [e.clientX, e.clientY]; mv += Math.abs(dx) + Math.abs(dy);
    const k = 20.4 / cam.zoom / cv.clientHeight, kk = k / 0.57;
    tgGoal.x = Math.max(3, Math.min(21, tgGoal.x - dx * k * 0.7071 - dy * kk * 0.7071));
    tgGoal.z = Math.max(2, Math.min(14, tgGoal.z + dx * k * 0.7071 - dy * kk * 0.7071));
    tg.copy(tgGoal);
  };
  const onUp = (e) => {
    dn = null; cv.style.cursor = "grab";
    if (mv >= 5) return;
    const r = cv.getBoundingClientRect();
    rays.setFromCamera(new T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -(((e.clientY - r.top) / r.height) * 2 - 1)), cam);
    const hits = rays.intersectObjects(ch.map((c) => c.k.hit), false);
    if (hits.length) onSelect?.(hits[0].object.parent.userData.c.sp.id);
  };
  // Scroll biasa = halaman tetap ter-scroll. Zoom hanya dengan Ctrl/Cmd + scroll (atau pinch trackpad).
  const hint = document.createElement("div"); hint.className = "zhint"; hint.textContent = "Tahan Ctrl + scroll untuk zoom"; tagsEl.append(hint);
  let hintT;
  const onWheel = (e) => {
    if (!e.ctrlKey && !e.metaKey) { hint.classList.add("on"); clearTimeout(hintT); hintT = setTimeout(() => hint.classList.remove("on"), 1200); return; }
    e.preventDefault(); zoomGoal = clampZ(zoomGoal * Math.exp(-e.deltaY * 0.0015));
  };
  cv.addEventListener("pointerdown", onDown); cv.addEventListener("pointermove", onMove); cv.addEventListener("pointerup", onUp);
  cv.addEventListener("wheel", onWheel, { passive: false });

  const byId = (id) => ch.find((c) => c.sp.id === id);
  return {
    select(id, focus) {
      const c = byId(id); S.sel = c || null;
      if (c && focus) { tgGoal.set(c.g.position.x, 0, c.g.position.z); zoomGoal = Math.max(zoomGoal, fitZ * 1.35); }
    },
    center() { tgGoal.copy(HOME); zoomGoal = fitZ; },
    zoom(f) { zoomGoal = clampZ(zoomGoal * f); },
    highlight(st) { S.hl = S.hl === st ? null : st; return S.hl; },
    counts() { const n = {}; ch.forEach((c) => (n[c.st] = (n[c.st] || 0) + 1)); return n; },
    status(id) { const c = byId(id); return c ? { st: c.st, say: c.say } : null; },
    async work(id) {
      const c = byId(id); if (!c) return;
      c.busy = true; const g = stop(c); c.st = "kerja"; c.anim = "idle";
      if (!(await walk(c, c.seat, g))) return;
      c.anim = "type"; c.say = c.sp.msg;
    },
    async done(id, ok) {
      const c = byId(id); if (!c) return;
      c.busy = false; const g = stop(c);
      const atDesk = c.node === c.seat;
      c.st = ok ? "selesai" : "error"; c.say = ok ? "Sudah selesai, Bos" : "Ada kendala…";
      // di meja: mengangguk / berpikir, tidak berdiri. Kalau belum sampai meja, jalan pelan ke sana dulu.
      if (atDesk) c.anim = ok ? "nod" : "ponder"; else { await walk(c, c.seat, g); if (c.gen !== g) return; c.anim = ok ? "nod" : "ponder"; }
      if (!(await wt(c, g, 4000))) return;
      c.say = ""; c.anim = "browse"; c.st = "siaga"; life(c);
    },
    dispose() {
      alive = false; cancelAnimationFrame(raf); ch.forEach((c) => { stop(c); c.tag.remove(); c.bub.remove(); }); hint.remove(); clearTimeout(hintT);
      cv.removeEventListener("pointerdown", onDown); cv.removeEventListener("pointermove", onMove); cv.removeEventListener("pointerup", onUp); cv.removeEventListener("wheel", onWheel);
      ren.dispose();
    },
  };
}
