// Fatura do cartão ITAÚ EMPRESAS em EXCEL (planilha exportada do portal do Itaú) — pedido do usuário 22/12/2026
// (Adelpe #89, fatura de 11/2026 "pendente": "aprenda a ler esse modelo de cartão").
//
// Módulo puro (sem tela, sem IA, sem biblioteca de planilha): recebe a planilha já em linhas (array de arrays, como
// XLSX.utils.sheet_to_json(ws,{header:1,raw:true,defval:''})) e devolve as MESMAS transações que o leitor de PDF do conversor
// monta: { dataStr:'DD/MM', descricao, parcelaAtual, parcelaTotal, valor } (+ campos extras que o conversor ignora).
// Assim o resto do conversor (1ª parcela, NF, regras por fornecedor, TXT) funciona igual para PDF e Excel.
//
// Modelo da planilha (mesmo desenho do PDF da fatura): cabeçalho solto (empresa, CNPJ, "ITAU EMPRESAS MASTERCARD - 5526…", vencimento),
// "Resumo da fatura" (totais), depois, POR PORTADOR ("NOME - FINAL 1234"): "Lançamentos nacionais" (data | descrição | valor),
// "Lançamentos internacionais" (data | descrição | moeda local | moeda global | cotação | valor), "Repasse de IOF",
// "Produtos, serviços e encargos" (anuidade etc.); cada bloco termina em "Total de …". Valor na coluna K, descrição na C, data na A
// (as colunas são lidas pelo cabeçalho de cada bloco; as posições acima são só o padrão).
//
// CONFERÊNCIA DE INTEGRIDADE (nunca ajusta valor): a soma das linhas lidas de cada bloco tem que bater, centavo a centavo, com o
// "Total de …" impresso no próprio bloco e com o resumo da fatura. Se não bater, devolve ok:false e nada é lançado.
(function (root) {
  'use strict';
  const VERSAO = 'cartao-itau-xlsx 1.0';

  const sa = s => String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  const cents = v => Math.round(v * 100);
  const brl = v => (v < 0 ? '-' : '') + 'R$ ' + (Math.abs(Math.round(v * 100)) / 100).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const pad = n => String(n).padStart(2, '0');
  const vazio = v => v === '' || v == null || (typeof v === 'string' && !v.trim());

  // número da célula: número de verdade, ou texto numérico ("1.234,56", "R$ 5,42", "-282.54"); texto com letras/% ("1.00% a.m.") NÃO é número
  function numero(v) {
    if (typeof v === 'number') return isFinite(v) ? v : null;
    if (typeof v !== 'string') return null;
    let t = v.replace(/R\$/i, '').replace(/\s+/g, '');
    if (!t || !/^[-+]?[\d.,]+-?$/.test(t)) return null;
    let neg = false;
    if (/^-/.test(t) || /-$/.test(t)) { neg = true; t = t.replace(/^-|-$/g, ''); }
    t = t.replace(/^\+/, '');
    if (/,\d{1,2}$/.test(t)) t = t.replace(/\./g, '').replace(',', '.');   // BR
    else t = t.replace(/,/g, '');                                          // US
    const x = parseFloat(t);
    return isNaN(x) ? null : (neg ? -x : x);
  }

  // data da célula → { d, m, y|null } (Date, serial do Excel, "24/02/2026", "2026-02-24" ou "24/02")
  function data(v) {
    if (v instanceof Date && !isNaN(v)) return { d: v.getDate(), m: v.getMonth() + 1, y: v.getFullYear() };
    if (typeof v === 'number') {
      if (!(v > 20000 && v < 80000)) return null;                 // serial de data do Excel (≈ 1954 a 2118)
      const t = new Date(Math.round((v - 25569) * 86400000));
      return { d: t.getUTCDate(), m: t.getUTCMonth() + 1, y: t.getUTCFullYear() };
    }
    if (typeof v !== 'string') return null;
    const s = v.trim();
    let m = s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})(?!\d)/);
    if (m) return valida({ d: +m[1], m: +m[2], y: +m[3] });
    m = s.match(/^(\d{4})-(\d{2})-(\d{2})(?!\d)/);
    if (m) return valida({ d: +m[3], m: +m[2], y: +m[1] });
    m = s.match(/^(\d{1,2})\/(\d{1,2})$/);
    if (m) return valida({ d: +m[1], m: +m[2], y: null });
    return null;
  }
  function valida(o) { return (o.m >= 1 && o.m <= 12 && o.d >= 1 && o.d <= 31) ? o : null; }
  const dataStr = o => pad(o.d) + '/' + pad(o.m);
  const dataIso = o => (o.y ? o.y + '-' : '') + pad(o.m) + '-' + pad(o.d);

  // texto em formato brasileiro de valor da moeda estrangeira: 50 → "50,00"
  const fmt2 = v => (Math.round(Number(v) * 100) / 100).toFixed(2).replace('.', ',');

  function parse(aoa) {
    const res = { ok: false, reconhecida: false, erro: '', avisos: [], transacoes: [], cnpj: '', empresa: '', cartao: '', vencimento: null, resumo: {}, finais: {}, blocos: [], portadores: [], versao: VERSAO };
    if (!Array.isArray(aoa) || !aoa.length) { res.erro = 'A planilha está vazia.'; return res; }

    // ── cabeçalho (primeiras linhas) ──
    let ehItau = false;
    for (let i = 0; i < Math.min(aoa.length, 14); i++) {
      const r = aoa[i] || [];
      r.forEach((v, j) => {
        if (typeof v !== 'string') return;
        const t = v.trim(), n = sa(t);
        if (/ita[u]/.test(n)) ehItau = true;
        if (!res.cnpj) { const m = t.match(/\b\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}\b/); if (m) res.cnpj = m[0]; }
        if (!res.cartao && /mastercard|visa|elo\b|amex|cartao/.test(n) && /\d{4}/.test(n) && i < 8) res.cartao = t;
        if (!res.empresa && i >= 1 && i <= 3 && j === 0 && !/\d{2}\.\d{3}/.test(t) && !/logotipo|ita[u]/.test(n) && n.length > 3) res.empresa = t;
        if (!res.vencimento && /^vencimento:?$/.test(n)) {
          const abaixo = (aoa[i + 1] || [])[j], lado = r[j + 1];
          const d = data(abaixo) || data(lado);
          if (d) res.vencimento = d;
        }
      });
    }

    // ── varredura linha a linha ──
    let fase = 'resumo';              // 'resumo' até a linha "Lançamentos"; depois 'detalhe'
    let secao = null;                 // 'nac' | 'int' | 'prod'
    let cols = null, bloco = null, portador = '';
    let achouSecao = false;

    const fecharBloco = (impresso, linha) => {
      if (!bloco) return;
      const b = bloco; bloco = null; secao = null; cols = null;
      let conferido = null;
      if (impresso != null) {
        const soma = cents(b.soma), imp = cents(impresso), rep = cents(b.repasse || 0);
        if (soma === imp) { conferido = true; }
        else if (b.tipo === 'int' && rep && soma + rep === imp) { conferido = true; b.repasseNoTotal = true; }
        else conferido = false;
        b.impresso = impresso;
      } else res.avisos.push('O bloco "' + b.titulo + '"' + (b.portador ? ' (' + b.portador + ')' : '') + ' não tem a linha de total para conferir.');
      b.conferido = conferido;
      b.linhaFim = linha;
      res.blocos.push(b);
    };

    for (let i = 0; i < aoa.length; i++) {
      const r = aoa[i] || [];
      const cel = []; r.forEach((v, j) => { if (!vazio(v)) cel.push({ v, j }); });
      if (!cel.length) continue;
      const prim = cel[0];
      const rotulo = typeof prim.v === 'string' ? sa(prim.v).replace(/:$/, '') : '';
      // valor da linha (totais/resumo): última célula numérica depois do rótulo
      let valorLinha = null;
      for (let k = cel.length - 1; k >= 1 && valorLinha == null; k--) {
        const cv = cel[k].v;
        if (typeof cv === 'number') valorLinha = cv;
        else if (typeof cv === 'string' && !/[a-z%]/i.test(cv.replace(/R\$/i, ''))) valorLinha = numero(cv);   // "1.00% a.m." não é valor
      }

      // ── fase do resumo (antes dos lançamentos) ──
      if (fase === 'resumo') {
        if (rotulo === 'lancamentos' && valorLinha == null) { fase = 'detalhe'; continue; }
        if (valorLinha != null) {
          if (rotulo === 'lancamentos nacionais') res.resumo.nacionais = valorLinha;
          else if (rotulo === 'lancamentos internacionais') res.resumo.internacionais = valorLinha;
          else if (rotulo === 'total de produtos, servicos e encargos') res.resumo.produtos = valorLinha;
          else if (rotulo === 'total da fatura') res.resumo.totalFatura = valorLinha;
          else if (rotulo === 'total da fatura anterior') res.resumo.totalAnterior = valorLinha;
          else if (rotulo === 'saldo da fatura anterior' && res.resumo.saldoAnterior == null) res.resumo.saldoAnterior = valorLinha;
          else if (/^pagamento/.test(rotulo)) (res.resumo.pagamentos = res.resumo.pagamentos || []).push({ descricao: String(prim.v).trim(), valor: valorLinha });
        }
        // fatura sem a linha "Lançamentos": o primeiro título de bloco já inicia o detalhe
        if (!(valorLinha == null && /^(lancamentos nacionais|lancamentos internacionais|produtos, servicos e encargos)$/.test(rotulo))) continue;
        fase = 'detalhe';
      }

      // ── título de bloco ──
      if (valorLinha == null && /^(lancamentos nacionais|lancamentos internacionais|produtos, servicos e encargos)$/.test(rotulo)) {
        if (bloco) { res.avisos.push('Um bloco "' + bloco.titulo + '" terminou sem linha de total.'); fecharBloco(null, i + 1); }
        achouSecao = true;
        secao = rotulo === 'lancamentos nacionais' ? 'nac' : rotulo === 'lancamentos internacionais' ? 'int' : 'prod';
        cols = null;
        bloco = { tipo: secao, titulo: String(prim.v).trim(), portador, soma: 0, n: 0, repasse: 0, linhaIni: i + 1 };
        continue;
      }

      // ── portador do cartão ("NOME - FINAL 1234") ──
      if (typeof prim.v === 'string' && / - final\s*\S+/i.test(prim.v) && valorLinha == null && !secao) {
        portador = prim.v.trim(); if (!res.portadores.includes(portador)) res.portadores.push(portador);
        continue;
      }

      // ── totais que fecham bloco ──
      if (bloco) {
        if (/^total de lancamentos nacionais/.test(rotulo) && bloco.tipo === 'nac') { fecharBloco(valorLinha, i + 1); continue; }
        if (/^total de lancamentos internacionais/.test(rotulo) && bloco.tipo === 'int') { fecharBloco(valorLinha, i + 1); continue; }
        if (/^total de produtos, servicos e encargos/.test(rotulo) && bloco.tipo === 'prod') { fecharBloco(valorLinha, i + 1); continue; }
        if (rotulo === 'repasse de iof' && bloco.tipo === 'int') { bloco.repasse = valorLinha || 0; continue; }
        // cabeçalho da tabela: posições das colunas
        const nomes = cel.map(x => ({ n: typeof x.v === 'string' ? sa(x.v) : '', j: x.j }));
        if (nomes.some(x => x.n === 'data') && nomes.some(x => x.n === 'descricao')) {
          cols = {};
          nomes.forEach(x => {
            if (x.n === 'data') cols.data = x.j; else if (x.n === 'descricao') cols.desc = x.j; else if (x.n === 'valor') cols.valor = x.j;
            else if (x.n === 'moeda local') cols.local = x.j; else if (x.n === 'moeda global') cols.global = x.j; else if (x.n === 'cotacao') cols.cot = x.j;
          });
          continue;
        }
        // lançamento
        const c = cols || {};
        const cData = c.data != null ? c.data : 0, cDesc = c.desc != null ? c.desc : 2, cValor = c.valor != null ? c.valor : 10;
        const dt = data(r[cData]);
        const descBruta = typeof r[cDesc] === 'string' ? r[cDesc].replace(/\s+/g, ' ').trim() : '';
        const val = numero(r[cValor]);
        if (dt && descBruta && val != null) {
          let descricao = descBruta, parcelaAtual = null, parcelaTotal = null;
          const mp = descBruta.match(/(\d{2})\/(\d{2})\s*$/);          // "DUTRA MAQUINAS 06/10", "MEGAWATTS SOLUCOES05/05"
          if (mp) { parcelaAtual = parseInt(mp[1], 10); parcelaTotal = parseInt(mp[2], 10); descricao = descBruta.slice(0, mp.index).trim(); }
          if (!descricao) { res.avisos.push('Linha ' + (i + 1) + ' sem descrição: "' + descBruta + '" — ignorada.'); continue; }
          const t = { dataStr: dataStr(dt), dataIso: dataIso(dt), descricao, parcelaAtual, parcelaTotal, valor: val, secao: bloco.tipo, portador: bloco.portador || portador, linha: i + 1 };
          if (bloco.tipo === 'int') {
            const loc = c.local != null ? numero(r[c.local]) : null, glo = c.global != null ? numero(r[c.global]) : null, cot = c.cot != null ? numero(r[c.cot]) : null;
            // mesmo texto que o PDF traz na descrição ("TRELLO.COM* ATLASSIAN USD37,50 US$37,50 R$5,28"): vai só no histórico, a chave da regra fica limpa
            if (loc != null && glo != null && cot != null) t.infoMoeda = (loc === glo ? 'USD' + fmt2(loc) : fmt2(loc)) + ' US$' + fmt2(glo) + ' R$' + fmt2(cot);
            t.moedaLocal = loc; t.moedaGlobal = glo; t.cotacao = cot;
          }
          res.transacoes.push(t);
          bloco.soma += val; bloco.n++;
        } else if (dt && descBruta && val == null) {
          res.avisos.push('Linha ' + (i + 1) + ' ("' + descBruta + '") tem descrição mas não tem valor legível — não entrou.');
        }
        continue;
      }

      // ── fora de bloco (rodapé): totais finais da fatura ──
      if (valorLinha != null) {
        if (rotulo === 'total de lancamentos') res.finais.lancamentos = valorLinha;
        else if (rotulo === 'total de produtos, servicos e encargos') res.finais.produtos = valorLinha;
        else if (rotulo === 'total da fatura') res.finais.totalFatura = valorLinha;
      }
    }
    if (bloco) { res.avisos.push('O bloco "' + bloco.titulo + '" não tem linha de total.'); fecharBloco(null, aoa.length); }

    if (!ehItau || !achouSecao) {
      res.erro = 'Não reconheci esta planilha como fatura do cartão Itaú Empresas (não achei os blocos "Lançamentos nacionais/internacionais").';
      return res;
    }
    res.reconhecida = true;
    if (!res.transacoes.length) { res.erro = 'Nenhum lançamento encontrado na planilha.'; return res; }

    // ── conferência de integridade ──
    const erros = [];
    res.blocos.forEach(b => {
      if (b.conferido === false) erros.push('Bloco "' + b.titulo + '"' + (b.portador ? ' de ' + b.portador : '') + ': li ' + brl(b.soma) + (b.repasse ? ' (+ repasse de IOF ' + brl(b.repasse) + ')' : '') + ', a fatura diz ' + brl(b.impresso) + '.');
    });
    // repasse de IOF: só vira lançamento se estiver dentro do total internacional (senão é só informativo)
    let repasseLancar = 0;
    res.blocos.forEach(b => { if (b.tipo === 'int' && b.repasse && b.repasseNoTotal) repasseLancar += b.repasse; });
    if (repasseLancar > 0.004) {
      if (!res.vencimento) erros.push('Há repasse de IOF de ' + brl(repasseLancar) + ' mas não achei a data de vencimento da fatura para lançá-lo.');
      else res.transacoes.push({ dataStr: dataStr(res.vencimento), dataIso: dataIso(res.vencimento), descricao: 'IOF COMPRAS INTERNACIONAIS', parcelaAtual: null, parcelaTotal: null, valor: repasseLancar, secao: 'int', portador: '', linha: 0, repasse: true });
    }
    const soma = k => res.transacoes.filter(t => t.secao === k && !t.repasse).reduce((s, t) => s + t.valor, 0);
    const confere = (nome, lido, esperado) => { if (esperado != null && cents(lido) !== cents(esperado)) erros.push(nome + ': li ' + brl(lido) + ', o resumo da fatura diz ' + brl(esperado) + '.'); };
    confere('Lançamentos nacionais', soma('nac'), res.resumo.nacionais);
    confere('Lançamentos internacionais', soma('int') + repasseLancar, res.resumo.internacionais);
    confere('Produtos, serviços e encargos', soma('prod'), res.resumo.produtos);
    const totLanc = soma('nac') + soma('int') + repasseLancar;
    if (res.finais.lancamentos != null && cents(totLanc) !== cents(res.finais.lancamentos)) erros.push('Total de lançamentos: li ' + brl(totLanc) + ', a fatura diz ' + brl(res.finais.lancamentos) + '.');
    if (res.resumo.totalFatura != null && res.resumo.saldoAnterior != null && res.resumo.produtos != null) {
      const esperado = totLanc + soma('prod') + res.resumo.saldoAnterior;
      if (cents(esperado) !== cents(res.resumo.totalFatura)) res.avisos.push('A soma (' + brl(esperado) + ') não fecha com o "Total da fatura" (' + brl(res.resumo.totalFatura) + '); pode haver encargos da fatura anterior — confira.');
    }
    res.somaLida = Math.round((totLanc + soma('prod')) * 100) / 100;
    if (erros.length) { res.erro = 'A soma dos lançamentos lidos não bate com a fatura — nada foi gerado. ' + erros.join(' '); return res; }
    res.ok = true;
    return res;
  }

  root.CartaoItauXlsx = { parse, VERSAO, _numero: numero, _data: data };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.CartaoItauXlsx;
})(typeof window !== 'undefined' ? window : globalThis);
