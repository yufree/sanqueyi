#!/bin/bash
# 双击或运行：本地联调《三缺一》
# 有 wrangler → 连同 /api 后端一起跑（Pages Functions）；否则退回纯静态服务。
cd "$(dirname "$0")"

if command -v wrangler >/dev/null 2>&1; then
  echo "▶ 用 wrangler pages dev 启动（含 /api 后端）"
  echo "  提示：要让演示后端可用，先在本终端 export 密钥，例如："
  echo "    export LLM_API_KEY=sk-...   # DeepSeek 等 OpenAI 兼容"
  echo "    export BRAVE_API_KEY=...    # 选填，开启真实新闻"
  echo "  wrangler 会把它们透传给 functions。打开它给出的本地地址即可。"
  echo
  wrangler pages dev . \
    ${LLM_API_KEY:+--binding LLM_API_KEY="$LLM_API_KEY"} \
    ${LLM_BASE_URL:+--binding LLM_BASE_URL="$LLM_BASE_URL"} \
    ${LLM_MODEL:+--binding LLM_MODEL="$LLM_MODEL"} \
    ${BRAVE_API_KEY:+--binding BRAVE_API_KEY="$BRAVE_API_KEY"}
else
  echo "▶ 未检测到 wrangler，用 python 静态服务（无 /api 后端，仅本地 key/Ollama 可玩）"
  echo "  打开 http://localhost:8000"
  python3 -m http.server 8000
fi
