// StudySpark AI - secure AI backend. The API key lives only in Netlify environment variables.
import { getStore } from '@netlify/blobs';

const KEY = process.env.ANTHROPIC_API_KEY;
const MODEL = process.env.MODEL || 'claude-haiku-5-5';
const DAILY = Number(process.env.DAILY_LIMIT) || 40;
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json' } });
const clip = (v, n) => String(v ?? '').slice(0, n);

const GR = Array.from({ length: 12 }, (_, i) => `Class ${i + 1}`);
const BD = ['CBSE', 'ICSE', 'ISC', 'State Board', 'IB', 'IGCSE', 'Other'];
const NM = { short: 'short notes (about 150 words)', detailed: 'detailed notes (about 400 words)', revision: 'a quick revision sheet with mnemonics and must-remember points' };
const PA = {
  Explain: 'Explain what this is about in simple words, step by step.',
  Summarise: 'Summarise the page in short bullet points.',
  'Make questions': 'Write 6 practice questions of mixed types based on this, then list the answers.',
  'Make quiz': 'Create a 5-question multiple-choice quiz from this with 4 options each, then an answer key with short explanations.',
  'Revision notes': 'Make neat revision notes using "## " headings, "- " bullets and ==highlights==.',
  Solve: 'Solve every academic question visible, showing each step clearly and the final answer.'
};

async function ask(messages, { system, max = 2000 } = {}) {
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model: MODEL, max_tokens: max, system, messages })
  });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error?.message || 'AI error');
  return j.content.filter(b => b.type === 'text').map(b => b.text).join('');
}
async function askJson(prompt) {
  const t = await ask([{ role: 'user', content: prompt }], { max: 3000 });
  const m = t.match(/[\[{][\s\S]*[\]}]/);
  return JSON.parse(m ? m[0] : t);
}

export default async (req, context) => {
  if (req.method !== 'POST') return json({ error: 'Use POST' }, 405);
  if (!KEY) return json({ error: 'The AI is not set up yet: the API key is missing on the server.' }, 500);

  // Fair-use limit per visitor per day, so nobody can run up your bill.
  try {
    const ip = context.ip || req.headers.get('x-nf-client-connection-ip') || 'unknown';
    const store = getStore('usage'), k = new Date().toISOString().slice(0, 10) + ':' + ip;
    const used = Number(await store.get(k)) || 0;
    if (used >= DAILY) return json({ error: 'Daily AI limit reached. Please try again tomorrow.' }, 429);
    await store.set(k, String(used + 1));
  } catch (e) { console.error('limit check failed', e); }

  try {
    const b = await req.json();
    const g = GR.includes(b.grade) ? b.grade : 'Class 8', bd = BD.includes(b.board) ? b.board : 'CBSE';
    const C = `You are StudySpark AI, a friendly teacher. The student is in ${g} following the ${bd} board in India. Match that syllabus, depth and exam style. Use simple language.`;
    const topic = clip(b.topic, 200), subj = clip(b.subject, 50), n = Math.min(Math.max(parseInt(b.n) || 5, 1), 12);
    const im = b.image && /^image\/(jpeg|png|webp|gif)$/.test(b.image.type) && typeof b.image.data === 'string'
      ? { type: 'image', source: { type: 'base64', media_type: b.image.type, data: b.image.data } } : null;
    const one = text => [{ role: 'user', content: im ? [im, { type: 'text', text }] : text }];
    const JS = `${C}\nReturn ONLY valid JSON, no extra text. `;

    switch (b.kind) {
      case 'tutor': {
        const m = (Array.isArray(b.msgs) ? b.msgs : []).slice(-11).map(x => ({ role: x.role === 'assistant' ? 'assistant' : 'user', content: clip(x.content, 4000) })).filter(x => x.content);
        while (m.length && m[0].role !== 'user') m.shift();
        if (!m.length) return json({ error: 'Ask a question' }, 400);
        return json({ result: await ask(m, { system: C + '\nYou are the student AI tutor. Explain simply, solve problems step by step with reasoning, give a small example, and end with one short question to check understanding. Plain text only, no tables.' }) });
      }
      case 'notes':
        return json({ result: await ask(one(`${C}\nWrite ${NM[b.mode] || NM.short} on "${topic}" (subject: ${subj}).${b.src ? '\nBase them on this material:\n' + clip(b.src, 8000) : ''}\nFormat: lines starting with "## " for headings, "- " for bullets, ==text== to highlight key points, **term** for definitions. Include an overview, key definitions, formulas if relevant, one worked example and quick revision points. Output only the notes.`), { max: 1500 }) });
      case 'quiz': {
        const d = ['Easy', 'Medium', 'Hard'].includes(b.d) ? b.d : 'Easy';
        const r = await askJson(`${JS}Create exactly ${n} ${d} level quiz questions on "${topic}" (${subj}). Mix four types. Shapes: {"t":"mcq","q":"","o":["","","",""],"a":0,"e":"why"} where a is the index of the right option; {"t":"tf","q":"statement","a":0,"e":""} where a is 0 for true and 1 for false; {"t":"fill","q":"sentence with ____","a":"one or two word answer","e":""}; {"t":"short","q":"","a":"model answer","e":""}. Keep explanations short. Output a JSON array.`);
        const ok = (Array.isArray(r) ? r : []).filter(x => x && x.q && (x.t !== 'mcq' || (Array.isArray(x.o) && x.o[x.a] != null))).slice(0, n)
          .map(x => x.t === 'short' ? { ...x, e: 'Model answer: ' + x.a + '. ' + (x.e || '') } : x);
        if (!ok.length) throw new Error('bad quiz');
        return json({ result: ok });
      }
      case 'cards': {
        const r = await askJson(`${JS}Create 8 flashcards on "${topic}" (${subj}). Shape: [{"q":"question","a":"short answer"}]`);
        if (!Array.isArray(r) || !r.length) throw new Error('bad cards');
        return json({ result: r.map(x => ({ q: String(x.q), a: String(x.a), lv: null })) });
      }
      case 'slides': {
        const r = await askJson(`${JS}Create a presentation of exactly ${n} slides on "${topic}". First slide is the title, last is a summary. Each slide has 3 or 4 short bullets and one fitting emoji as illustration. Shape: [{"h":"slide title","b":["bullet"],"e":"emoji"}]`);
        if (!Array.isArray(r) || !r.length) throw new Error('bad slides');
        return json({ result: r.map(x => ({ h: String(x.h), b: (x.b || []).map(String), e: x.e || '📘' })) });
      }
      case 'photo':
        if (!im || !PA[b.action]) return json({ error: 'Upload a photo and choose an action' }, 400);
        return json({ result: await ask(one(`${C}\nThe image is a student photo (textbook page, worksheet, notes or question). ${PA[b.action]}`)) });
      default:
        return json({ error: 'Unknown request' }, 400);
    }
  } catch (e) {
    console.error(e);
    return json({ error: 'The AI could not answer right now. Please try again.' }, 500);
  }
};
export const config = { path: '/api/ai' };
