# 三缺一

一部 AI 生成、可亲自串场的黑色幽默连续剧。四个中年发小，每集一人失踪，其余三人在群里讨论，你作为"新朋友"加入，限 20 轮挖线索后给出推断，三人打分、失踪者上线点评。**真相不唯一**，每集由"导演 AI"现场生成，可接当下时事，跨集用**世界书**累积连载，自动按「第 N 集」编号。

![每日一案示例](每日一案_阿D_2026_5_31.png)

## 形态
- **纯前端单文件** `index.html`：可直接本地玩（自带 key / 本地 Ollama）。
- **微型后端** `functions/`（Cloudflare Pages Functions）：给线上 demo 访客**零配置**体验，并解决 Brave 新闻的浏览器 CORS。

## 本地运行
```bash
./dev.command          # 有 wrangler 则连 /api 后端一起跑；否则退回 python 静态服务
# 或纯静态：python3 -m http.server 8000 → http://localhost:8000
```
- 用 **Ollama 本地**：设置里选 Ollama → 「检测本地模型」。注意必须用 `http://localhost` 打开，`file://` 会被 Ollama CORS 拒（403）。
- 或填 DeepSeek / OpenAI / Kimi / Anthropic 的 key。
- 想要案件味道正（黑色幽默、不狗血），用 **DeepSeek** 或 Claude，别用太弱的本地小模型。

## 部署到 Cloudflare Pages（推荐，做展示）
访客打开即玩，因为后端用**你的**密钥代理 LLM 和新闻。

### 1. 部署
```bash
npm i -g wrangler
wrangler login
wrangler pages deploy .       # 在本目录执行；项目名 san-que-yi
```
（或在 Cloudflare 控制台 Pages → 连接 Git 仓库，构建输出目录填 `.`，无需构建命令。）

### 2. 配置后端密钥（Secrets）
控制台 → Pages 项目 → Settings → Environment variables（或命令行）：
```bash
wrangler pages secret put LLM_API_KEY     # 必填：DeepSeek 等 OpenAI 兼容 key，开启零配置游玩
wrangler pages secret put BRAVE_API_KEY   # 选填：Brave Search key，开启「每日真实新闻」
```
可选普通变量（非密钥）：
- `LLM_BASE_URL`（默认 `https://api.deepseek.com`）
- `DAILY_BUDGET`（默认 `500`）：全站每日 LLM 调用上限，所有访客共享一个池子，超出后后端返回 429、前端提示「额度已用尽」。**强烈建议设置**，防止额度被刷爆。

配好后，前端 `/api/health` 会探测到后端能力，自动切到「演示后端零配置」模式，并显示今日剩余额度。

## 后端接口
| 路由 | 方法 | 作用 |
|---|---|---|
| `/api/health` | GET | 返回 `{llm,news,model,quota?}`，前端据此自动配置；绑定 KV 时附带 `quota:{used,cap,remaining}` |
| `/api/llm` | POST | 代理 LLM，body `{system,user,temperature,maxTokens}` → `{text}` |
| `/api/news?q=` | GET | 代理 Brave 新闻 → `{titles:[...]}` |

## ⚠️ 成本与安全
`/api/llm` 是公开代理，**任何访客都会消耗你的 LLM 额度**。本项目已内置**每日总预算上限**（`DAILY_BUDGET` + Cloudflare KV 计数）作为成本兜底：全站每日共享一个调用池，用尽即停（次日按 UTC 零点重置）。

### 启用每日预算（推荐，两步）
1. **创建 KV namespace**（用来存当日计数）：
   ```bash
   wrangler kv namespace create QUOTA
   ```
   把返回的 `id` 填进 `wrangler.toml` `[[kv_namespaces]]` 的 `id = "..."`（本地开发可再建一个 `--preview` namespace 并填 `preview_id`）。
2. **设上限**：环境变量 `DAILY_BUDGET=500`（数字；不设默认 500）。

> 未绑定 KV 时后端不强制限流，仅本地开发无感；**生产部署务必绑定 KV 并设置 `DAILY_BUDGET`**。
> KV 计数以 UTC 日期为 key（`llm:YYYY-MM-DD`），设了 `expirationTtl` 自动过期，无需手动清理。
> 这是「总预算」限流，不区分 IP——所有访客共享池子。要更精细（按 IP 限流 / 挡机器人），可叠加 Cloudflare Turnstile。

## License
[MIT](./LICENSE) © yufree
