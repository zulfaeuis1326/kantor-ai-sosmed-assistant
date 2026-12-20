import { guard } from "@/lib/auth";
import { EXT, save } from "@/lib/media";

const MAX_MB = 60;

// Upload foto/video sendiri. Body: multipart form, field "file".
export async function POST(req) {
  const deny = guard(req); if (deny) return deny;
  const form = await req.formData().catch(() => null), file = form?.get("file");
  if (!file || typeof file === "string") return Response.json({ error: "Tidak ada file." }, { status: 400 });
  const ext = EXT[file.type];
  if (!ext || ext === "wav") return Response.json({ error: "Gunakan JPG, PNG, WEBP, MP4, atau WEBM." }, { status: 400 });
  if (file.size > MAX_MB * 1024 * 1024) return Response.json({ error: `File maksimal ${MAX_MB} MB.` }, { status: 400 });
  const id = save(Buffer.from(await file.arrayBuffer()), ext);
  return Response.json({ id, type: ext === "mp4" || ext === "webm" ? "video" : "image" });
}
