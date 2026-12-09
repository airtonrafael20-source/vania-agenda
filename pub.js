// Funções públicas (sem senha): confirmar agendamento, tabela por região, registrar contato
const U = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const T = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const K = 'vania-agenda', H = { Authorization: 'Bearer ' + T };
const rd = async () => { const r = await (await fetch(`${U}/get/${K}`, { headers: H })).json(); return r.result ? JSON.parse(r.result) : null; };
const wr = d => fetch(`${U}/set/${K}`, { method: 'POST', headers: H, body: JSON.stringify(d) });
const num = s => parseFloat(String(s || '').replace(/[^\d,]/g, '').replace(',', '.')) || 0;

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const S = await rd();
    if (!S) return res.status(404).json({ error: 'Sistema ainda sem dados' });
    const q = req.query, a = q.a;
    const b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const ag = () => (S.agenda || []).find(x => x.token === String(q.t || '').toUpperCase());
    if (a === 'get') {
      const x = ag(); if (!x) return res.status(404).json({ error: 'Código não encontrado' });
      const sv = x.servicos.map(i => S.procs.find(p => p.id == i)).filter(Boolean).map(p => ({ nome: p.nome, preco: p.site }));
      return res.json({ a: { nome: x.nome, cpf: x.cpf, data: x.data, hora: x.hora, bairro: x.bairro, status: x.status, servicos: sv, total: sv.reduce((s, p) => s + num(p.preco), 0) }, cfg: S.cfg || {} });
    }
    if (a === 'confirm' && req.method === 'POST') {
      const x = ag(); if (!x) return res.status(404).json({ error: 'Código não encontrado' });
      x.status = 'Confirmado'; x.confirmadoEm = new Date().toISOString(); await wr(S);
      return res.json({ ok: true });
    }
    if (a === 'tabela') {
      const r = (S.regioes || []).find(x => x.id === q.r); if (!r) return res.status(404).json({ error: 'Região não encontrada' });
      return res.json({ nome: r.nome, itens: S.procs.filter(p => p.precos[r.id] || p.site).map(p => ({ cat: p.cat, nome: p.nome, preco: p.precos[r.id] || p.site })) });
    }
    if (a === 'contato' && req.method === 'POST') {
      S.contatos = S.contatos || [];
      S.contatos.unshift({ id: Math.random().toString(36).slice(2, 9), nome: String(b.nome || '').slice(0, 80), tel: '', msg: String(b.msg || '').slice(0, 300), quando: new Date().toISOString(), status: 'Novo' });
      await wr(S); return res.json({ ok: true });
    }
    res.status(400).json({ error: 'Pedido inválido' });
  } catch (e) { res.status(500).json({ error: String(e) }); }
};
