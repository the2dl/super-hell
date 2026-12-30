const levels = new Set(['1-1', '1-2', '1-3', '1-4', '1-5', '2-1', '2-2', '2-3', '2-4', '2-5']);
const reply = (body, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

export async function onRequestGet({ env }) {
  const { results } = await env.SCORES.prepare(
    'SELECT tag, score, hero, level FROM scores ORDER BY score DESC, tag LIMIT 10'
  ).all();
  return reply(results);
}

export async function onRequestPost({ request, env }) {
  if (request.headers.get('Origin') !== new URL(request.url).origin) return reply(null, 403);
  if (request.headers.get('Content-Type') !== 'application/json') return reply(null, 415);
  const size = Number(request.headers.get('Content-Length'));
  if (!size || size > 512) return reply(null, 413);
  const body = await request.json().catch(() => null);
  if (!body || typeof body.tag !== 'string' || !/^[A-Za-z]{1,4}$/.test(body.tag) ||
      typeof body.code !== 'string' || !/^[0-9a-f]{32}$/.test(body.code) ||
      !Number.isInteger(body.score) || body.score < 1 || body.score > 5000000 ||
      !levels.has(body.level) || !['neo', 'trinity'].includes(body.hero)) return reply(null, 400);

  const tag = body.tag.toUpperCase();
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(tag + ':' + body.code));
  const hash = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
  // Claim and check ownership in one statement, even for simultaneous first posts.
  const row = await env.SCORES.prepare(`
    INSERT INTO scores (tag, owner_hash, score, hero, level) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(tag) DO UPDATE SET
      hero = CASE WHEN excluded.score > score THEN excluded.hero ELSE hero END,
      level = CASE WHEN excluded.score > score THEN excluded.level ELSE level END,
      score = max(score, excluded.score)
    WHERE owner_hash = excluded.owner_hash
    RETURNING tag, score
  `).bind(tag, hash, body.score, body.hero, body.level).first();
  return row ? reply(row) : reply(null, 409);
}
