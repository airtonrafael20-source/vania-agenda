// Lê os serviços e pacotes do site e devolve nome + preço
const SITE = 'https://vaniaalvesestetica.com/services';
const ent = s => s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#x([0-9a-f]+);/gi, (m, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (m, d) => String.fromCodePoint(+d));
function parse(html) {
  const t = ent(html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, '').replace(/<h3\b[^>]*>/gi, '\n§')
    .replace(/<\/?(br|p|div|h[1-6]|li|ul|ol|section|tr|td)\b[^>]*>/gi, '\n').replace(/<[^>]+>/g, ''));
  const L = t.split('\n').map(x => x.replace(/[\u200B-\u200D\uFEFF]/g, '').replace(/\s+/g, ' ').trim()).filter(x => x && x !== '§');
  const P = /^(a partir de\s*)?r\$\s*[\d.]+(,\d{2})?\.?$/i, out = [], seen = new Set();
  let cat = null, cur = '';
  const add = (c, nome, preco) => { const k = c + nome.toLowerCase(); if (!seen.has(k)) { seen.add(k); out.push({ cat: c, nome, preco: preco.replace(/\.$/, '').replace(/^a partir de/i, 'A partir de') }); } };
  L.forEach((raw, i) => {
    const h = raw.startsWith('§'), l = raw.replace(/^§\s*/, '');
    if (/^est[eé]tica facial$/i.test(l)) cat = 'Facial';
    else if (/^est[eé]tica corporal$/i.test(l)) cat = 'Corporal';
    else if (/pacotes de servi/i.test(l)) cat = 'Pacote';
    else if (/^transforme seu bem-estar|agende seu hor|this is a title/i.test(l)) cat = null;
    else if (cat === 'Pacote') {
      if (h) cur = l;
      else { const m = l.match(/(\d+)\s*sess[oõ]es?\s*(R\$\s*[\d.]+(?:,\d{2})?)/i); if (m && cur) add('Pacote', (/^pacote/i.test(cur) ? cur : 'Pacote ' + cur) + ' (' + parseInt(m[1], 10) + ' sessões)', m[2]); }
    } else if (cat && P.test(l) && i > 0 && !P.test(L[i - 1].replace(/^§\s*/, '')) && L[i - 1].length < 90) add(cat, L[i - 1].replace(/^§\s*/, ''), l);
  });
  return out;
}
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!process.env.APP_PASSWORD || req.headers['x-pass'] !== process.env.APP_PASSWORD) return res.status(401).json({ error: 'senha' });
  try {
    const r = await fetch(SITE, { headers: { 'User-Agent': 'Mozilla/5.0' }, redirect: 'follow' });
    const itens = parse(await r.text());
    if (!itens.length) return res.status(502).json({ error: 'Não consegui ler os serviços do site' });
    res.json({ itens });
  } catch (e) { res.status(500).json({ error: String(e) }); }
};
module.exports.parse = parse;
