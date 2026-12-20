import { AGENTS } from "@/lib/agents";
import { chat } from "@/lib/llm";
import { read, write } from "@/lib/store";
import { guard } from "@/lib/auth";

export async function POST(req) {
  const deny = guard(req); if (deny) return deny;
  const { agent, input, team } = await req.json().catch(() => ({}));
  const a = AGENTS[agent];
  if (!a || typeof input !== "string" || !input.trim() || input.length > 20000) return Response.json({ error: "agent/input tidak valid" }, { status: 400 });
  try {
    let out = await chat(a.system, input);
    if (a.json) {
      const m = out.match(/\{[\s\S]*\}/);
      if (!m) throw new Error("AI tidak membalas JSON. Coba lagi.");
      out = JSON.parse(m[0]);
    }
    const hist = read("history", []);
    const t = Date.now();
    hist.unshift({ t, agent, input, out, ...(typeof team === "string" && team.length < 40 ? { team } : {}) });
    write("history", hist.slice(0, 200));
    return Response.json({ out, t });
  } catch (e) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}
