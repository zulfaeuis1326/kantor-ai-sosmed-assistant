// Komposisi video yang dipakai bersama: preview di aplikasi (Player) dan render MP4 (renderer).
import React from "react";
import { AbsoluteFill, Audio, Img, Sequence, Video, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";

export const FPS = 30;
export const LEAD = 6; // frame jeda sebelum narasi tiap adegan mulai (0,2 detik)
export const TAIL = 0.45; // detik jeda napas setelah narasi
const hex = (c, d) => (/^#[0-9a-f]{3,8}$/i.test(c || "") ? c : d);

// Durasi tiap adegan dalam frame. Kalau ada voiceover: persis sepanjang suaranya.
export const sceneFrames = (s) => Math.max(15, Math.round((s.voDur ? LEAD / FPS + s.voDur + TAIL : s.seconds || 3) * FPS));
export const totalFrames = (scenes) => Math.max(FPS, scenes.reduce((n, s) => n + sceneFrames(s), 0));

function Media({ m, src, i, dur }) {
  const f = useCurrentFrame();
  if (m.type === "video") return <Video src={src} muted loop style={{ width: "100%", height: "100%", objectFit: "cover" }} />;
  // Ken Burns: zoom & geser pelan supaya foto terlihat hidup
  const p = f / Math.max(1, dur), dir = i % 2 ? -1 : 1;
  return <Img src={src} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${1.06 + p * 0.1}) translate(${dir * (p * 3 - 1.5)}%, ${p * -2}%)` }} />;
}

function Scene({ s, i, sub, url, dur }) {
  const f = useCurrentFrame(), { fps } = useVideoConfig();
  const pop = spring({ frame: f, fps, config: { damping: 16 } });
  const fade = interpolate(f, [0, 8], [0, 1], { extrapolateRight: "clamp" });
  const hasMedia = !!s.media;
  return (
    <AbsoluteFill style={{ background: `radial-gradient(circle at 30% 20%, ${hex(s.bg, "#2B1B14")}, #120c08)`, fontFamily: "Arial, sans-serif" }}>
      {hasMedia && <AbsoluteFill style={{ opacity: fade }}><Media m={s.media} src={url(s.media.id)} i={i} dur={dur} /></AbsoluteFill>}
      {hasMedia && <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,.35) 0%, rgba(0,0,0,0) 30%, rgba(0,0,0,0) 50%, rgba(0,0,0,.65) 100%)" }} />}
      <AbsoluteFill style={{ justifyContent: hasMedia ? "flex-start" : "center", alignItems: "center", padding: hasMedia ? "220px 90px" : 90 }}>
        <div style={{ color: "#FFF7E6", fontSize: hasMedia ? 72 : 80, fontWeight: 800, lineHeight: 1.1, textAlign: "center", textShadow: hasMedia ? "0 4px 18px rgba(0,0,0,.55)" : "none", transform: `translateY(${(1 - pop) * 50}px)`, opacity: fade }}>{s.text}</div>
      </AbsoluteFill>
      {sub && s.vo && (
        <div style={{ position: "absolute", bottom: 220, left: 90, right: 90, textAlign: "center", fontSize: 42, lineHeight: 1.3, color: "#fff", background: "rgba(0,0,0,.5)", borderRadius: 18, padding: "16px 24px", opacity: interpolate(f, [LEAD, LEAD + 8], [0, 1], { extrapolateRight: "clamp" }) }}>{s.vo}</div>
      )}
    </AbsoluteFill>
  );
}

// mediaBase: "/api/media/" di aplikasi, atau URL lokal + token saat render. query: tambahan (?rt=token).
export function Movie({ scenes = [], sub = true, mediaBase = "/api/media/", query = "" }) {
  const url = (id) => mediaBase + encodeURIComponent(id) + query;
  let at = 0;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {scenes.map((s, i) => {
        const d = sceneFrames(s), from = at; at += d;
        return (
          <Sequence key={i} from={from} durationInFrames={d}>
            <Scene s={s} i={i} sub={sub} url={url} dur={d} />
            {s.voId && <Sequence from={LEAD}><Audio src={url(s.voId)} /></Sequence>}
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
}
