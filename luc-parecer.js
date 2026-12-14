/* Lucros / Dividendos > botão de e-mail "Evolução" no fim do menu lateral (pedido do dono 14/12/2026).
   Monta, para a empresa escolhida no topo, um parecer em linguagem simples (quem recebe é leigo) com a evolução desde janeiro até o mês do Fechamento Atual:
   resumo do ano, Lucros/Dividendos 2025, Lucros/Dividendos Fiscal, Distribuição Desproporcional, Pró-labore, Trava Mensal e Trava Anual — cada parte é opcional.
   Abre no Outlook para o responsável cadastrado na empresa. NUNCA envia sozinho. */
(function (root) {
  const r2 = v => Math.round((Number(v) || 0) * 100) / 100;
  const BRL = v => lucFmtBRL(Math.abs(v) < 0.005 ? 0 : v);
  const ICONE = '<img src="assets/outlook.png" alt="" width="16" height="16" style="vertical-align:middle;margin-right:6px">';
  const MM = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'];
  const SECOES = [
    ['anual', 'Resumo do ano (lucro, creditado, pago e saldo de cada sócio)'],
    ['l2025', 'Lucros / Dividendos 2025 (o que sobrou a pagar)'],
    ['fiscal', 'Lucros / Dividendos Fiscal (apuração por trimestre)'],
    ['desprop', 'Distribuição Desproporcional'],
    ['prolabore', 'Pró-labore'],
    ['tmensal', 'Trava Mensal (limite de R$ 50 mil por mês)'],
    ['tanual', 'Trava Anual (limite de R$ 600 mil no ano)']
  ];
  const sel = {}; SECOES.forEach(([k]) => { sel[k] = true; });
  let pedido = 0;

  function itemNav() {
    return '<div style="height:1px;background:var(--border);margin:6px 0"></div><div class="luc-nav-item" onclick="LucParecer.abrir()" title="Monta um e-mail em linguagem simples com a evolução dos lucros da empresa até o Fechamento Atual">' + ICONE + 'E-mail de evolução</div>';
  }
  function contexto() {
    const eid = typeof _empresaGlobal !== 'undefined' ? _empresaGlobal : '', ano = (typeof lucCurrentAno !== 'undefined' && lucCurrentAno) || '2026';
    const fech = String((S.fechAtual && S.fechAtual()) || ''), ate = fech.slice(0, 4) === ano ? fech.slice(5, 7) : '12';
    return { eid, ano, ate, ms: MM.filter(m => m <= ate), e: (S.emps() || []).find(x => String(x.eid) === String(eid)) };
  }
  const nomeMes = m => LUC_MESES_FULL[+m - 1].toLowerCase();
  const periodo = c => (c.ate === '01' ? 'janeiro' : 'janeiro a ' + nomeMes(c.ate)) + ' de ' + c.ano;

  // ---------- partes ----------
  function secAnual(c) {
    let lucro = 0, cred = 0, pag = 0; const L = [], socs = lucSocGet(c.eid);
    let abert = 0, ajus = 0, res = 0;
    c.ms.forEach(m => { lucro += lucTopGetMes('lpm', c.ano, c.eid, m); abert += lucTopGetMes('lpm_acum', c.ano, c.eid, m); ajus += lucTopGetMes('ajustes_cred', c.ano, c.eid, m) + lucTopGetMes('ajustes_dev', c.ano, c.eid, m); res += lucTopGetMes('reservas', c.ano, c.eid, m); });
    const por = socs.map(s => {
      let cr = 0, pg = 0; const ini = r2(lucCalcSaldoAnt(c.eid, c.ano, c.ms[0], s.id));
      c.ms.forEach(m => { cr += lucCreditoParaExcel(c.eid, c.ano, m, s.id); pg += parseFloat(lucGetMesRow(c.eid, c.ano, m, s.id).baixas) || 0; });
      cr = r2(cr); pg = r2(pg); cred += cr; pag += pg; return { s, ini, cr, pg, fim: r2(ini + cr - pg) };
    }).filter(x => x.ini || x.cr || x.pg);
    lucro = r2(lucro); cred = r2(cred); pag = r2(pag); abert = r2(abert); ajus = r2(ajus); res = r2(res);
    const disp = r2(abert + lucro + ajus + res), dif = r2(disp - cred), alerta = [];
    L.push('RESUMO DO ANO (' + periodo(c) + ')',
      lucro >= 0 ? '- A empresa teve lucro de ' + BRL(lucro) + ' no período.' : '- A empresa teve prejuízo de ' + BRL(-lucro) + ' no período.',
      ...(abert ? ['- Lucro (ou prejuízo) que vinha de anos anteriores: ' + (abert < 0 ? '- ' : '') + BRL(Math.abs(abert)) + '.'] : []),
      ...(ajus ? ['- Ajustes contábeis de exercícios anteriores: ' + (ajus < 0 ? '- ' : '') + BRL(Math.abs(ajus)) + '.'] : []),
      ...(res ? ['- Reservas: ' + (res < 0 ? '- ' : '') + BRL(Math.abs(res)) + '.'] : []),
      '- Lucro disponível para distribuir (somando tudo isso): ' + (disp < 0 ? '- ' : '') + BRL(Math.abs(disp)) + '.',
      '- Lucro que registramos como distribuído aos sócios ("creditado"): ' + BRL(cred) + '. É um valor que a empresa passa a dever ao sócio.',
      '- Valor que já saiu da conta da empresa para os sócios ("pago"): ' + BRL(pag) + '.');
    if (dif > 0.005) L.push('- Ainda existe ' + BRL(dif) + ' de lucro disponível que pode ser distribuído. Isso é positivo: há espaço para novas distribuições.');
    else if (dif < -0.005) { L.push('- Foi creditado ' + BRL(-dif) + ' a mais do que o lucro disponível. Isso merece atenção: o que passa do lucro não é, automaticamente, isento de imposto.'); alerta.push('estouro'); }
    else L.push('- Todo o lucro apurado já foi creditado aos sócios.');
    if (por.length) L.push('', 'Situação de cada sócio:');
    por.forEach(x => {
      L.push('* ' + x.s.nome + ': creditado ' + BRL(x.cr) + ', pago ' + BRL(x.pg) + (x.ini ? ' (saldo que vinha do período anterior: ' + BRL(x.ini) + ')' : '') + '.');
      if (x.fim > 0.005) L.push('   A empresa ainda deve ao sócio ' + BRL(x.fim) + '.');
      else if (x.fim < -0.005) { L.push('   Foi pago ' + BRL(-x.fim) + ' a mais do que o creditado. Precisamos conferir a natureza desse valor.'); alerta.push('pagomaior'); }
      else L.push('   Está tudo em dia: o que foi creditado já foi pago.');
    });
    return { L, alerta };
  }
  function sec2025(c) {
    if (getLuc2025Empresas().map(String).indexOf(String(c.eid)) < 0) return null;
    const d = getLuc2025Dados(c.eid), L = ['LUCROS DE 2025 QUE AINDA ESTAVAM A PAGAR'];
    let alguem = false;
    lucSocGet(c.eid).forEach(s => {
      const x = d[s.id] || { saldoInicial: 0, meses: {} }, ini = parseFloat(x.saldoInicial) || 0, pg = r2(MM.filter(m => m <= c.ate).reduce((a, m) => a + (parseFloat(x.meses && x.meses[m]) || 0), 0));
      if (!ini && !pg) return; alguem = true;
      L.push('* ' + s.nome + ': ' + BRL(ini) + ' a receber de lucros de 2025; já foi pago ' + BRL(pg) + ' em ' + c.ano + '; ' + (r2(ini - pg) > 0.005 ? 'ainda resta ' + BRL(ini - pg) + '.' : 'não resta saldo.'));
    });
    if (!alguem) return null;
    L.push('Esses lucros foram apurados até 2025 e, em regra, seguem isentos de imposto, desde que a distribuição tenha sido aprovada até 31/12/2025.');
    return { L, alerta: [] };
  }
  function secFiscal(c) {
    if (getLucFiscalEmpresas().map(String).indexOf(String(c.eid)) < 0) return null;
    const L = ['LUCRO CALCULADO POR TRIMESTRE (REGRAS DO LUCRO PRESUMIDO)']; let alguem = false;
    for (let t = 1; t <= Math.ceil(+c.ate / 3); t++) {
      const d = getLucFiscalDados(c.eid, c.ano, t), base = _lucFiscalLucroPresumido(d), res = _lucFiscalResultado(d);
      if (!base && !res) continue; alguem = true;
      const imp = r2(res === 0 && !base ? 0 : base - res);
      L.push(t + 'º trimestre: lucro presumido de ' + BRL(base) + ', impostos de ' + BRL(imp) + ', sobrando ' + BRL(res) + ' que pode ser distribuído aos sócios.');
      lucSocGet(c.eid).forEach(s => { const v = r2(_lucFiscalDistribSocio(c.eid, c.ano, t, s)); if (v) L.push('   - ' + s.nome + ': ' + BRL(v)); });
    }
    if (!alguem) return null;
    L.push('É o lucro que a empresa pode distribuir sem precisar de escrituração completa: uma parte da receita (a base presumida) menos os impostos do trimestre.');
    return { L, alerta: [] };
  }
  function secDesprop(c) {
    const socs = lucSocGet(c.eid), por = {}, alerta = [];
    c.ms.forEach(m => {
      const disp = r2(lucCalcSaldo(c.ano, c.eid, m)), pags = socs.map(s => r2(parseFloat(lucGetMesRow(c.eid, c.ano, m, s.id).baixas) || 0));
      if (!pags.some(p => p > 0)) return;
      socs.forEach((s, i) => {
        const pk = c.ano + '-' + m, pct = s.pct && s.pct[pk] !== undefined ? parseFloat(s.pct[pk]) : (parseFloat(s.pct_ant) || 0), parte = r2(Math.max(disp, 0) * pct / 100), exc = r2(pags[i] - parte);
        if (exc <= 0.01) return; (por[s.nome] = por[s.nome] || []).push({ m, exc });
      });
    });
    const nomes = Object.keys(por);
    if (!nomes.length) return { L: ['DISTRIBUIÇÃO DESPROPORCIONAL', 'Nenhum sócio recebeu mais do que a sua parte no lucro de cada mês. Está tudo proporcional à participação de cada um.'], alerta: [] };
    const L = ['DISTRIBUIÇÃO DESPROPORCIONAL (SÓCIO QUE RECEBEU MAIS QUE A SUA PARTE)']; alerta.push('desprop');
    nomes.forEach(n => { const l = por[n], tot = r2(l.reduce((a, x) => a + x.exc, 0)); L.push('* ' + n + ': recebeu mais do que a sua parte do lucro disponível em ' + l.length + (l.length === 1 ? ' mês' : ' meses') + ' (' + l.map(x => nomeMes(x.m)).join(', ') + '), somando ' + BRL(tot) + ' a mais.'); });
    L.push('Quando um sócio recebe mais que a sua participação, isso só é regular se o contrato social previr essa distribuição desproporcional. Vamos conferir o contrato e, se necessário, ajustar.');
    return { L, alerta };
  }
  async function secProlabore(c) {
    try { await LucProlabore.carregar(c.ano); } catch (e) { /* usa o que está gravado */ }
    const L = ['PRÓ-LABORE']; let alguem = false;
    lucSocGet(c.eid).forEach(s => {
      let b = 0, i = 0, r = 0; c.ms.forEach(m => { b += LucProlabore.valor(c.ano, c.eid, s.id, m) || 0; i += LucProlabore.inss(c.ano, c.eid, s.id, m) || 0; r += LucProlabore.irrf(c.ano, c.eid, s.id, m) || 0; });
      b = r2(b); i = r2(i); r = r2(r); if (!b && !i && !r) return; alguem = true;
      L.push('* ' + s.nome + ': pró-labore de ' + BRL(b) + (i || r ? ', com desconto de INSS de ' + BRL(i) + (r ? ' e de imposto de renda de ' + BRL(r) : '') + ', ficando ' + BRL(b - i - r) + ' líquidos.' : '.'));
    });
    if (!alguem) return null;
    L.push('O pró-labore é a remuneração do sócio pelo trabalho na empresa. Ele não é lucro: tem INSS e pode ter imposto de renda, e entra na soma do limite anual de R$ 600 mil.');
    return { L, alerta: [] };
  }
  function secTMensal(c) {
    const d = TravaMensal.dados(c.eid, c.ano, c.ate), L = ['TRAVA MENSAL (RETENÇÃO DE 10% QUANDO O LUCRO PASSA DE R$ 50 MIL NO MÊS)'], alerta = [];
    if (!d.length) { L.push('Nenhum sócio recebeu mais de R$ 50 mil de lucros em um mesmo mês. Por isso, não há imposto retido na fonte sobre lucros neste período.'); return { L, alerta }; }
    d.forEach(x => L.push('* ' + nomeMes(x.mes) + ', ' + x.socio + ': lucro de ' + BRL(x.luc) + (x.liquido ? ' (valor líquido, o que corresponde a ' + BRL(x.bruto) + ' brutos)' : '') + '. Imposto de renda a recolher: ' + BRL(x.ir) + '.'));
    const tot = r2(d.reduce((a, x) => a + x.ir, 0)); L.push('Total de imposto de renda sobre lucros a recolher no período: ' + BRL(tot) + '.',
      'Desde 2026, quando a empresa credita a um mesmo sócio mais de R$ 50 mil de lucros no mês, retém-se 10% sobre o valor total do mês (Lei 15.270/2025). Até R$ 50 mil por mês não há retenção. Para evitar esse imposto, a distribuição pode ser dividida em meses diferentes, respeitando sempre o lucro disponível.');
    alerta.push('tmensal'); return { L, alerta };
  }
  async function secTAnual(c) {
    const d = await LucProlabore.travaDados(c.eid, c.ano, c.ate), L = ['TRAVA ANUAL (LIMITE DE R$ 600 MIL NO ANO)'], alerta = [];
    d.forEach(s => {
      const u = s.meses[s.meses.length - 1]; if (!u || (!u.ac)) return;
      const pass = s.meses.find(x => x.passou);
      if (pass) { L.push('* ' + s.nome + ': soma de pró-labore e lucros no ano de ' + BRL(u.ac) + '. O limite de R$ 600 mil foi ultrapassado em ' + nomeMes(pass.mes) + '. Estimativa do imposto mínimo anual: ' + BRL(u.ir) + '.'); alerta.push('tanual'); }
      else L.push('* ' + s.nome + ': soma de pró-labore e lucros no ano de ' + BRL(u.ac) + ' (' + Math.round(u.ac / 6000) + '% do limite de R$ 600 mil)' + (u.ac > 480000 ? '. Já está perto do limite; vale planejar as próximas retiradas.' : '.'));
      if (!pass && u.ac > 480000) alerta.push('perto');
    });
    if (L.length === 1) return null;
    L.push('A partir da declaração de 2027 (rendimentos de 2026), quem recebe mais de R$ 600 mil no ano, somando pró-labore, lucros e outras rendas, pode ter um imposto mínimo na declaração de imposto de renda. Esta é uma estimativa feita com os dados que temos na empresa; outras rendas do sócio também entram na conta dele.');
    return { L, alerta };
  }

  async function montar() {
    const c = contexto(); if (!c.e) return null;
    const dest = _destinatariosEmpresa(c.e), partes = [], alertas = new Set();
    const add = r => { if (r) { partes.push(r.L.join('\r\n')); r.alerta.forEach(a => alertas.add(a)); } };
    if (sel.anual) add(secAnual(c)); if (sel.l2025) add(sec2025(c)); if (sel.fiscal) add(secFiscal(c)); if (sel.desprop) add(secDesprop(c));
    if (sel.prolabore) add(await secProlabore(c)); if (sel.tmensal) add(secTMensal(c)); if (sel.tanual) add(await secTAnual(c));
    const P = [];
    if (alertas.has('estouro') || alertas.has('pagomaior')) P.push('- Conferir com a gente os valores creditados ou pagos acima do lucro, antes de novas retiradas.');
    if (alertas.has('desprop')) P.push('- Verificar se o contrato social permite que os sócios recebam em proporções diferentes das suas participações.');
    if (alertas.has('tmensal')) P.push('- Combinar conosco o recolhimento do imposto retido sobre lucros acima de R$ 50 mil no mês, e avaliar dividir as distribuições entre os meses.');
    if (alertas.has('tanual') || alertas.has('perto')) P.push('- Planejar as próximas retiradas dos sócios que estão perto ou acima do limite anual de R$ 600 mil.');
    const corpo = [dest.saudacao, '', dest.bemEstar, '', 'Segue um resumo, em linguagem simples, de como estão os lucros e as retiradas dos sócios da empresa ' + c.e.nome + ', de ' + periodo(c) + ', conforme a nossa contabilidade.', '',
      partes.join('\r\n\r\n'), '', P.length ? 'O QUE PRECISAMOS COMBINAR\r\n' + P.join('\r\n') + '\r\n' : 'Neste período, não há nenhum ponto de atenção a combinar.\r\n',
      'Se algum pagamento não foi lucro (por exemplo, um reembolso ou um empréstimo) ou se faltar alguma saída, nos avise para ajustarmos.', '', 'Ficamos à disposição para qualquer dúvida.'].join('\r\n');
    return { assunto: 'JJR - Evolução dos lucros e dividendos - ' + c.e.nome + ' - até ' + c.ate + '/' + c.ano, corpo, dest };
  }

  // ---------- e-mail formatado (.eml): títulos em negrito e sublinhado ----------
  const H = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const b64 = s => btoa(unescape(encodeURIComponent(s)));
  const TITULO = /^[A-ZÀ-Ú][A-ZÀ-Ú\s\/]{4,}/; // linha que começa em MAIÚSCULAS = título de uma parte
  function htmlCorpo(texto) {
    const L = String(texto).split(/\r?\n/).map(l => {
      if (!l.trim()) return '';
      if (TITULO.test(l)) return '<b><u>' + H(l) + '</u></b>';
      const m = l.match(/^(\s*)[-*]\s+(.*)$/); // "- " troca a fonte no Outlook: usa o marcador »
      if (m) return (m[1] ? '&nbsp;&nbsp;&nbsp;' : '') + '» ' + H(m[2]);
      return H(l).replace(/^(\s+)/, x => '&nbsp;'.repeat(x.length));
    });
    return '<html><head><meta charset="utf-8"></head><body><div style="font-family:Calibri,Arial,sans-serif;font-size:11pt;color:#000">' + L.join('<br>') + '</div></body></html>';
  }
  const hdr = s => /^[\x20-\x7e]*$/.test(s) ? s : '=?UTF-8?B?' + b64(s) + '?=';
  function baixarEml(para, cc, assunto, texto) {
    const eml = ['X-Unsent: 1', 'To: ' + para.join(', '), cc.length ? 'Cc: ' + cc.join(', ') : '', 'Subject: ' + hdr(assunto), 'MIME-Version: 1.0', 'Content-Type: text/html; charset="utf-8"', 'Content-Transfer-Encoding: base64', '', b64(htmlCorpo(texto)).replace(/(.{76})/g, '$1\r\n')].filter((x, i) => x !== '' || i === 7 || i > 5).join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([eml], { type: 'message/rfc822' })); a.download = ('E-mail - ' + assunto).replace(/[\\/:*?"<>|]/g, '').slice(0, 120) + '.eml';
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }

  // ---------- tela ----------
  async function abrir() {
    const c = contexto();
    if (!c.e) { toast('Escolha a empresa no topo da tela para montar o e-mail de evolução.', 'err'); return; }
    if (!lucSocGet(c.eid).length) { toast('Nenhum sócio cadastrado no Percentual de Participação.', 'err'); return; }
    let el = document.getElementById('mLucParecer');
    if (!el) { el = document.createElement('div'); el.className = 'mb'; el.id = 'mLucParecer'; el.innerHTML = '<div class="modal" style="max-width:820px;width:96%"></div>'; document.body.appendChild(el); }
    el.firstChild.innerHTML = '<div class="mt">' + ICONE + 'E-mail de evolução — ' + esc(c.e.nome) + '</div>'
      + '<div style="font-size:12px;color:var(--slate);margin-bottom:8px">Período: ' + periodo(c) + ' (até o Fechamento Atual). Marque o que deve entrar; o texto abaixo pode ser editado antes de abrir o Outlook (se você marcar ou desmarcar uma opção, ele é refeito).</div>'
      + '<div id="lpSecs" style="display:grid;grid-template-columns:1fr 1fr;gap:4px 14px;margin-bottom:8px">' + SECOES.map(([k, t]) => '<label style="font-size:12.5px"><input type="checkbox" data-k="' + k + '"' + (sel[k] ? ' checked' : '') + '> ' + esc(t) + '</label>').join('') + '</div>'
      + '<div id="lpDest" style="font-size:12px;margin-bottom:6px"></div>'
      + '<textarea id="lpTexto" rows="18" style="width:100%;font-size:12px;padding:6px;box-sizing:border-box" placeholder="Montando o texto…"></textarea>'
      + '<div class="ma"><button class="btn bo" onclick="closeModal(\'mLucParecer\')">Fechar</button><button class="btn bo" id="lpCopiar">Copiar texto</button><button class="btn bo" id="lpSimples" title="Abre o Outlook direto, mas sem negrito nem sublinhado">Texto simples</button><button class="btn bp" id="lpOutlook" title="Gera o e-mail com títulos em negrito e sublinhado; abra o arquivo baixado no Outlook">' + ICONE + 'E-mail formatado (Outlook)</button></div>';
    openModal('mLucParecer');
    const q = id => el.querySelector('#' + id); let atual = null;
    const refaz = async () => {
      const n = ++pedido; q('lpTexto').value = 'Montando o texto…'; const m = await montar(); if (n !== pedido || !m) return; atual = m;
      q('lpTexto').value = m.corpo.split('\r\n').join('\n');
      q('lpDest').innerHTML = m.dest.para.length ? 'Para: <b>' + esc(m.dest.para.join('; ')) + '</b>' + (m.dest.cc.length ? ' &nbsp; Cópia: ' + esc(m.dest.cc.join('; ')) : '') : '<span style="color:var(--red)">Nenhum e-mail liberado no cadastro desta empresa: dá para copiar o texto e colar onde quiser.</span>';
    };
    el.querySelectorAll('#lpSecs input').forEach(i => { i.onchange = () => { sel[i.dataset.k] = i.checked; refaz(); }; });
    q('lpCopiar').onclick = async () => { try { await navigator.clipboard.writeText(q('lpTexto').value); toast('Texto copiado.', 'ok'); } catch (e) { q('lpTexto').select(); document.execCommand('copy'); toast('Texto copiado.', 'ok'); } };
    const dest = () => { if (!atual) return null; if (!atual.dest.para.length) { toast('Nenhum e-mail liberado no cadastro desta empresa.', 'err'); return null; } return [atual.dest.para, [...atual.dest.cc, 'atendimento@jjrcontabil.com.br']]; };
    q('lpSimples').onclick = () => { const d = dest(); if (d) JjrEmail.abrir(d[0], d[1], atual.assunto, q('lpTexto').value.split('\n').join('\r\n')); };
    q('lpOutlook').onclick = () => { const d = dest(); if (!d) return; baixarEml(d[0], d[1], atual.assunto, q('lpTexto').value); toast('E-mail gerado. Abra o arquivo .eml que foi baixado: o Outlook mostra a mensagem pronta para revisar e enviar.', 'ok'); };
    refaz();
  }
  root.LucParecer = { abrir, itemNav, montar };
})(window);
