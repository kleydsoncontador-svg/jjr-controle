// Automação Total — conversores sozinhos (pedido do dono 11/12/2026): a tarefa "Conversor …" da Visão geral diz qual conversor usar;
// o arquivo vem da Pasta de Clientes (o documento pedido na própria Visão geral); o site converte e gera o TXT.
// Sobrou algo para classificar: não gera TXT, a tarefa fica amarela com a anotação. Nunca chama IA nem inventa conta.
(function (root) {
  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  const mmaa = m => m.slice(5) + '/' + m.slice(0, 4);
  const cartao = (id, banco, nome, cfg, res, pend, ler, txt) => ({
    id, nome: 'fatura do cartão ' + nome, prefixo: 'conv' + id, tarefa: new RegExp('conversor.*fatura.*' + banco), doc: new RegExp('fatura.*cart.*' + banco),
    tipo: 'conv_pdf', cartao: true, cfg, res, pend, ler, txt, baixar: 'baixarConv' + id + 'Txt',
    falta: r => r.validacoes.semClassificacao ? r.validacoes.semClassificacao + ' linha(s) sem conta na fatura do cartão ' + nome : ''
  });
  const LISTA = [
    // fatura Itaú: aceita o PDF OU a planilha do portal do Itaú (22/12/2026, Adelpe #89); os outros bancos seguem só PDF
    Object.assign(cartao('Itau', 'itau', 'Itaú', a => getConvItauConfig(a), () => _convItauResultados, () => _convItauPendentes, a => processarConvItau(a), a => baixarConvItauTxt(a)), { tipo: 'conv_cartao' }),
    cartao('Sicoob', 'sicoob', 'Sicoob', a => getConvSicoobConfig(a), () => _convSicoobResultados, () => _convSicoobPendentes, a => processarConvSicoob(a), a => baixarConvSicoobTxt(a)),
    cartao('Banrisul', 'banrisul', 'Banrisul', a => getConvBanrisulConfig(a), () => _convBanrisulResultados, () => _convBanrisulPendentes, a => processarConvBanrisul(a), a => baixarConvBanrisulTxt(a)),
    cartao('Nubank', 'nubank', 'Nubank', a => getConvNubankConfig(a), () => _convNubankResultados, () => _convNubankPendentes, a => processarConvNubank(a), a => baixarConvNubankTxt(a)),
    { id: 'Shopee', nome: 'declaração Shopee', prefixo: 'convShopee', tarefa: /conversor.*shopee/, doc: /declaracao.*renda.*shopee/, tipo: 'conv_pdf', juntos: true,
      cfg: a => getConvShopeeConfig(a), res: () => _convShopeeResultados, ler: a => processarConvShopee(a), txt: a => baixarConvShopeeTxt(a), baixar: 'baixarConvShopeeTxt',
      filiais: eid => getConvShopeeFiliaisAdicionadas(eid),
      falta: r => r.naoConciliado.length ? r.naoConciliado.length + ' dia(s) da declaração Shopee sem nota correspondente' : '' },
    { id: 'Mp', nome: 'vendas do Mercado Livre', prefixo: 'convMp', tarefa: /conversor.*mercado libre/, doc: /vendas br mercado libre/, tipo: 'conv_xls',
      cfg: a => getConvMpConfig(a), res: () => _convMpResultados, ler: a => processarConvMp(a), txt: a => baixarConvMpTxt(a), baixar: 'baixarConvMpTxt',
      filiais: eid => getConvMpFiliaisAdicionadas(eid),
      falta: r => r.validacoes.semDebitoCredito ? r.validacoes.semDebitoCredito + ' linha(s) de vendas do Mercado Livre sem conta' : '' }
  ];
  const conversorDe = nome => LISTA.find(c => c.tarefa.test(norm(nome)));
  const ehFilial = nome => /filial/.test(norm(nome));

  function alvoDe(conv, eid, filial) {
    if (!filial) return eid;
    if (!conv.filiais) return '';
    const id = Object.keys(conv.filiais(eid) || {})[0], i = getFiliais(eid).findIndex(f => String(f.id) === String(id));
    return i < 0 ? '' : eid + '_f' + i;
  }
  // põe o arquivo nos mesmos campos que a tela do conversor usa (campos temporários, na frente dos da tela)
  async function comCampos(conv, alvo, mes, arquivos, fn) {
    const caixa = document.createElement('div');
    caixa.style.display = 'none';
    const campo = (tipo, nome, extra) => '<input type="' + tipo + '" id="' + conv.prefixo + nome + '_' + alvo + '"' + (extra || '') + '>';
    caixa.innerHTML = campo('file', conv.id === 'Shopee' ? 'ArquivoDecl' : 'Arquivo', ' multiple') + campo('month', 'Fechamento') + campo('month', 'De') + campo('month', 'Ate') + '<div id="' + conv.prefixo + 'Status_' + alvo + '"></div>';
    document.body.prepend(caixa);
    const aviso = window.toast, erros = [];
    try {
      const dt = new DataTransfer(); arquivos.forEach(f => dt.items.add(f));
      caixa.querySelector('input[type=file]').files = dt.files;
      caixa.querySelectorAll('input[type=month]').forEach(i => { i.value = mes; });
      window.toast = (m, t) => { if (t === 'err' || t === 'warn') erros.push(String(m)); };
      await fn();
      const st = caixa.querySelector('div').textContent.trim();
      return erros.join('; ') || st;
    } finally { window.toast = aviso; caixa.remove(); }
  }
  async function semRepetidos(arquivos) { // o mesmo arquivo salvo duas vezes na pasta não pode lançar em dobro
    const vistos = new Map();
    for (const a of arquivos) {
      const f = await a.getFile(), h = await crypto.subtle.digest('SHA-256', await f.arrayBuffer());
      const k = [...new Uint8Array(h)].join(','); if (!vistos.has(k)) vistos.set(k, f);
    }
    return [...vistos.values()];
  }
  // uma tarefa de conversor de uma empresa → { st: 'ok'|'parcial'|'falha'|'pulada', msg, tipo }
  async function umaTarefa(conv, eid, mes, nomeTarefa) {
    const filial = ehFilial(nomeTarefa), alvo = alvoDe(conv, eid, filial);
    if (!alvo || !conv.cfg(alvo)) return { st: 'falha', tipo: 'cadastro', msg: 'Faltam as contas no Conversor (' + conv.nome + (filial ? ', filial' : '') + ')' };
    const docs = (S.chk(eid).documentos || []).filter(d => conv.doc.test(norm(d.nome)) && ehFilial(d.nome) === filial && !(d.fimAPartir && mes >= d.fimAPartir));
    if (!docs.length) return { st: 'falha', tipo: 'cadastro', msg: 'Falta o documento da ' + conv.nome + ' na Visão geral' };
    const pedidos = docs.filter(d => !['na', 'sm'].includes((d.meses || {})[mes]));
    if (!pedidos.length) return { st: 'pulada', msg: 'Sem ' + conv.nome + ' no mês (N/A ou S/M)' };
    const { meus, semArquivo } = await AutoImportar._arquivos(conv.tipo, mes, eid, pedidos);
    if (!meus.length) return { st: 'falha', tipo: 'nao_achou', msg: semArquivo.join('; ') || 'Não achei o arquivo na Pasta de Clientes' };
    const arquivos = await semRepetidos(meus);
    if (!conv.juntos && arquivos.length > docs.length) return { st: 'parcial', msg: 'Há ' + arquivos.length + ' arquivos de ' + conv.nome + ' em ' + mmaa(mes) + ' (esperado ' + docs.length + '): confira a pasta' };
    const linhas = []; let ultimo = null;
    for (const grupo of conv.juntos ? [arquivos] : arquivos.map(f => [f])) {
      delete conv.res()[alvo]; if (conv.pend) delete conv.pend()[alvo];
      const recado = await comCampos(conv, alvo, mes, grupo, () => conv.ler(alvo));
      const p = conv.pend && conv.pend()[alvo];
      if (p) return { st: 'parcial', msg: 'Faltam classificar ' + p.descricoes.length + ' fornecedor(es) na ' + conv.nome + ' — classifique no Conversor e processe de novo' };
      const r = conv.res()[alvo];
      if (!r) return { st: 'falha', tipo: 'leitura', msg: conv.nome + ': ' + (recado || 'não consegui ler o arquivo') };
      const falta = conv.falta(r);
      if (falta) return { st: 'parcial', msg: falta + ' — confira no Conversor' };
      ultimo = r; if (r.linhas) linhas.push(...r.linhas);
    }
    if (conv.cartao) conv.res()[alvo] = { linhas, mesFechamento: mes, validacoes: { totalLinhas: linhas.length, semClassificacao: 0, comNF: linhas.filter(l => l.nf).length } };
    else if (!conv.juntos) conv.res()[alvo] = Object.assign({}, ultimo, { linhas });
    automatico = true;
    try { await conv.txt(alvo); await new Promise(ok => setTimeout(ok, 1500)); } finally { automatico = false; }
    return { st: 'ok', msg: 'TXT gerado (' + conv.nome + ')' };
  }
  function marcar(eid, nomeTarefa, mes) {
    const chk = S.chk(String(eid)); let mudou = false;
    (chk.tarefas || []).forEach(t => { if (t.nome !== nomeTarefa || (t.meses || {})[mes]) return; t.meses = t.meses || {}; t.meses[mes] = 'ok'; mudou = true; });
    if (mudou) S.saveChk(String(eid), chk);
  }

  // linhas = tarefas do painel; eids = empresas; parte(0..1) = andamento
  async function rodar(linhas, eids, mes, parte) {
    const fila = [];
    eids.forEach(eid => linhas.forEach(l => {
      const nomes = [...new Set((S.chk(String(eid)).tarefas || []).filter(t => !(t.fimAPartir && mes >= t.fimAPartir) && casa(t.nome, l.filtro) && conversorDe(t.nome) && !['ok', 'na', 'sm'].includes((t.meses || {})[mes])).map(t => t.nome))];
      if (nomes.length) fila.push({ eid: String(eid), l, nomes });
    }));
    let n = 0;
    for (const f of fila) {
      const res = [];
      for (const nome of f.nomes) {
        let r;
        try { r = await umaTarefa(conversorDe(nome), f.eid, mes, nome); }
        catch (e) { console.error(e); r = { st: 'falha', tipo: 'leitura', msg: String(e.message || e) }; }
        if (r.st === 'ok') marcar(f.eid, nome, mes);
        res.push(r);
      }
      const st = ['falha', 'parcial', 'ok', 'pulada'].find(s => res.some(r => r.st === s));
      const msg = res.map(r => r.msg).join('; '), tipo = (res.find(r => r.st === 'falha') || {}).tipo || '';
      await AutomacaoTotal.anotar(f.l.id, { [mes]: { [f.eid]: { st, msg, tipo } } });
      const emp = S.emps().find(e => String(e.eid) === f.eid);
      toast(f.eid + ' - ' + (emp ? emp.nome : '') + ': ' + msg, st === 'ok' || st === 'pulada' ? 'ok' : 'sub');
      if (parte) parte(++n / fila.length);
    }
    return fila.length;
  }
  // mesmo "* = qualquer texto" da Automação Total
  const casa = (nome, filtros) => (filtros || []).some(f => new RegExp('^' + norm(f).split('*').map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.*') + '$').test(norm(nome)));

  // TXT gerado à mão na tela do conversor também conta como feito
  let automatico = false;
  function mesDoResultado(conv, r) {
    if (r.mesFechamento) return r.mesFechamento;
    if (r.periodo) return r.periodo.deVal === r.periodo.ateVal ? r.periodo.deVal : '';
    const d = (r.conciliado || []).concat(r.naoConciliado || []).map(c => String(c.data || '').slice(0, 7)).filter(Boolean).sort();
    return d.length && d[0] === d[d.length - 1] ? d[0] : '';
  }
  function vigiarTxtManual() {
    LISTA.forEach(conv => {
      const original = root[conv.baixar]; if (typeof original !== 'function') return;
      root[conv.baixar] = function (alvo) {
        const r = conv.res()[alvo], ret = original.apply(this, arguments);
        try {
          const m = String(alvo).match(/^(.+)_f\d+$/), eid = m ? m[1] : String(alvo), mes = r && mesDoResultado(conv, r);
          if (!automatico && mes) (S.chk(eid).tarefas || []).filter(t => conv.tarefa.test(norm(t.nome)) && ehFilial(t.nome) === !!m).forEach(t => marcar(eid, t.nome, mes));
        } catch (e) { console.warn('TXT do conversor não marcado:', e); }
        return ret;
      };
    });
  }
  // as telas dos conversores são definidas depois deste arquivo: liga quando a página terminar de carregar
  if (document.readyState === 'complete') vigiarTxtManual(); else root.addEventListener('load', vigiarTxtManual);

  root.AutoConversores = { rodar, conversorDe, _lista: LISTA, _umaTarefa: umaTarefa, _casa: casa };
})(window);
