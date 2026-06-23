// GET /api/news?q=... —— 用站点密钥代理 Brave Web Search（解决浏览器 CORS）
export async function onRequestGet(context) {
  const { request, env } = context;
  if (!env.BRAVE_API_KEY) return json({ error: "演示后端未配置 BRAVE_API_KEY" }, 501);

  const url = new URL(request.url);
  const q = (url.searchParams.get("q") || "").trim() || "今日 热点 新闻";

  let r;
  try {
    r = await fetch(
      "https://api.search.brave.com/res/v1/news/search?count=6&country=cn&search_lang=zh-hans&q=" +
        encodeURIComponent(q.slice(0, 120)),
      { headers: { Accept: "application/json", "X-Subscription-Token": env.BRAVE_API_KEY } }
    );
  } catch (err) {
    return json({ error: "fetch brave 失败: " + err.message }, 502);
  }
  if (!r.ok) return json({ error: "brave " + r.status }, 502);

  const j = await r.json();
  const titles = (j.results || []).map((x) => x.title).filter(Boolean).slice(0, 6);
  return json({ titles });
}
function json(o, s = 200) {
  return new Response(JSON.stringify(o), {
    status: s,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}
