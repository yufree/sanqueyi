# Absent Friends · 三缺一

一部 AI 生成的**群聊肥皂剧**。四个中年发小的微信群，每集一人"三缺一"——失踪的那位不接电话、不回消息，剩下的三人在群里聊、你作为"新朋友"被拉进来一起挖线索，限 20 轮后给出你的推断，三人各自打分，**缺席者最后登场**亲自点评你的推理。**真相不唯一**，每集由"导演 AI"现场生成，可接当下时事，跨集用**世界书**累积连载，自动按「第 N 集」编号。

![每日一案示例](每日一案_阿D_2026_5_31.png)

## 为什么不一样
市面上多数 AI 悬疑游戏是"你是侦探 → 一对一审讯嫌疑人"。**三缺一不是推理游戏，是群聊肥皂剧**：
- **群聊动力学**：多个角色同时在群里互相接话、抬杠、跑题，不是你逐个盘问。
- **偏见即线索**：每个角色顺着自己性格解读线索（爱算账的从钱看、丧的往坏处想），真相在偏见碰撞中浮现。
- **真相不唯一**：2-3 种都自洽的解释，没有唯一真凶，要的是荒诞感而非"破案"。
- **缺席者登场**：每集结尾失踪者回归，用 meta 视角点破"你们每个人推理的其实都是在说你自己"。

## 快速开始

**自带 key，本地即玩**——无需部署后端，你的 key 只存在浏览器 `localStorage` 里，不上传任何地方。

```bash
./dev.command          # 双击或运行；没 wrangler 则退回 python 静态服务
# 或纯静态：python3 -m http.server 8000 → 打开 http://localhost:8000
```

打开后，在设置面板选一个 LLM 来源：
- **DeepSeek**（推荐，案件味道最正，充 ¥10 够玩很久）— 填 `sk-...` key
- **Ollama 本地**（完全免费零配置）— 选 Ollama → 「检测本地模型」。⚠️ 必须用 `http://localhost` 打开，`file://` 会被 Ollama CORS 拒
- **OpenAI / Kimi / Anthropic** — 填对应 key 即可

> 💡 想要黑色幽默味道正、不狗血，用 **DeepSeek** 或 **Claude**，别用太弱的本地小模型。

## 角色阵容

四个中年发小，每集一人"三缺一"：

| 角色 | 一句话 | 执念（剧情钩子） |
|---|---|---|
| ⚽ **老A** 42岁 | 国企行政，国足死忠，边看边骂边赌球，膝盖不好从不运动 | 国足、前妻有没有后悔、自己是不是老了 |
| 📈 **大B** 41岁 | 土木人转股民，炒股二十年稳赔不赚，极度抠门，午饭带饭盒 | 翻本、证明判断没错、要不要认亏 |
| 🫥 **C君** 40岁 | 后端程序员，存在感平均的"隐形人"，朋友圈停更三年 | 那段十年恋爱到底谁的问题、是不是不会跟人亲近了 |
| 🌱 **阿D** 39岁 | 打零工的理想主义者，单亲长大，父亲节必失联，会写诗 | 被需要、别变成自己父亲、那个从不提的"某人" |

每个角色的执念是现成的剧情钩子——导演 AI 生成的失踪原因会自然挂到这些执念上，线索的偏见投射也有了性格依据。

---

## 进阶：部署到 Cloudflare Pages（可选）

如果你想做一个**访客零配置**的线上 demo（后端用你的密钥代理 LLM），可以部署到 Cloudflare Pages。访客打开即玩，不需要自己填 key。

```bash
npm i -g wrangler && wrangler login
wrangler pages deploy .       # 项目名 san-que-yi
```

配置后端密钥（Secrets）：
```bash
wrangler pages secret put LLM_API_KEY     # 必填：OpenAI 兼容 key（DeepSeek 等）
wrangler pages secret put LLM_BASE_URL    # 选填：默认 https://api.deepseek.com
wrangler pages secret put LLM_MODEL       # 选填：默认 deepseek-chat
wrangler pages secret put DAILY_BUDGET    # 选填：每日全站调用上限，默认 500
```

### ⚠️ 成本与限流
`/api/llm` 是公开代理，**任何访客都会消耗你的额度**。已内置每日总预算限流（Cloudflare KV 计数）：
```bash
wrangler kv namespace create QUOTA   # 把返回的 id 填进 wrangler.toml
```
未绑定 KV 时不强制限流；生产部署务必绑定 KV 并设置 `DAILY_BUDGET`。

> **注意**：部分 LLM 提供商的免费模型对 Cloudflare 共享出口 IP 有严格限流（共享 IP 池被其他项目拖累）。线上 demo 建议用付费但便宜的模型（如 DeepSeek `deepseek-chat`），避免免费模型的 IP 限流问题。

### 后端接口
| 路由 | 方法 | 作用 |
|---|---|---|
| `/api/health` | GET | 返回 `{llm,news,model,quota?}`，前端据此自动配置 |
| `/api/llm` | POST | 代理 LLM，body `{system,user,temperature,maxTokens}` → `{text}` |
| `/api/news?q=` | GET | 代理 Brave 新闻 → `{titles:[...]}` |

## 数据
世界书、配置、key 全部存在浏览器 `localStorage`，不入后端、不上传。后端只做无状态代理。

## License
[MIT](./LICENSE) © yufree
