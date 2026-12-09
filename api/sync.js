// Lê os serviços e pacotes do site e devolve nome + preço
const URLS = ['https://www.vaniaalvesestetica.com/services', 'https://vaniaalvesestetica.com/services'];
const MK = { acute: '\u0301', grave: '\u0300', circ: '\u0302', tilde: '\u0303', cedil: '\u0327', uml: '\u0308' };
const ent = s => s.replace(/&([A-Za-z])(acute|grave|circ|tilde|cedil|uml);/g, (m, l, k) => (l + MK[k]).normalize('NFC'))
  .replace(/&nbsp;/g, ' ').replace(/&ndash;|&mdash;/g, '-').replace(/&rsquo;|&lsquo;|&apos;/g, "'").replace(/&ldquo;|&rdquo;|&quot;/g, '"').replace(/&ordm;/g, 'º').replace(/&ordf;/g, 'ª')
  .replace(/&#x([0-9a-f]+);/gi, (m, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (m, d) => String.fromCodePoint(+d)).replace(/&amp;/g, '&');
function lines(html, all) {
  let h = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->/gi, '').replace(/<h3\b[^>]*>/gi, '\n§');
  h = all ? h.replace(/<[^>]+>/g, '\n') : h.replace(/<\/?(br|p|div|h[1-6]|li|ul|ol|section|tr|td|article|header|footer)\b[^>]*>/gi, '\n').replace(/<[^>]+>/g, '');
  const out = []; let mark = false;
  ent(h).split('\n').forEach(x => {
    x = x.replace(/[\u200B-\u200D\uFEFF]/g, '').replace(/\s+/g, ' ').trim();
    if (!x) return; if (x === '§') { mark = true; return; }
    out.push((mark && !x.startsWith('§') ? '§' : '') + x); mark = false;
  });
  return out;
}
function scan(L) {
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
function parse(html) { let best = []; [false, true].forEach(m => { const r = scan(lines(html, m)); if (r.length > best.length) best = r; }); return best; }
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!process.env.APP_PASSWORD || req.headers['x-pass'] !== process.env.APP_PASSWORD) return res.status(401).json({ error: 'senha' });
  let diag = '';
  for (const u of URLS) {
    try {
      const r = await fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36', 'Accept-Language': 'pt-BR,pt;q=0.9', Accept: 'text/html' }, redirect: 'follow' });
      const html = await r.text(), itens = parse(html);
      if (itens.length) return res.json({ itens });
      diag += ` [${u.includes('www') ? 'www' : 'sem www'}: status ${r.status}, ${html.length} caracteres, Peeling ${/peeling/i.test(html) ? 'sim' : 'não'}, Estética ${/est[eé]tica facial/i.test(ent(html)) ? 'sim' : 'não'}]`;
    } catch (e) { diag += ` [erro ${e}]`; }
  }
  res.status(502).json({ error: 'Não consegui ler os serviços do site.' + diag });
};
module.exports.parse = parse;
