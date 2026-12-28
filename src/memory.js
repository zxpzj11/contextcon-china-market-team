// Shared-memory interface with two backends:
//  - MekoMemory: Meko MCP (https://mcp.mekodata.ai/mcp), Bearer MEKO_API_KEY
//  - LocalMemory: in-process fallback, identical interface
// Interface: init(), remember(agentId, key, text), recall(agentId, query) -> [{key,text}], stats()
import crypto from 'node:crypto';

export class LocalMemory {
  constructor() { this.store = new Map(); this.reads = 0; this.writes = 0; this.backend = 'local-fallback'; }
  async init() { return { ok: true, backend: this.backend }; }
  async remember(agentId, key, text) {
    this.writes++;
    this.store.set(key, { key, text, agentId, ts: Date.now() });
    return { ok: true };
  }
  async recall(agentId, query) {
    this.reads++;
    const terms = query.toLowerCase().split(/\W+/).filter(Boolean);
    return [...this.store.values()]
      .filter(e => terms.some(t => (e.key + ' ' + e.text).toLowerCase().includes(t)))
      .map(({ key, text, agentId: by }) => ({ key, text, by }));
  }
  stats() { return { backend: this.backend, reads: this.reads, writes: this.writes, entries: this.store.size }; }
}

export class MekoMemory {
  constructor({ endpoint = 'https://mcp.mekodata.ai/mcp', apiKey = process.env.MEKO_API_KEY, datapackName = 'contextcon-china-market-team' } = {}) {
    this.endpoint = endpoint; this.apiKey = apiKey; this.datapackName = datapackName;
    this.reads = 0; this.writes = 0; this.backend = 'meko-mcp';
    this.datapackId = process.env.MEKO_DATAPACK_ID || null;
    this.conversationId = process.env.MEKO_CONVERSATION_ID || crypto.randomUUID();
    this.agentId = 'contextcon:team'; // shared bucket: all 3 agents read/write same agent_id
    this._id = 0;
  }
  async _call(name, args) {
    const r = await fetch(this.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json, text/event-stream', 'Authorization': `Bearer ${this.apiKey}` },
      body: JSON.stringify({ jsonrpc: '2.0', id: ++this._id, method: 'tools/call', params: { name, arguments: args } }),
    });
    const t = await r.text();
    const line = t.split('\n').find(l => l.startsWith('data:'));
    if (!line) throw new Error(`Meko ${name}: no data line (HTTP ${r.status})`);
    const j = JSON.parse(line.slice(5));
    const txt = j.result?.content?.map(c => c.text).join('') ?? '';
    let parsed; try { parsed = JSON.parse(txt); } catch { parsed = { raw: txt }; }
    if (parsed.error) throw new Error(`Meko ${name}: ${parsed.error} ${parsed.detail || ''}`.trim());
    return parsed;
  }
  async init() {
    if (!this.apiKey) throw new Error('MEKO_API_KEY not set');
    if (!this.datapackId) {
      // Reuse an existing datapack with our name; create only if absent.
      try {
        const found = await this._call('datapack_search', { name: this.datapackName, limit: 5, conversation_id: this.conversationId });
        const rows = found.datapacks || found.results || found.items || [];
        const hit = rows.find(d => d.name === this.datapackName) || rows[0];
        if (hit) this.datapackId = hit.datapack_id || hit.id;
      } catch { /* search unavailable: fall through to create */ }
    }
    if (!this.datapackId) {
      const dp = await this._call('datapack_create', { name: this.datapackName, conversation_id: this.conversationId });
      this.datapackId = dp.datapack_id || dp.id || dp.datapack?.id;
      if (!this.datapackId) throw new Error('datapack_create returned no id');
    }
    const conv = await this._call('conversation_create', { agent_id: this.agentId, title: 'contextcon china market team', datapack_id: this.datapackId });
    this.conversationId = conv.conversation_id || conv.id || this.conversationId;
    return { ok: true, backend: this.backend, datapackId: this.datapackId };
  }
  async remember(agentId, key, text) {
    this.writes++;
    await this._call('memory_add', { text: `[${key}] (by ${agentId}) ${text}`, conversation_id: this.conversationId, agent_id: this.agentId, datapack_id: this.datapackId, metadata: { key, agent: agentId } });
    return { ok: true };
  }
  async recall(agentId, query) {
    this.reads++;
    const res = await this._call('memory_search', { query, conversation_id: this.conversationId, agent_id: this.agentId, datapack_id: this.datapackId, limit: 10 });
    const items = res.results || res.memories || res.items || [];
    return items.map(m => ({ key: m.metadata?.key || 'memory', text: m.memory || m.text || m.content || '', by: m.metadata?.agent || 'team' }));
  }
  stats() { return { backend: this.backend, reads: this.reads, writes: this.writes, datapackId: this.datapackId }; }
}

// Try Meko first; on any failure fall back to local with the reason recorded.
export async function createMemory({ preferMeko = true } = {}) {
  if (preferMeko && process.env.MEKO_API_KEY) {
    const meko = new MekoMemory();
    try { await meko.init(); return { memory: meko, backend: 'meko-mcp', note: 'Meko datapack ready' }; }
    catch (e) { return { memory: new LocalMemory(), backend: 'local-fallback', note: `Meko unavailable: ${e.message}` }; }
  }
  return { memory: new LocalMemory(), backend: 'local-fallback', note: process.env.MEKO_API_KEY ? 'Meko disabled by flag' : 'MEKO_API_KEY not set' };
}
