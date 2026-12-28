# Demo video script (<5 min)

**0:00–0:30 Hook.** "Three AI agents research one product for the China
market. Without shared memory they burn 21k tokens per run — mostly
re-reading the same page. With shared memory: 3.9k. Here's the proof."

**0:30–1:15 The team.** Show architecture diagram (README): researcher
fetches market page → pricing converts USD→CNY → copywriter maps RedNote
terms (防晒霜/精华). Same job, two modes.

**1:15–2:15 Baseline.** Run `npm run demo` baseline half / show bench
table: each agent re-fetches the 8k-char page, full transcript passed
along. 213,630 tokens over 10 runs, 50 tool calls.

**2:15–3:30 Shared memory.** Researcher writes compact facts once;
pricing/copywriter recall only facts. Show memory stats (20 writes,
20 reads) and the table: 36,514 tokens, 30 tool calls — **83% saved**,
identical answer ¥351.82.

**3:30–4:15 Meko.** Show `src/memory.js`: Meko MCP client
(datapack/conversation/memory_add/memory_search), one shared agent bucket.
Honest note: datapack creation via MCP currently errors server-side, so
the demo runs the identical interface on the local fallback; set
`MEKO_DATAPACK_ID` and it switches with zero code changes.

**4:15–4:45 Close.** "Shared memory isn't a feature, it's an 83% cost
cut. Code and reproducible benchmark in the repo — `npm run bench`."
