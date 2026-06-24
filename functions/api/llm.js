// POST /api/llm —— 用站点密钥代理一个 OpenAI 兼容 LLM（默认 DeepSeek）
// 让 demo 访客零配置即可游玩。Body: {system,user,temperature,maxTokens}
// 成本兜底：若绑定了 KV(QUOTA)，全站共享每日调用上限 DAILY_BUDGET(默认 500)，超出拒绝。
export async function onRequestPost(context) {
  const { request, env } = context;
  if (!env.LLM_API_KEY) return json({ error: "演示后端未配置 LLM_API_KEY" }, 501);

  // —— 每日预算检查（预占：调上游前先计数，避免失败请求绕过上限） ——
  const q = await quotaCheck(env);
  if (q && !q.ok) return json({ error: "今日演示额度已用尽，明天再来吧 😴", quotaExhausted: true, cap: q.cap }, 429);

  let body;
  try { body = await request.json(); } catch (_) { return json({ error: "bad json" }, 400); }

  const system = String(body.system || "").slice(0, 9000);
  const user = String(body.user || "").slice(0, 14000);
  const maxTokens = Math.min(Math.max(parseInt(body.maxTokens) || 400, 1), 4000);
  const temperature = typeof body.temperature === "number"
    ? Math.min(Math.max(body.temperature, 0), 1.5) : 0.9;

  const base = (env.LLM_BASE_URL || "https://api.deepseek.com").replace(/\/$/, "");
  const model = env.LLM_MODEL || "deepseek-chat";

  // 预占一个名额（即便上游失败也计入今日额度，更保守地护住成本）
  if (q) await env.QUOTA.put(q.key, String(q.now + 1), { expirationTtl: 172800 });

  let r;
  try {
    r = await fetch(base + "/chat/completions", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: "Bearer " + env.LLM_API_KEY },
      body: JSON.stringify({
        model, temperature, max_tokens: maxTokens,
        messages: [{ role: "system", content: system }, { role: "user", content: user }],
      }),
    });
  } catch (err) {
    return json({ error: "fetch upstream 失败: " + err.message }, 502);
  }
  if (!r.ok) return json({ error: "upstream " + r.status + ": " + (await r.text()).slice(0, 200) }, 502);

  const j = await r.json();
  const msg = j.choices?.[0]?.message || {};
  // 兼容 reasoning 模型（如 DeepSeek V4 Flash Free）：优先 content；为空则取 reasoning_content 末尾作为兜底
  let text = (msg.content || "").trim();
  if (!text && msg.reasoning_content) {
    const parts = msg.reasoning_content.trim().split(/[。\n!?！？]/).filter(Boolean);
    text = parts[parts.length - 1] || "";
  }
  return json({ text });
}

// 当日预算快照。未绑定 KV → 返回 null（本地开发不限流）。
export async function quotaCheck(env) {
  if (!env.QUOTA) return null;
  const key = "llm:" + new Date().toISOString().slice(0, 10);
  const now = parseInt(await env.QUOTA.get(key)) || 0;
  const cap = parseInt(env.DAILY_BUDGET) || 500;
  return { key, now, cap, ok: now < cap };
}

function json(o, s = 200) {
  return new Response(JSON.stringify(o), {
    status: s,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}
