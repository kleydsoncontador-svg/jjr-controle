// Ponte local da rede (26/12/2026, pedido do dono): deixa o site ler as pastas dos clientes (X:\03 - CONTABIL\CLIENTES)
// de QUALQUER navegador — inclusive o embutido do Claude, que não tem showDirectoryPicker.
// SÓ LEITURA. Só escuta em 127.0.0.1. Só responde ao site JJR (Origin na lista). Só entrega o que está DENTRO da raiz.
// Uso: node ponte-rede.js   (ou duplo clique em PONTE_REDE.bat)
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORTA = Number(process.env.JJR_PONTE_PORTA || 3737);
const RAIZ = path.resolve(process.env.JJR_REDE_RAIZ || 'X:\\03 - CONTABIL\\CLIENTES');
const ORIGENS = new Set([
  'https://kleydsoncontador-svg.github.io',
  'http://localhost:3000', 'http://127.0.0.1:3000'
]);
const HOSTS = new Set(['127.0.0.1:' + PORTA, 'localhost:' + PORTA]);

// caminho relativo (com "/") → caminho real dentro da raiz; devolve null se tentar sair dela
function resolver(rel) {
  const limpo = String(rel || '').replace(/\\/g, '/').split('/').filter(Boolean);
  if (limpo.some(p => p === '..' || p === '.' || /[<>:"|?*\x00-\x1f]/.test(p))) return null;
  const real = path.resolve(RAIZ, ...limpo);
  if (real !== RAIZ && !real.startsWith(RAIZ + path.sep)) return null;
  return real;
}

const MIME = { '.pdf': 'application/pdf', '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', '.xls': 'application/vnd.ms-excel', '.csv': 'text/csv', '.txt': 'text/plain', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg' };

const srv = http.createServer((req, res) => {
  const origem = req.headers.origin || '';
  const cors = {};
  if (ORIGENS.has(origem)) {
    cors['Access-Control-Allow-Origin'] = origem;
    cors['Vary'] = 'Origin';
    cors['Access-Control-Allow-Private-Network'] = 'true';
    cors['Access-Control-Allow-Methods'] = 'GET, OPTIONS';
    cors['Access-Control-Allow-Headers'] = 'Content-Type';
    cors['Access-Control-Max-Age'] = '600';
  }
  const fim = (cod, corpo, tipo) => { res.writeHead(cod, Object.assign({ 'Content-Type': tipo || 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, cors)); res.end(typeof corpo === 'string' || Buffer.isBuffer(corpo) ? corpo : JSON.stringify(corpo)); };

  if (!HOSTS.has(String(req.headers.host || '').toLowerCase())) return fim(403, { erro: 'host não permitido' });   // proteção contra DNS rebinding
  if (req.method === 'OPTIONS') { if (!ORIGENS.has(origem)) return fim(403, { erro: 'origem não permitida' }); res.writeHead(204, cors); return res.end(); }
  if (req.method !== 'GET') return fim(405, { erro: 'só leitura' });
  if (!ORIGENS.has(origem)) return fim(403, { erro: 'origem não permitida' });

  const u = new URL(req.url, 'http://127.0.0.1');
  const rel = u.searchParams.get('p') || '';
  try {
    if (u.pathname === '/ping') return fim(200, { ok: true, raiz: RAIZ, existe: fs.existsSync(RAIZ), versao: 1 });
    const real = resolver(rel);
    if (!real) return fim(400, { erro: 'caminho inválido' });
    if (u.pathname === '/ls') {
      const lista = fs.readdirSync(real, { withFileTypes: true }).filter(d => d.isDirectory() || d.isFile()).map(d => {
        let st = null; try { st = fs.statSync(path.join(real, d.name)); } catch (e) { }
        return { n: d.name, k: d.isDirectory() ? 'd' : 'f', s: st && d.isFile() ? st.size : 0, m: st ? Math.round(st.mtimeMs) : 0 };
      });
      return fim(200, lista);
    }
    if (u.pathname === '/file') {
      const st = fs.statSync(real);
      if (!st.isFile()) return fim(400, { erro: 'não é arquivo' });
      res.writeHead(200, Object.assign({ 'Content-Type': MIME[path.extname(real).toLowerCase()] || 'application/octet-stream', 'Content-Length': st.size, 'Cache-Control': 'no-store', 'X-Mtime': String(Math.round(st.mtimeMs)) }, cors, { 'Access-Control-Expose-Headers': 'X-Mtime' }));
      return fs.createReadStream(real).pipe(res);
    }
    return fim(404, { erro: 'rota desconhecida' });
  } catch (e) {
    return fim(e.code === 'ENOENT' ? 404 : 500, { erro: e.code === 'ENOENT' ? 'não encontrado' : String(e.message || e) });
  }
});
srv.on('error', e => { console.error(e.code === 'EADDRINUSE' ? 'A ponte já está rodando (porta ' + PORTA + ').' : e); process.exit(1); });
srv.listen(PORTA, '127.0.0.1', () => console.log('Ponte da rede (somente leitura) em http://127.0.0.1:' + PORTA + '  raiz: ' + RAIZ));
