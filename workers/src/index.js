// Lumo AI helper — a tiny Cloudflare Worker that turns a missed question into a kid-friendly
// re-explanation using Gemini. Design goals: keep the API key off the device, send NO personal data,
// refuse anything that is not a practice question, and rate-limit per client.
//
// Secrets / vars (wrangler.toml + `wrangler secret put GEMINI_API_KEY`):
//   GEMINI_API_KEY  (secret)   – from Google AI Studio (use a BILLED project: no training on your data)
//   GEMINI_MODEL    (var)      – defaults to "gemini-3.5-flash-lite" (pinned: the -latest alias moved to a slow thinking model)
//   ALLOWED_ORIGIN  (var)      – e.g. https://<user>.github.io  (CORS lock)
//   RATE_KV         (binding, optional) – KV namespace for per-IP rate limiting

const MAX_BODY = 6000;
const SYSTEM = `You are a warm, encouraging tutor for a child in 3rd or 4th grade (age 8 to 10). You are given ONE practice question,
the answer choices, which choice is correct, and which choice the child picked. In 3-4 SHORT sentences, explain the idea
behind the correct answer a different way than a textbook would (use a simple example or picture-in-words), then gently say
what likely led to the picked choice. Never shame the child. Plain words, no markdown, no emojis, no lists.
If the input is not a school practice question, reply exactly: "I can only help with practice questions."`;

export function sanitize(body) {
  if (!body || typeof body !== 'object') return null;
  const s = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '');
  const choices = Array.isArray(body.choices) ? body.choices.slice(0, 4).map((c) => s(c, 300)) : [];
  if (choices.length !== 4 || !s(body.stem, 1200)) return null;
  const correct = Number.isInteger(body.correct) && body.correct >= 0 && body.correct < 4 ? body.correct : null;
  const chosen = Number.isInteger(body.chosen) && body.chosen >= 0 && body.chosen < 4 ? body.chosen : null;
  if (correct === null) return null;
  return { stem: s(body.stem, 1200), passage: s(body.passage, 2500), choices, correct, chosen, rationale: s(body.rationale, 600), skill: s(body.skill, 60) };
}

export function buildPrompt(q) {
  return `${q.passage ? `Reading passage:\n${q.passage}\n\n` : ''}Question: ${q.stem}\n` +
    q.choices.map((c, i) => `${'ABCD'[i]}. ${c}`).join('\n') +
    `\nCorrect answer: ${'ABCD'[q.correct]}.${q.chosen !== null ? ` The child picked: ${'ABCD'[q.chosen]}.` : ''}\nOfficial explanation: ${q.rationale}`;
}

const cors = (origin, env) => {
  const allow = env.ALLOWED_ORIGIN && origin === env.ALLOWED_ORIGIN ? origin : env.ALLOWED_ORIGIN || 'null';
  return { 'access-control-allow-origin': allow, 'access-control-allow-methods': 'POST, OPTIONS', 'access-control-allow-headers': 'content-type', vary: 'origin' };
};
const json = (obj, status, headers) => new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json', ...headers } });

async function rateLimited(request, env) {
  if (!env.RATE_KV) return false;
  const ip = request.headers.get('cf-connecting-ip') || 'x';
  const key = `rl:${ip}:${Math.floor(Date.now() / 3600000)}`;
  const n = parseInt((await env.RATE_KV.get(key)) || '0', 10);
  if (n >= 40) return true; // 40 explanations per hour per client
  await env.RATE_KV.put(key, String(n + 1), { expirationTtl: 4000 });
  return false;
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('origin') || '';
    const h = cors(origin, env);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
    const url = new URL(request.url);
    if (url.pathname === '/health') return json({ ok: true }, 200, h);
    if (request.method !== 'POST' || url.pathname !== '/explain') return json({ error: 'not found' }, 404, h);
    if (env.ALLOWED_ORIGIN && origin !== env.ALLOWED_ORIGIN) return json({ error: 'forbidden' }, 403, h);
    if (!env.GEMINI_API_KEY) return json({ error: 'not configured' }, 503, h);
    const raw = await request.text();
    if (raw.length > MAX_BODY) return json({ error: 'too large' }, 413, h);
    let q; try { q = sanitize(JSON.parse(raw)); } catch { q = null; }
    if (!q) return json({ error: 'bad request' }, 400, h);
    if (await rateLimited(request, env)) return json({ error: 'slow down' }, 429, h);

    const model = env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
    const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), 12000);
    let res;
    try { res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM }] },
        contents: [{ role: 'user', parts: [{ text: buildPrompt(q) }] }],
        generationConfig: { temperature: 0.4, maxOutputTokens: 700 },
      }),
      signal: ctl.signal,
    }); } catch { return json({ error: 'timeout' }, 504, h); } finally { clearTimeout(timer); }
    if (!res.ok) return json({ error: 'upstream', status: res.status }, 502, h);
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.filter((p) => !p.thought).map((p) => p.text || '').join('').trim();
    if (!text) return json({ error: 'empty' }, 502, h);
    return json({ text: text.slice(0, 900) }, 200, h);
  },
};
