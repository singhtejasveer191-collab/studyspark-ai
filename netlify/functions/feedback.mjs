// Shared feedback wall: everyone can read all feedback, and anyone can add theirs.
import { getStore } from '@netlify/blobs';
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const clip = (v, n) => String(v ?? '').trim().slice(0, n);
const TYPES = ['Suggestion', 'Bug report', 'Feature request', 'General feedback'];

export default async (req, context) => {
  const store = getStore('feedback');
  if (req.method === 'GET') return json({ items: (await store.get('all', { type: 'json' })) || [] });
  if (req.method !== 'POST') return json({ error: 'Not allowed' }, 405);
  try {
    const b = await req.json();
    const stars = Math.min(5, Math.max(0, parseInt(b.stars) || 0)), message = clip(b.message, 1000);
    if (!stars && !message) return json({ error: 'Add a rating or a message' }, 400);
    // at most 5 feedback posts per visitor per day (stops spam)
    const ip = context.ip || req.headers.get('x-nf-client-connection-ip') || 'unknown';
    const day = new Date().toISOString().slice(0, 10), usage = getStore('usage'), k = `fb:${day}:${ip}`;
    const used = Number(await usage.get(k)) || 0;
    if (used >= 5) return json({ error: 'You have sent enough feedback for today. Thank you!' }, 429);
    await usage.set(k, String(used + 1));
    const all = (await store.get('all', { type: 'json' })) || [];
    all.unshift({ name: clip(b.name, 30).split(' ')[0] || 'Student', type: TYPES.includes(b.type) ? b.type : 'General feedback', stars, message, date: day });
    await store.setJSON('all', all.slice(0, 500));
    return json({ ok: true });
  } catch (e) {
    console.error(e);
    return json({ error: 'Could not save feedback. Please try again.' }, 500);
  }
};
export const config = { path: '/api/feedback' };
