import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LocalMemory, createMemory } from '../src/memory.js';
import { runTeam, productForRun, tools } from '../src/team.js';

test('tools: currency and terms', () => {
  assert.match(tools.convert_currency(49, 'USD'), /¥351\.82/);
  assert.match(tools.lookup_terms(['sunscreen', 'serum']), /防晒霜/);
});

test('local memory: write then recall across agents', async () => {
  const m = new LocalMemory();
  await m.remember('researcher', 'market:sunscreen serum', 'top RedNote category');
  const hits = await m.recall('copywriter', 'market sunscreen');
  assert.equal(hits.length, 1);
  assert.equal(hits[0].by, 'researcher');
});

test('shared mode uses far fewer tokens and tool calls, same answer facts', async () => {
  const base = await runTeam(productForRun(0), 'baseline', new LocalMemory());
  const shared = await runTeam(productForRun(0), 'shared', new LocalMemory());
  assert.ok(shared.tokens < base.tokens * 0.2, `${shared.tokens} vs ${base.tokens}`);
  assert.ok(shared.toolCalls < base.toolCalls);
  assert.match(shared.answer, /¥351\.82/);
  assert.match(base.answer, /¥351\.82/);
});

test('10-run bench: shared saves >80% tokens deterministically', async () => {
  let bt = 0, st = 0;
  const mem = new LocalMemory();
  for (let i = 0; i < 10; i++) {
    bt += (await runTeam(productForRun(i), 'baseline', new LocalMemory())).tokens;
    st += (await runTeam(productForRun(i), 'shared', mem)).tokens;
  }
  assert.ok(st < bt * 0.2, `${st} vs ${bt}`);
});

test('createMemory falls back to local without API key', async () => {
  const old = process.env.MEKO_API_KEY; delete process.env.MEKO_API_KEY;
  const { backend } = await createMemory();
  assert.equal(backend, 'local-fallback');
  if (old) process.env.MEKO_API_KEY = old;
});
