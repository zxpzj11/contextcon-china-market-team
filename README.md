# ContextCon — China Market Team with Shared Memory

![Architecture](submission/architecture-card.png)

**Theme: token efficiency + shared memory.** Three agents (researcher,
pricing, copywriter) answer one question for global sellers: *"Can this
product sell in China, at what CNY price, with what RedNote copy?"*

Without shared memory, every agent re-fetches the same 8k-char market page
and receives the full upstream transcript. With shared memory, the
researcher writes compact facts once into Meko; pricing and copywriter
recall only those facts.

## Results — measured on real Meko memory (2026-12-28)

Scripted deterministic model ($0, reproducible), 10 runs each, 5 rotating
products, tokens estimated chars/4 over every prompt + tool result an
agent reads. Shared mode ran against the live Meko MCP server
(`memory backend: meko-mcp`, 20 writes / 20 reads):

| mode | runs | total tokens | avg tokens/run | model calls | tool calls |
|---|---|---|---|---|---|
| baseline (no shared memory) | 10 | 213,630 | 21,363 | 50 | 50 |
| shared memory (Meko MCP) | 10 | 36,514 | 3,651 | 50 | 30 |

**Shared memory saves 83% of tokens** and 40% of tool calls, same final
answer (e.g. USD 49 ≈ ¥351.82, sunscreen→防晒霜, serum→精华).

![Token chart](submission/token-chart.png)

Raw data: `results/bench-10.json` (backend field: `meko-mcp`).
Reproduce: `MEKO_API_KEY=<your key> npm run bench`.
Without a key the identical interface runs on the local fallback
(39,216 tokens, 82% saved) so judges can verify offline at $0.

## Architecture

```
brief ─> Researcher ──fetch_page──> writes facts ─┐
         Pricing ──convert_currency──> writes price ┤ shared memory
         Copywriter ──lookup_terms──> RedNote copy  ┘ (Meko MCP / local)
```

- `src/team.js` — the three agents + tools; baseline vs shared modes.
- `src/memory.js` — one interface, two backends:
  - **MekoMemory**: Meko MCP (`https://mcp.mekodata.ai/mcp`, Bearer
    `MEKO_API_KEY`). All agents share one `agent_id` bucket
    (`contextcon:team`) inside one datapack, so a fact written by the
    researcher is recallable by the copywriter. Uses `datapack_search`
    (reuse by name) / `datapack_create`, `conversation_create`,
    `memory_add`, `memory_search`.
  - **LocalMemory**: in-process fallback, identical interface.
  - `createMemory()` tries Meko first and falls back with the reason
    printed on every run — the backend is never hidden.
- `src/cli.js` — `--compare` (1 run) / `--bench 10` comparison table.

## Setup

```bash
node --version   # >= 20, no dependencies
npm test         # 5 tests
npm run demo     # 1-run comparison (local fallback without a key)
npm run bench    # 10 runs each + results/bench-10.json

# With real Meko memory (datapack is found by name or created):
MEKO_API_KEY=<your key> npm run bench
```

Never commit the API key; it is read only from `MEKO_API_KEY`.

## Honest notes

- The model is scripted/deterministic by design: the benchmark isolates
  the memory variable (same prompts, same answers, only recall differs),
  costs $0, and reproduces exactly. Token counts are chars/4 estimates
  over everything an agent reads, stated openly.
- On 2026-12-24 `datapack_create` returned a server-side INTERNAL_ERROR
  for a fresh key; by 2026-12-28 it works, and the numbers above are
  from the live Meko backend.
