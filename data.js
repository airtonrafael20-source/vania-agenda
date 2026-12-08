// Vercel Function: lê/grava todos os dados do app (protegido por senha)
const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const KEY = 'vania-agenda';

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!process.env.APP_PASSWORD || req.headers['x-pass'] !== process.env.APP_PASSWORD)
    return res.status(401).json({ error: 'senha' });
  if (!URL_ || !TOKEN) return res.status(500).json({ error: 'Banco (Upstash Redis) não conectado' });
  const H = { Authorization: `Bearer ${TOKEN}` };
  try {
    if (req.method === 'GET') {
      const r = await (await fetch(`${URL_}/get/${KEY}`, { headers: H })).json();
      return res.json({ data: r.result ? JSON.parse(r.result) : null });
    }
    if (req.method === 'PUT') {
      const body = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
      await fetch(`${URL_}/set/${KEY}`, { method: 'POST', headers: H, body });
      return res.json({ ok: true });
    }
    res.status(405).end();
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
};
