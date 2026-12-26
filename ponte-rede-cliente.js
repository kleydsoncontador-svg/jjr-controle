// Cliente da ponte local da rede (26/12/2026) — ver ponte-rede.js.
// Se a ponte (http://127.0.0.1:3737) estiver rodando, o site ganha "pastas virtuais" SOMENTE LEITURA com a mesma cara das pastas do navegador
// (kind, name, entries/values/keys, getDirectoryHandle, getFileHandle, getFile, queryPermission) — o resto do código não muda.
//  • pasta da empresa (pastaEmpresa_<eid>) e raiz CLIENTES (raizClientes) vêm da ponte, sem pedir permissão a cada sessão;
//  • navegador sem showDirectoryPicker (ex.: o embutido do Claude) ganha um showDirectoryPicker que devolve a raiz CLIENTES (só leitura).
(function () {
  'use strict';
  const BASE = 'http://127.0.0.1:3737';
  const P = { ativa: false, raiz: '' };
  const juntar = (a, b) => (a ? a + '/' : '') + b;
  const erro = (nome, msg) => { const e = new Error(msg); e.name = nome; return e; };

  async function chamar(rota, caminho, opts) {
    const r = await fetch(BASE + rota + '?p=' + encodeURIComponent(caminho || ''), Object.assign({ cache: 'no-store' }, opts || {}));
    if (r.status === 404) throw erro('NotFoundError', 'não encontrado: ' + caminho);
    if (!r.ok) throw erro('NotAllowedError', 'ponte: HTTP ' + r.status);
    return r;
  }

  class Arq {
    constructor(caminho, nome) { this.kind = 'file'; this.name = nome; this._p = caminho; }
    async getFile() {
      const r = await chamar('/file', this._p);
      const blob = await r.blob();
      return new File([blob], this.name, { type: blob.type, lastModified: Number(r.headers.get('X-Mtime')) || Date.now() });
    }
    async queryPermission() { return 'granted'; }
    async requestPermission() { return 'granted'; }
    async isSameEntry(o) { return !!o && o._p === this._p; }
    async createWritable() { throw erro('NotAllowedError', 'A ponte da rede é somente leitura.'); }
  }
  class Dir {
    constructor(caminho, nome) { this.kind = 'directory'; this.name = nome; this._p = caminho; this._c = null; }
    async _lista() {
      if (!this._c) this._c = await (await chamar('/ls', this._p)).json();
      return this._c;
    }
    async *entries() { for (const x of await this._lista()) yield [x.n, x.k === 'd' ? new Dir(juntar(this._p, x.n), x.n) : new Arq(juntar(this._p, x.n), x.n)]; }
    async *values() { for await (const [, h] of this.entries()) yield h; }
    async *keys() { for (const x of await this._lista()) yield x.n; }
    [Symbol.asyncIterator]() { return this.entries(); }
    async _achar(nome, tipo) {
      const alvo = String(nome).toLowerCase();
      const x = (await this._lista()).find(y => y.k === tipo && y.n.toLowerCase() === alvo);
      if (!x) throw erro('NotFoundError', 'não encontrado: ' + nome);
      return x;
    }
    async getDirectoryHandle(nome, o) { if (o && o.create) throw erro('NotAllowedError', 'A ponte da rede é somente leitura.'); const x = await this._achar(nome, 'd'); return new Dir(juntar(this._p, x.n), x.n); }
    async getFileHandle(nome, o) { if (o && o.create) throw erro('NotAllowedError', 'A ponte da rede é somente leitura.'); const x = await this._achar(nome, 'f'); return new Arq(juntar(this._p, x.n), x.n); }
    async queryPermission() { return 'granted'; }
    async requestPermission() { return 'granted'; }
    async isSameEntry(o) { return !!o && o._p === this._p; }
  }

  // pasta da empresa dentro de CLIENTES: nome termina em "- <eid>" / "-<eid>" (com ou sem zero na frente) ou traz "(<eid>)" — mesma regra de _lancctbPastaEmpresaResolver
  async function pastaDaEmpresa(eid) {
    const raiz = new Dir('', 'CLIENTES');
    for await (const [nome, fh] of raiz.entries()) {
      if (fh.kind !== 'directory') continue;
      const n = String(nome).trim(), m = n.match(/-\s*0*(\d+)\s*$/);
      if (n.endsWith('- ' + eid) || n.endsWith('-' + eid) || n.includes('(' + eid + ')') || (m && Number(m[1]) === Number(eid))) return fh;
    }
    return null;
  }

  const pronta = (async () => {
    try {
      const ac = new AbortController(), t = setTimeout(() => ac.abort(), 2500);
      const r = await fetch(BASE + '/ping', { cache: 'no-store', signal: ac.signal }); clearTimeout(t);
      const j = await r.json();
      P.ativa = !!(j && j.ok && j.existe); P.raiz = (j && j.raiz) || '';
    } catch (e) { P.ativa = false; }
    if (P.ativa && !window.showDirectoryPicker) {
      // só leitura: quem pedir 'readwrite' (salvar TXT na rede) continua sem suporte, como antes
      window.showDirectoryPicker = async function (o) { if (o && o.mode === 'readwrite') throw erro('NotAllowedError', 'A ponte da rede é somente leitura.'); return new Dir('', 'CLIENTES'); };
      window.showDirectoryPicker._ponte = true;
    }
    return P.ativa;
  })();

  // devolve a pasta virtual para as chaves que a ponte sabe resolver (null = deixa o fluxo normal do navegador)
  async function handlePara(chave) {
    if (!(await pronta)) return null;
    if (chave === 'raizClientes') return new Dir('', 'CLIENTES');
    const m = /^pastaEmpresa_(\d+)$/.exec(String(chave));
    if (m) { try { return await pastaDaEmpresa(m[1]); } catch (e) { console.warn('ponte da rede:', e); return null; } }
    return null;
  }

  window.JJRPonte = { pronta, handlePara, get ativa() { return P.ativa; }, get raiz() { return P.raiz; }, _Dir: Dir };
})();
