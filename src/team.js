// Three agents, one job: "can this product sell in China, at what CNY price,
// with what RedNote copy?" Scripted deterministic model ($0, reproducible);
// token counts estimated as chars/4 over every prompt+tool result an agent reads.
export const estTokens = s => Math.ceil(String(s).length / 4);

const MARKET_PAGE = ('China beauty market 2026: sunscreen and serum are top RedNote search categories. ' +
  'Consumers compare SPF, texture, and price per ml. Imported brands win on trust, lose on price. ' +
  'Live-stream discounts train buyers to wait for promotions. ').repeat(60); // ~8k chars, like a real fetched page

const TERMS = { sunscreen: '防晒霜', serum: '精华', moisturizer: '面霜', lipstick: '口红', shampoo: '洗发水' };
const RATES = { USD: 7.18, EUR: 7.76, GBP: 9.12 }; // dated snapshot, verify before real use

export const tools = {
  fetch_page: () => MARKET_PAGE,
  convert_currency: (amount, cur) => `${cur} ${amount} ≈ ¥${(amount * RATES[cur]).toFixed(2)}`,
  lookup_terms: words => words.map(w => `${w}→${TERMS[w] || w}`).join(', '),
};

const PRODUCTS = [
  { name: 'sunscreen serum', price: 49, cur: 'USD', words: ['sunscreen', 'serum'] },
  { name: 'moisturizer', price: 32, cur: 'EUR', words: ['moisturizer'] },
  { name: 'lipstick', price: 24, cur: 'GBP', words: ['lipstick'] },
  { name: 'shampoo', price: 18, cur: 'USD', words: ['shampoo'] },
  { name: 'sunscreen', price: 29, cur: 'USD', words: ['sunscreen'] },
];
export const productForRun = i => PRODUCTS[i % PRODUCTS.length];

// One run = researcher + pricing + copywriter on one product.
// mode 'baseline': no shared memory — every agent re-fetches the full page and
//   receives the full upstream transcript.
// mode 'shared': researcher writes compact facts to shared memory once;
//   pricing/copywriter recall only those facts, never the raw page.
export async function runTeam(product, mode, memory) {
  let tokens = 0, modelCalls = 0, toolCalls = 0;
  const read = s => { tokens += estTokens(s); };
  const brief = `Product: ${product.name}, price ${product.cur} ${product.price}. Question: sell in China? CNY price? RedNote copy?`;

  // --- Researcher ---
  modelCalls++; read(brief);
  toolCalls++; const page = tools.fetch_page(); read(page);
  const facts = `Market: ${product.name} is a top RedNote category; buyers compare texture and price/ml; imported brands win trust, lose on price.`;
  modelCalls++; read(facts);
  let transcript = `${brief}\n[researcher fetched page]\n${page}\n${facts}`;
  if (mode === 'shared') await memory.remember('researcher', `market:${product.name}`, facts);

  // --- Pricing ---
  modelCalls++;
  if (mode === 'shared') {
    const hits = await memory.recall('pricing', `market ${product.name}`);
    read(brief + hits.map(h => h.text).join('\n'));
  } else {
    read(transcript); // full upstream context
    toolCalls++; read(tools.fetch_page()); // re-fetch: no memory of researcher's page
  }
  toolCalls++; const cny = tools.convert_currency(product.price, product.cur); read(cny);
  if (mode === 'shared') await memory.remember('pricing', `price:${product.name}`, cny);
  transcript += `\n[pricing re-fetched page]\n${page}\n${cny}`;

  // --- Copywriter ---
  modelCalls++;
  let context;
  if (mode === 'shared') {
    const hits = await memory.recall('copywriter', `${product.name} market price`);
    context = brief + hits.map(h => h.text).join('\n'); read(context);
  } else {
    read(transcript);
    toolCalls++; read(tools.fetch_page()); // third fetch of the same page
  }
  toolCalls++; const terms = tools.lookup_terms(product.words); read(terms);
  const copy = `Title idea: ${terms} — ${cny}, imported quality, honest texture review.`;
  modelCalls++; read(copy);

  return { answer: `${facts} ${cny}. ${copy}`, tokens, modelCalls, toolCalls };
}
