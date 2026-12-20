// Render MP4 dengan Remotion di komputer ini. Render pertama mengunduh Chrome Headless (~100 MB) dari Google.
import crypto from "crypto";
import fs from "fs";
import path from "path";
import { DIR, dropToken, newId, renderToken } from "./media";

let bundled = null; // shortcut: bundle di-cache per proses; restart server kalau remotion/Movie.js diubah
const jobs = new Map();

export function startRender(props, port) {
  const job = { id: crypto.randomBytes(8).toString("hex"), status: "menyiapkan", progress: 0 };
  jobs.set(job.id, job);
  (async () => {
    const { bundle } = await import("@remotion/bundler");
    const { ensureBrowser, renderMedia, selectComposition } = await import("@remotion/renderer");
    job.status = "menyiapkan komposisi";
    bundled ||= bundle({ entryPoint: path.join(process.cwd(), "remotion", "index.js") });
    const serveUrl = await bundled;
    job.status = "menyiapkan browser";
    await ensureBrowser();
    const token = renderToken();
    const inputProps = { ...props, mediaBase: `http://127.0.0.1:${port}/api/media/`, query: `?rt=${token}` };
    try {
      const composition = await selectComposition({ serveUrl, id: "Konten", inputProps });
      const id = newId("mp4");
      fs.mkdirSync(DIR, { recursive: true });
      job.status = "merender";
      await renderMedia({ composition, serveUrl, codec: "h264", outputLocation: path.join(DIR, id), inputProps, onProgress: ({ progress }) => (job.progress = progress) });
      Object.assign(job, { status: "selesai", progress: 1, file: id });
    } finally { dropToken(token); }
  })().catch((e) => Object.assign(job, { status: "gagal", error: String(e.message || e).slice(0, 400) }));
  return job.id;
}
export const renderJob = (id) => jobs.get(id) || null;
