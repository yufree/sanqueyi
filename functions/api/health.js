// GET /api/health —— 前端探测后端能力，决定是否走"演示后端零配置"模式
// 若绑定了 KV(QUOTA)，附带今日剩余额度，供前端展示。
import { quotaCheck } from "./llm.js";

export async function onRequestGet(context) {
  const e = context.env || {};
  const o = { llm: !!e.LLM_API_KEY, news: !!e.BRAVE_API_KEY, model: e.LLM_MODEL || "deepseek-chat" };
  const q = await quotaCheck(e);
  if (q) { o.quota = { used: q.now, cap: q.cap, remaining: Math.max(q.cap - q.now, 0) }; }
  return json(o);
}
function json(o, s = 200) {
  return new Response(JSON.stringify(o), {
    status: s,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}
