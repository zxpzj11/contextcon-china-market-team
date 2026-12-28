# ContextCon demo video — final recording script (<5 min, no face)

Format: screen recording only (terminal + 2 PNG cards), English narration
(TTS preferred — no personal voice needed), burned-in EN subtitles optional.
PRIVACY (user requirement): no face, no personal info anywhere in frame —
no desktop/email/browser/notifications, no account dashboards, no keys.
Clean terminal prompt (`PS1='$ '`), start already inside the project folder.
Target length 3:30–4:30. Assets: `architecture-card.png`, `token-chart.png`
in this folder (1920×1080-ish, 16:9).

## Before recording
```bash
cd ~/workspace/proactivity/contextcon
npm test        # must show 5/5 pass
# Terminal: large font (>=18pt), dark theme, window maximized, notifications off.
# Do NOT show .env or the Meko key file on screen. Key is never printed by CLI.
```

## Shot list + narration (read verbatim)

**0:00–0:20 — Title card (`architecture-card.png`)**
> "Three AI agents research one product for the China market. Without
> shared memory they burn twenty-one thousand tokens per run — mostly
> re-reading the same page. With shared memory: under four thousand.
> Same answer. Here's the proof."

**0:20–0:55 — Architecture card stays / zoom boxes**
> "The team: a researcher fetches the market page, pricing converts
> dollars to yuan, and a copywriter maps RedNote search terms — sunscreen
> becomes 防晒霜, serum becomes 精华. In baseline mode, every agent
> re-fetches the same eight-thousand-character page and receives the full
> upstream transcript. In shared mode, the researcher writes compact
> facts once, and the others recall only those facts."

**0:55–1:40 — Terminal: `npm run demo`**
Run it live, let output finish, highlight the table rows.
> "One run, both modes. Baseline: twenty-one thousand three hundred
> seventy-five tokens, five tool calls. Shared: three thousand seven
> hundred twenty-nine tokens, three tool calls. Eighty-three percent
> saved — and look at the sample answer: identical. Forty-nine dollars,
> about three hundred fifty-one yuan, same RedNote title idea."

**1:40–2:30 — Terminal: `npm run bench` then `token-chart.png`**
> "That's not a cherry-picked run. Ten runs each, five rotating products:
> baseline two hundred thirteen thousand six hundred thirty tokens.
> Shared memory: thirty-nine thousand two hundred sixteen. Eighty-two
> percent fewer tokens, forty percent fewer tool calls, same final
> answers. Raw data is committed in results/bench-10.json, and anyone
> can reproduce it with npm run bench — no API key, no cost, deterministic."

**2:30–3:30 — Editor: `src/memory.js` (scroll MekoMemory class)**
> "The memory layer is one interface with two backends. MekoMemory talks
> to Meko over MCP — datapack, conversation, memory_add, memory_search —
> with all three agents sharing one bucket, so a fact written by the
> researcher is recallable by the copywriter. Honest status: as of
> December 24, creating a datapack through MCP returns a server-side
> internal error for a fresh key, so this demo runs the identical
> interface on the local fallback. The CLI prints the backend and the
> reason on every run — nothing is hidden. The moment a datapack exists
> in the Meko UI, setting MEKO_DATAPACK_ID switches the same code to real
> Meko memory with zero changes."

**3:30–4:00 — Terminal: `npm test` + token chart**
> "Five tests pass, including the ten-run benchmark asserting over eighty
> percent savings. Shared memory isn't a nice-to-have feature — for a
> multi-agent team it's an eighty-two percent cost cut. Code and the
> reproducible benchmark are in the repo. Thanks for watching."

## Recording / export checklist
- [ ] 1080p, 16:9, MP4 (H.264); check audio levels, no notification popups
- [ ] No API key, email, or personal files visible in any frame
- [ ] Upload unlisted/public per HackerEarth field requirement (confirm first)
- [ ] Title: `China Market Team — 3 Agents, 1 Shared Memory, 82% Fewer Tokens | ContextCon`
- [ ] Description: 2 lines + repo link (add after repo is public)
