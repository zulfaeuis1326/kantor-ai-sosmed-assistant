import { listModels } from "@/lib/llm";
import { guard } from "@/lib/auth";

export async function GET(req) {
  const deny = guard(req); if (deny) return deny;
  try { return Response.json(await listModels(new URL(req.url).searchParams.get("p"))); }
  catch (e) { return Response.json({ error: e.message }, { status: 400 }); }
}
