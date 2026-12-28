import fs from 'node:fs';
import { createMemory, LocalMemory } from './memory.js';
import { runTeam, productForRun } from './team.js';

const args = process.argv.slice(2);
const benchN = args.includes('--bench') ? parseInt(args[args.indexOf('--bench') + 1] || '10', 10) : 1;

const { memory, backend, note } = await createMemory();
console.log(`memory backend: ${backend} (${note})`);

async function bench(mode, mem, n) {
  const rows = [];
  for (let i = 0; i < n; i++) rows.push(await runTeam(productForRun(i), mode, mem));
  const sum = k => rows.reduce((a, r) => a + r[k], 0);
  return { mode, runs: n, tokens: sum('tokens'), avgTokens: Math.round(sum('tokens') / n), modelCalls: sum('modelCalls'), toolCalls: sum('toolCalls'), sample: rows[0].answer };
}

const baseline = await bench('baseline', new LocalMemory(), benchN);
const shared = await bench('shared', memory, benchN);
const saved = Math.round((1 - shared.tokens / baseline.tokens) * 100);

console.log(`\n| mode | runs | total tokens | avg tokens/run | model calls | tool calls |`);
console.log(`|---|---|---|---|---|---|`);
for (const r of [baseline, shared]) console.log(`| ${r.mode} | ${r.runs} | ${r.tokens} | ${r.avgTokens} | ${r.modelCalls} | ${r.toolCalls} |`);
console.log(`\nshared memory saves ${saved}% tokens (${baseline.tokens} -> ${shared.tokens}) over ${benchN} runs each`);
console.log(`sample answer: ${shared.sample}`);
console.log(`memory stats: ${JSON.stringify(memory.stats())}`);

fs.mkdirSync(new URL('../results', import.meta.url), { recursive: true });
fs.writeFileSync(new URL(`../results/bench-${benchN}.json`, import.meta.url),
  JSON.stringify({ date: new Date().toISOString(), backend, note, baseline, shared, savedPct: saved }, null, 2));
