# HackerEarth submission — final field text (user approved submission 2026-12-28)

Official requirements verified 2026-12-28: demo video link under 5 minutes;
public GitHub repo with setup instructions; documentation optional.
Deadline Jan 17, 2027 11:59 PM PT (= Jan 18, 2027 15:59 Beijing).
Every project must use Meko.

## Title
China Market Team — 3 Agents, 1 Shared Memory, 83% Fewer Tokens

## Tagline
A researcher, a pricing agent, and a copywriter answer "can this sell in
China?" — sharing compact facts through Meko memory instead of re-reading
the same page three times.

## Description
Global sellers keep asking the same three questions about a product: Is
there demand in China? What should the CNY price be? What RedNote copy
works? We built a three-agent team that answers all three: a Researcher
fetches the market page, a Pricing agent converts USD to CNY, and a
Copywriter maps product terms to RedNote search terms.

The problem: without shared memory, every agent re-fetches the same
8k-character market page and receives the full upstream transcript. Most
of the token bill is agents re-reading what a teammate already read.

The fix: one shared memory on Meko. The Researcher writes compact facts
once; Pricing and Copywriter recall only those facts. Our memory layer is
a single interface with two backends — MekoMemory (Meko MCP at
https://mcp.mekodata.ai/mcp, using datapack_search/datapack_create,
conversation_create, memory_add, memory_search, all agents sharing one
bucket contextcon:team so a fact written by one agent is recallable by
the others) and an identical local fallback for offline reproduction.

Measured results (scripted deterministic model, $0, reproducible —
npm run bench, raw data in results/bench-10.json): over 10 runs each
with 5 rotating products, measured against the live Meko backend
(20 writes / 20 reads), baseline used 213,630 tokens and 50 tool calls;
shared memory used 36,514 tokens and 30 tool calls. That is 83% fewer
tokens and 40% fewer tool calls, with identical final answers
(e.g. USD 49 = about 351.82 CNY). Without an API key the same code runs
the local fallback (39,216 tokens, 82% saved); the CLI prints the
backend on every run, so nothing is hidden.

## Tech / Meko usage
Node.js 20+, zero dependencies. Meko MCP (Bearer MEKO_API_KEY), tools:
datapack_search, datapack_create, conversation_create, memory_add,
memory_search; shared agent bucket contextcon:team. Tests: 5/5.

## Links
- Repo: https://github.com/zxpzj11/contextcon-china-market-team
- Demo video (under 5 min, screen-only, no face): [fill after upload]
