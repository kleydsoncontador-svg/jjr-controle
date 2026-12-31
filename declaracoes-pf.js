/* Módulo "Declarações Pessoa Física" (pedido do dono 14/12/2026) — saiu da tela de Lucros / Dividendos.
   Escolhe-se a pessoa (sócio), o período (de/até, no mesmo ano) e as empresas em que ela recebeu. Para cada empresa o site puxa o pró-labore (bruto, INSS, IRRF) e os lucros creditados.
   • Informe de Rendimentos (modelo da Receita, IN RFB 2.060/2021): UM por empresa, individual — gera um PDF para cada empresa marcada.
   • Declaração de Rendimentos (timbre da JJR): UM PDF só, com todas as empresas marcadas, totais por empresa e total geral.
   Todos os valores podem ser ajustados na tela antes de gerar. Brasão colorido do informe: arquivo brasao-republica.png na pasta do site (se não existir, sai só o texto). */
(function (root) {
  const MM = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'];
  const MN = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
  const dig = s => String(s || '').replace(/\D/g, '');
  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/\s+/g, ' ').trim();
  const num = v => { const n = parseFloat(String(v == null ? '' : v).replace(/\./g, '').replace(',', '.')); return isNaN(n) ? 0 : Math.round(n * 100) / 100; };
  const r2 = v => Math.round((Number(v) || 0) * 100) / 100;
  const fmt = v => (Number(v) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const rs = v => 'R$ ' + fmt(v);
  const masc = s => { let d = dig(s); if (d.length >= 9 && d.length < 11) d = d.padStart(11, '0'); return d.length === 14 ? d.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5') : d.length === 11 ? d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4') : String(s || ''); };
  const hoje = () => new Date().toISOString().slice(0, 10);
  const slug = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  const cfgGet = () => { const v = S.g('declpf_cfg'); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; };
  const cfgSet = (k, v) => { const c = Object.assign({}, cfgGet()); c[k] = v; S.s('declpf_cfg', c); };

  const P = { key: '', ano: String(new Date().getFullYear()), de: '', ate: '', sel: {}, rows: {}, nat: 'PRÓ-LABORE', inf: '', resp: '', data: '', cidade: 'São Paulo', texto: '', textoManual: false, contador: '', crc: '', end: '', pedido: 0, tela: 'informe' };

  // ---------- valor por extenso (reais) ----------
  function extenso(v) {
    const U = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove'], D = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'], C = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'];
    const ate999 = n => { if (n === 100) return 'cem'; const c = Math.floor(n / 100), r = n % 100, p = []; if (c) p.push(C[c]); if (r) p.push(r < 20 ? U[r] : D[Math.floor(r / 10)] + (r % 10 ? ' e ' + U[r % 10] : '')); return p.join(' e '); };
    const inteiro = n => {
      if (n === 0) return 'zero';
      const gr = [[1e9, 'bilhão', 'bilhões'], [1e6, 'milhão', 'milhões'], [1e3, 'mil', 'mil']], p = []; let lv = 0;
      gr.forEach(([b, s, pl]) => { const q = Math.floor(n / b); n %= b; if (q) { lv = q; p.push(b === 1e3 && q === 1 ? 'mil' : ate999(q) + ' ' + (q === 1 ? s : pl)); } });
      if (n) { lv = n; p.push(ate999(n)); }
      return p.reduce((a, x, i) => i === 0 ? x : a + (i === p.length - 1 && (lv < 100 || lv % 100 === 0) ? ' e ' : ', ') + x, '');
    };
    v = Math.round(Math.abs(Number(v) || 0) * 100); const r = Math.floor(v / 100), c = v % 100, p = [];
    if (r) p.push(inteiro(r) + (r === 1 ? ' real' : (r % 1e6 === 0 ? ' de reais' : ' reais')));
    if (c) p.push(inteiro(c) + (c === 1 ? ' centavo' : ' centavos'));
    return p.length ? p.join(' e ') : 'zero real';
  }
  const dataExt = d => { const [a, m, dd] = (d || '').split('-'); return a ? (P.cidade || 'São Paulo') + ', ' + (+dd) + ' de ' + MN[+m - 1].toLowerCase() + ' de ' + a : ''; };
  const mesesDoPeriodo = () => MM.filter(m => P.ano + '-' + m >= P.de && P.ano + '-' + m <= P.ate);
  const periodoTxt = () => { const f = x => x ? x.slice(5, 7) + '/' + x.slice(0, 4) : ''; return P.de && P.ate ? f(P.de) + ' a ' + f(P.ate) : ''; };

  // ---------- pessoas: todos os sócios de todas as empresas, agrupados por CPF (ou nome, sem CPF) ----------
  // 22/12/2026: quando a pessoa está no Cadastro de Sócios, o nome, o CPF e o endereço vêm de lá (o Lucros / Dividendos continua sendo a fonte das empresas e dos valores).
  // Quem aparece no Lucros uma vez com CPF e outra sem passa a ser a mesma pessoa. "keysAlt" guarda as chaves antigas (endereços já salvos não se perdem).
  function pessoas() {
    const m = new Map(), CS = root.Socios; let regs = [];
    try { regs = CS ? CS.todos() : []; } catch (x) { regs = []; }
    (S.emps() || []).forEach(e => {
      const tipo = (e.fechamentoStatus && e.fechamentoStatus.tipo) || 'ativo'; if (tipo === 'saida' || tipo === 'extincao') return;
      lucSocGet(e.eid).forEach(s => {
        if (!norm(s.nome)) return;
        let reg = null; try { reg = CS ? CS.achar({ doc: s.doc, nome: s.nome }, regs) : null; } catch (x) { reg = null; }
        const cpfReg = reg ? dig(reg.doc) : '', kAnt = dig(s.doc) ? 'c' + dig(s.doc) : 'n' + norm(s.nome);
        const k = (cpfReg || dig(s.doc)) ? 'c' + (cpfReg || dig(s.doc)) : 'n' + norm(s.nome);
        if (!m.has(k)) m.set(k, { key: k, nome: reg ? reg.nome : s.nome, cpf: (reg && reg.doc) || s.doc || '', reg: reg, keysAlt: [], vinculos: [] });
        const it = m.get(k);
        if (reg && !it.reg) { it.reg = reg; it.nome = reg.nome; it.cpf = reg.doc || it.cpf; }
        [kAnt, 'n' + norm(s.nome)].forEach(ka => { if (ka !== k && it.keysAlt.indexOf(ka) < 0) it.keysAlt.push(ka); });
        it.vinculos.push({ eid: e.eid, sid: s.id, nomeEmp: e.nome, cnpj: e.cnpj, simples: /simples/i.test(String(e.reg || e.tributacao || '')) });
      });
    });
    return [...m.values()].sort((a, b) => norm(a.nome).localeCompare(norm(b.nome)));
  }

  async function calcular(v) {
    try { await LucProlabore.carregar(P.ano); } catch (er) { /* usa só o que está gravado */ }
    let pro = 0, inss = 0, irrf = 0, luc = 0;
    mesesDoPeriodo().forEach(m => { pro += LucProlabore.valor(P.ano, v.eid, v.sid, m) || 0; inss += LucProlabore.inss(P.ano, v.eid, v.sid, m) || 0; irrf += LucProlabore.irrf(P.ano, v.eid, v.sid, m) || 0; luc += (typeof lucCreditoParaExcel === 'function' ? lucCreditoParaExcel(v.eid, P.ano, m, v.sid) : 0) || 0; });
    return { pro: r2(pro), inss: r2(inss), irrf: r2(irrf), luc: r2(luc) };
  }

  // ---------- abas do módulo: cada botão é uma tela diferente ----------
  function barra(ativa) {
    const b = (id, rot) => '<button class="btn ' + (ativa === id ? 'bp' : 'bo') + '" onclick="DeclPF.ir(\'' + id + '\')">' + rot + '</button>';
    return '<div style="display:flex;gap:8px;flex-wrap:wrap;margin:0 0 12px">' + b('informe', 'Informe de Rendimentos') + b('decl', 'Declaração de Rendimentos') + b('dirpf', 'DIRPF / Sócios') + (typeof _ehKleydson === 'function' && _ehKleydson(window.currentUser) ? b('irpf', 'Declaração IRPF (réplica do programa)') : '') + '</div>';
  }
  function ir(t) {
    if (t === 'dirpf') { goPage('dirpf'); return; }
    P.tela = t;
    const pg = document.getElementById('page-declpf');
    if (pg && pg.style.display !== 'none') render(); else goPage('declpf');
  }
  function abrir() { const el = document.getElementById('declpfRoot'); if (el) render(el); }
  function barraDirpf() { const el = document.getElementById('dirpfTabs'); if (el) el.innerHTML = barra('dirpf'); }

  // ---------- tela ----------
  async function render(el) {
    el = el || document.getElementById('declpfRoot'); if (!el) return;
    if (P.tela === 'irpf' && root.IrpfDecl) { root.IrpfDecl.render(el); return; }
    const n = ++P.pedido, lista = pessoas();
    if (!P.key || !lista.some(p => p.key === P.key)) { P.key = (lista[0] || {}).key || ''; P.rows = {}; P.sel = {}; }
    const pes = lista.find(p => p.key === P.key) || { vinculos: [] };
    if (!P.de || P.de.slice(0, 4) !== P.ano) { P.de = P.ano + '-01'; P.rows = {}; }
    if (!P.ate || P.ate.slice(0, 4) !== P.ano) { const f = String((typeof S.fechAtual === 'function' && S.fechAtual()) || ''); P.ate = f.slice(0, 4) === P.ano ? f : P.ano + '-12'; P.rows = {}; }
    const c = cfgGet();
    if (!P.contador) { P.contador = c.contador || 'João Theizi Mimura Junior'; P.crc = c.crc || 'CRC: 1SP177.672/O-6'; }
    if (!P.data) P.data = hoje();
    // endereço do texto: o que foi ajustado à mão nesta tela (só guardado se for diferente do cadastro) > o do Cadastro de Sócios
    const endCad = () => (pes.reg && root.Socios) ? root.Socios.enderecoTexto(pes.reg) : '';
    if (!P.end) P.end = (c.end && (c.end[P.key] || (pes.keysAlt || []).map(k => c.end[k]).find(Boolean))) || endCad();
    if (!Object.keys(P.rows).length && pes.vinculos.length) {
      el.innerHTML = '<div style="color:var(--slate);font-size:13px">Calculando…</div>';
      for (const v of pes.vinculos) { P.rows[v.eid] = await calcular(v); if (!(v.eid in P.sel)) P.sel[v.eid] = true; }
      if (n !== P.pedido) return; P.textoManual = false;
    }
    if (!P.textoManual) montarTexto(pes);
    const inp = (id, rot, val, w, tp) => '<label style="font-size:12px">' + rot + '<br><input id="' + id + '" ' + (tp ? 'type="' + tp + '" ' : '') + 'value="' + esc(val) + '" style="width:' + w + ';padding:3px 6px"></label>';
    const th = 'padding:6px 8px;font-size:11px;font-weight:700;background:var(--ink2);color:#fff;text-align:right';
    const sels = pes.vinculos.filter(v => P.sel[v.eid]);
    const tot = sels.reduce((a, v) => { const r = P.rows[v.eid] || {}; a.pro += r.pro || 0; a.inss += r.inss || 0; a.irrf += r.irrf || 0; a.luc += r.luc || 0; return a; }, { pro: 0, inss: 0, irrf: 0, luc: 0 });
    const cel = (eid, k) => '<td style="padding:3px 6px;width:130px"><input data-r="' + esc(eid) + '|' + k + '" value="' + fmt((P.rows[eid] || {})[k]) + '" style="width:100%;text-align:right;font-size:12px;padding:3px 6px"></td>';
    el.innerHTML = '<div style="color:var(--ink);max-width:1100px">' + barra(P.tela)
      + '<div style="display:flex;flex-wrap:wrap;gap:10px;align-items:end">'
      + '<label style="font-size:12px">Pessoa (sócio)<br><select id="dpPes" style="min-width:320px;padding:4px">' + lista.map(p => '<option value="' + esc(p.key) + '"' + (p.key === P.key ? ' selected' : '') + '>' + esc(p.nome + (p.cpf ? ' — ' + masc(p.cpf) : '')) + '</option>').join('') + '</select></label>'
      + '<label style="font-size:12px">Ano<br><select id="dpAno" style="padding:4px">' + [0, 1, 2, 3, 4].map(i => String(new Date().getFullYear() + 1 - i)).map(a => '<option' + (a === P.ano ? ' selected' : '') + '>' + a + '</option>').join('') + '</select></label>'
      + '<label style="font-size:12px">De<br><input id="dpDe" type="month" value="' + P.de + '" min="' + P.ano + '-01" max="' + P.ano + '-12" style="padding:3px"></label>'
      + '<label style="font-size:12px">Até<br><input id="dpAte" type="month" value="' + P.ate + '" min="' + P.ano + '-01" max="' + P.ano + '-12" style="padding:3px"></label>'
      + '<button class="btn bo bsm" id="dpRecalc">Puxar de novo do site</button></div>'
      + '<div style="font-size:12px;color:var(--slate);margin:10px 0 6px">Marque as empresas que entram. Os valores vêm do pró-labore e dos lucros creditados no site no período; pode corrigir à mão. <b>Informe</b>: um PDF por empresa marcada. <b>Declaração</b>: um PDF só, com todas as marcadas, o total de cada empresa e o total geral.</div>'
      + '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:12px"><thead><tr><th style="' + th + ';text-align:center;width:36px"></th><th style="' + th + ';text-align:left">Empresa</th><th style="' + th + '">Lucros / dividendos</th><th style="' + th + '">Pró-labore (bruto)</th><th style="' + th + '">INSS</th><th style="' + th + '">IRRF</th><th style="' + th + '">Total pago</th></tr></thead><tbody>'
      + pes.vinculos.map(v => { const r = P.rows[v.eid] || {}; return '<tr style="border-bottom:1px solid var(--border)"><td style="text-align:center"><input type="checkbox" data-s="' + esc(v.eid) + '"' + (P.sel[v.eid] ? ' checked' : '') + '></td><td style="padding:4px 8px"><span class="idtag" style="margin-right:6px">' + esc(v.eid) + '</span>' + esc(v.nomeEmp) + (v.simples ? ' <span style="color:var(--slate);font-size:11px">(Simples)</span>' : '') + '</td>' + cel(v.eid, 'luc') + cel(v.eid, 'pro') + cel(v.eid, 'inss') + cel(v.eid, 'irrf') + '<td style="padding:4px 8px;text-align:right;font-weight:600">' + fmt((r.luc || 0) + (r.pro || 0)) + '</td></tr>'; }).join('')
      + '<tr style="background:var(--bg);font-weight:700"><td></td><td style="padding:6px 8px">Total geral (empresas marcadas)</td><td style="padding:6px 8px;text-align:right">' + fmt(tot.luc) + '</td><td style="padding:6px 8px;text-align:right">' + fmt(tot.pro) + '</td><td style="padding:6px 8px;text-align:right">' + fmt(tot.inss) + '</td><td style="padding:6px 8px;text-align:right">' + fmt(tot.irrf) + '</td><td style="padding:6px 8px;text-align:right">' + fmt(tot.luc + tot.pro) + '</td></tr></tbody></table></div>'
      + (pes.vinculos.length ? '' : '<div style="font-size:13px;color:var(--slate);margin-top:8px">Esta pessoa não está cadastrada como sócia de nenhuma empresa.</div>')
      + '<div style="font-size:11.5px;color:var(--slate);margin-top:6px">Desde 01/01/2026 (Lei 15.270/2025) pode haver IRRF sobre lucros e dividendos acima de R$ 50.000,00 por mês, de uma mesma empresa para a mesma pessoa (veja a Trava Mensal em Lucros / Dividendos). Se houve retenção, escreva em "Informações complementares" do informe.</div>'
      // ----- Informe
      + (P.tela !== 'informe' ? '' : '<div style="border:1px solid var(--border);border-radius:var(--r2);padding:12px 14px;margin-top:14px"><div style="font-weight:700;font-size:13px;color:var(--teal);margin-bottom:8px">Informe de Rendimentos (um por empresa)</div>'
      + '<div style="display:flex;flex-wrap:wrap;gap:10px;align-items:end">' + inp('dpNat', 'Natureza do rendimento', P.nat, '260px') + inp('dpResp', 'Responsável pelas informações (nome)', P.resp, '280px') + '</div>'
      + '<label style="font-size:12px;display:block;margin-top:8px">7. Informações complementares<br><textarea id="dpInf" rows="2" style="width:100%;padding:4px;font-size:12px">' + esc(P.inf) + '</textarea></label>'
      + '<div style="margin-top:8px"><button class="btn bp" id="dpInforme"' + (sels.length ? '' : ' disabled') + '>Gerar Informe de Rendimentos (' + sels.length + ' PDF' + (sels.length === 1 ? '' : 's') + ')</button></div></div>')
      // ----- Declaração
      + (P.tela !== 'decl' ? '' : '<div style="border:1px solid var(--border);border-radius:var(--r2);padding:12px 14px;margin-top:12px"><div style="font-weight:700;font-size:13px;color:var(--teal);margin-bottom:8px">Declaração de Rendimentos (um PDF com todas as empresas marcadas)</div>'
      + '<div style="display:flex;flex-wrap:wrap;gap:10px;align-items:end">' + inp('dpCpf', 'CPF', masc(pes.cpf), '150px') + inp('dpEnd', 'Domicílio e residência (como deve sair no texto)', P.end, '460px') + inp('dpData', 'Data', P.data, '150px', 'date') + inp('dpCid', 'Cidade', P.cidade, '120px') + '</div>'
      + '<label style="font-size:12px;display:block;margin-top:8px">Texto após "DECLARO," (pode editar; "Refazer o texto" volta ao automático)<br><textarea id="dpTexto" rows="7" style="width:100%;padding:4px;font-size:12px">' + esc(P.texto) + '</textarea></label>'
      + '<div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:8px;align-items:end">' + inp('dpCont', 'Contador responsável', P.contador, '260px') + inp('dpCrc', 'CRC', P.crc, '200px') + '<button class="btn bo bsm" id="dpRefaz">Refazer o texto</button><button class="btn bp" id="dpDecl"' + (sels.length ? '' : ' disabled') + '>Gerar Declaração de Rendimentos</button></div></div>') + '</div>';
    const q = id => el.querySelector('#' + id);
    const lv = (id, atual) => { const x = q(id); return x ? x.value : atual; };
    const ler = () => { P.nat = lv('dpNat', P.nat); P.resp = lv('dpResp', P.resp); P.inf = lv('dpInf', P.inf); P.end = lv('dpEnd', P.end); P.data = lv('dpData', P.data); P.cidade = lv('dpCid', P.cidade); P.contador = lv('dpCont', P.contador); P.crc = lv('dpCrc', P.crc); const tx = lv('dpTexto', P.texto); if (tx !== P.texto) { P.texto = tx; P.textoManual = true; } };
    const salvaCfg = () => { cfgSet('contador', P.contador); cfgSet('crc', P.crc); const e = Object.assign({}, cfgGet().end || {}); if (P.end && P.end !== endCad()) e[P.key] = P.end; else delete e[P.key]; cfgSet('end', e); };
    q('dpPes').onchange = () => { P.key = q('dpPes').value; P.rows = {}; P.sel = {}; P.end = ''; P.textoManual = false; render(el); };
    q('dpAno').onchange = () => { P.ano = q('dpAno').value; P.de = ''; P.ate = ''; P.rows = {}; render(el); };
    q('dpDe').onchange = () => { P.de = q('dpDe').value; P.rows = {}; render(el); };
    q('dpAte').onchange = () => { P.ate = q('dpAte').value; P.rows = {}; render(el); };
    q('dpRecalc').onclick = () => { P.rows = {}; P.textoManual = false; render(el); };
    el.querySelectorAll('input[data-r]').forEach(i => { i.onchange = () => { ler(); const [eid, k] = i.dataset.r.split('|'); P.rows[eid][k] = num(i.value); P.textoManual = false; render(el); }; });
    el.querySelectorAll('input[data-s]').forEach(i => { i.onchange = () => { ler(); P.sel[i.dataset.s] = i.checked; P.textoManual = false; render(el); }; });
    if (q('dpRefaz')) q('dpRefaz').onclick = () => { ler(); P.textoManual = false; render(el); };
    if (q('dpInforme')) q('dpInforme').onclick = async () => { ler(); salvaCfg(); try { await gerarInformes(pes); } catch (e) { toast('Não consegui gerar o informe: ' + (e && e.message || e), 'err'); } };
    if (q('dpDecl')) q('dpDecl').onclick = async () => { ler(); salvaCfg(); try { await gerarDeclaracao(pes); } catch (e) { toast('Não consegui gerar a declaração: ' + (e && e.message || e), 'err'); } };
  }

  function montarTexto(pes) {
    const per = periodoTxt(), perT = per ? ', no período de ' + per : '', p = [], sels = pes.vinculos.filter(v => P.sel[v.eid]);
    let tl = 0, tp = 0;
    sels.forEach(v => {
      const r = P.rows[v.eid] || {}; if (!r.luc && !r.pro) return; tl += r.luc || 0; tp += r.pro || 0;
      const emp = String(v.nomeEmp || '').toUpperCase() + (v.cnpj ? ', CNPJ ' + masc(v.cnpj) : ''), partes = [];
      if (r.luc) partes.push('como creditados, a título de distribuição de lucros, a quantia de ' + rs(r.luc) + ' (' + extenso(r.luc) + ')');
      if (r.pro) partes.push((r.luc ? 'e, ' : '') + 'como pagos, a título de pró-labore, a quantia de ' + rs(r.pro) + ' (' + extenso(r.pro) + ')');
      p.push((p.length ? 'Constam, também, ' : 'constam ') + partes.join(' ') + ', pela sociedade empresarial ' + emp + perT + '.');
    });
    if (sels.length > 1 && (tl || tp)) p.push('No total das empresas acima, constam como creditados ou pagos ' + rs(tl + tp) + ' (' + extenso(tl + tp) + '), sendo ' + rs(tl) + ' a título de distribuição de lucros e ' + rs(tp) + ' a título de pró-labore.');
    P.texto = 'sob as penas da lei, que ' + (p.join('\n') || 'não constam valores pagos no período.');
  }

  // ---------- imagens ----------
  const imgs = {};
  async function img(nome) {
    if (imgs[nome] !== undefined) return imgs[nome];
    try { const r = await fetch(nome + '?v=3'); if (!r.ok) throw 0; const b = await r.blob(); imgs[nome] = await new Promise(res => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = () => res(null); fr.readAsDataURL(b); }); } catch (e) { imgs[nome] = null; }
    return imgs[nome];
  }

  // ---------- Informe (um PDF por empresa) ----------
  async function gerarInformes(pes) {
    if (!window.jspdf) { toast('PDF indisponível.', 'err'); return; }
    const sels = pes.vinculos.filter(v => P.sel[v.eid]); let feitos = 0;
    for (const v of sels) { await pdfInforme(pes, v); feitos++; await new Promise(r => setTimeout(r, 600)); }
    toast(feitos + ' informe(s) gerado(s). Se o navegador pedir, permita baixar vários arquivos. Confira os valores antes de entregar.', 'ok');
  }
  async function pdfInforme(pes, v) {
    const r = P.rows[v.eid] || {}, F = x => fmt(x), doc = new jspdf.jsPDF({ unit: 'mm', format: 'a4' }), L = 12, W = 186, im = await img('brasao-republica.png');
    doc.setLineWidth(0.2); doc.rect(L, 10, W, 26); doc.line(L + 108, 10, L + 108, 36);
    if (im) { try { doc.addImage(im, 'PNG', L + 2, 12, 18, 18); } catch (e) { /* segue sem */ } }
    doc.setFont('helvetica', 'bold'); doc.setFontSize(9);
    doc.text(['MINISTÉRIO DA FAZENDA', 'SECRETARIA DA RECEITA FEDERAL DO BRASIL', 'IMPOSTO SOBRE A RENDA DA PESSOA FÍSICA'], L + 23, 16); doc.text('EXERCÍCIO: ' + (Number(P.ano) + 1), L + 23, 31);
    doc.setFontSize(8); doc.text(['COMPROVANTE DE RENDIMENTOS PAGOS E DE', 'IMPOSTO SOBRE A RENDA RETIDO NA FONTE'], L + 111, 16); doc.setFontSize(9); doc.text('ANO-CALENDÁRIO: ' + P.ano, L + 111, 31);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5);
    doc.text('Verifique as condições e o prazo para a apresentação da Declaração do Imposto sobre a Renda da Pessoa Física para este ano-calendário no site da Secretaria Especial da Receita Federal do Brasil, no endereço <https://www.gov.br/receitafederal/pt-br>', L, 40, { maxWidth: W });
    const tabela = (y, titulo, corpo, opts) => { doc.setFont('helvetica', 'bold'); doc.setFontSize(8.5); doc.text(titulo, L, y); doc.autoTable(Object.assign({ startY: y + 1.5, body: corpo, theme: 'grid', margin: { left: L, right: 210 - L - W }, styles: { fontSize: 8, cellPadding: 1.2, lineColor: [0, 0, 0], lineWidth: 0.2, textColor: [0, 0, 0] } }, opts || {})); return doc.lastAutoTable.finalY + 4; };
    const valCol = { 1: { cellWidth: 28, halign: 'right' } }, cabV = '            Valores em Reais'; let y = 48;
    y = tabela(y, '1. Fonte Pagadora Pessoa Jurídica ou Pessoa Física', [['CNPJ/CPF', 'Nome Empresarial / Nome Completo'], [masc(v.cnpj), v.nomeEmp || '']], { columnStyles: { 0: { cellWidth: 40 } } });
    y = tabela(y, '2. Pessoa Física Beneficiária dos Rendimentos', [['CPF', 'Nome Completo'], [masc(pes.cpf), pes.nome || ''], [{ content: 'Natureza do Rendimento\n' + (P.nat || ''), colSpan: 2 }]], { columnStyles: { 0: { cellWidth: 40 } } });
    y = tabela(y, '3. Rendimentos Tributáveis, Deduções e Imposto sobre a Renda Retido na Fonte' + cabV, [['1. Total dos rendimentos (inclusive férias).', F(r.pro)], ['2. Contribuição previdenciária oficial.', F(r.inss)], ['3. Contribuição a entidades de previdência complementar, pública ou privada, e a Fundo de Aposentadoria Programada Individual - (Fapi) (preencher também o Quadro 7).', F(0)], ['4. Pensão alimentícia (preencher também o Quadro 7).', F(0)], ['5. Imposto sobre a Renda Retido na Fonte (IRRF).', F(r.irrf)]], { columnStyles: valCol });
    y = tabela(y, '4. Rendimentos Isentos e Não Tributáveis' + cabV, [
      ['1. Parcela isenta dos proventos de aposentadoria, reserva remunerada, reforma e pensão (65 anos ou mais), exceto a parcela isenta do 13º (décimo terceiro) salário.', F(0)],
      ['2. Parcela isenta do 13º salário de aposentadoria, reserva remunerada, reforma e pensão (65 anos ou mais).', F(0)], ['3. Diárias e ajudas de custo.', F(0)],
      ['4. Pensão e proventos de aposentadoria ou reforma por moléstia grave; proventos de aposentadoria ou reforma por acidente em serviço.', F(0)],
      ['5. Lucros e dividendos, apurados a partir de 1996, pagos por pessoa jurídica (lucro real, presumido ou arbitrado).', F(v.simples ? 0 : r.luc)],
      ['6. Valores pagos ao titular ou sócio da microempresa ou empresa de pequeno porte, exceto pró-labore, aluguéis ou serviços prestados.', F(v.simples ? r.luc : 0)],
      ['7. Indenizações por rescisão de contrato de trabalho, inclusive a título de PDV e por acidente de trabalho.', F(0)],
      ['8. Juros de mora recebidos, devidos pelo atraso no pagamento de remuneração por exercício de emprego, cargo ou função.', F(0)], ['9. Outros (especificar).', F(0)]], { columnStyles: valCol });
    y = tabela(y, '5. Rendimentos Sujeitos a Tributação Exclusiva (rendimento líquido)' + cabV, [['1. 13º (décimo terceiro) salário.', F(0)], ['2. Imposto sobre a Renda Retido na Fonte sobre 13º (décimo terceiro) salário.', F(0)], ['3. Outros.', F(0)]], { columnStyles: valCol });
    y = tabela(y, '6. Rendimentos Recebidos Acumuladamente - Art. 12-A da Lei nº 7.713, de 1988 (sujeitos a tributação exclusiva)', [['']]);
    y = tabela(y, '7. Informações Complementares', [[['Período: ' + periodoTxt() + '.', P.inf].filter(Boolean).join(' ')]]);
    const d = P.data ? P.data.split('-').reverse().join('/') : '';
    y = tabela(y, '8. Responsável pelas Informações', [['Nome', 'Data', 'Assinatura'], [P.resp || '', d, '']], { columnStyles: { 1: { cellWidth: 28 }, 2: { cellWidth: 60 } } });
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.text('Aprovado pela Instrução Normativa RFB nº 2.060, de 13 de dezembro de 2021.', L, Math.min(y + 2, 285));
    doc.save(slug(v.nomeEmp) + '_Informe_de_Rendimentos_' + slug(pes.nome) + '_' + P.ano + '.pdf');
  }

  // ---------- Declaração (um PDF, várias empresas) ----------
  async function gerarDeclaracao(pes) {
    if (!window.jspdf) { toast('PDF indisponível.', 'err'); return; }
    const sels = pes.vinculos.filter(v => P.sel[v.eid]), im = await img('jjr-timbre.png');
    const AZ = [22, 33, 62], VE = [31, 138, 112], VC = [214, 238, 228], L = 22, W = 166;
    // tudo cabe numa página só: tenta a fonte 10,5 e vai diminuindo até caber
    function montar(fs) {
      const doc = new jspdf.jsPDF({ unit: 'mm', format: 'a4' }), lh = fs * 0.52; let estourou = false;
      const rodape = () => {
        doc.setFillColor(...VC); doc.rect(0, 276, 210, 21, 'F'); doc.setFillColor(...VE); doc.rect(198, 276, 12, 21, 'F'); doc.setFont('helvetica', 'normal'); doc.setFontSize(7); doc.setTextColor(60, 60, 60);
        doc.text(['Rua das Clemates, 106 – Vila Lúcia,', 'CEP: 03144-070,', 'São Paulo - SP.'], 80, 283, { align: 'right' });
        doc.setDrawColor(60, 60, 60); doc.setLineWidth(0.2); doc.line(83, 280, 83, 293); doc.text(['(11) 3085-4990 | (11) 3085-5417', 'contato@jjrcontabil.com.br', 'jjrcontabil.com.br'], 86, 283);
        doc.line(130, 280, 130, 293); doc.setFont('helvetica', 'bold'); doc.text(P.contador || '', 133, 283); doc.setFont('helvetica', 'normal'); doc.text(P.crc || '', 133, 289); doc.setTextColor(20, 20, 20);
      };
      if (im) { try { doc.addImage(im, 'PNG', 20, 8, 50, 18.36, undefined, 'NONE'); } catch (e) { /* segue sem */ } }
      doc.setFillColor(...AZ); doc.roundedRect(-10, 29, 150, 20, 4, 4, 'F'); doc.setFillColor(255, 255, 255); doc.roundedRect(28, 33.5, 100, 11, 2, 2, 'F');
      doc.setTextColor(20, 20, 20); doc.setFont('helvetica', 'bold'); doc.setFontSize(14); doc.text('DECLARAÇÃO DE RENDIMENTOS', 78, 41, { align: 'center' });
      doc.setFontSize(10); doc.text(dataExt(P.data), 190, 57, { align: 'right' }); doc.setFont('helvetica', 'normal'); doc.text('Período: ' + periodoTxt(), 190, 62, { align: 'right' });
      const yEu = 70; doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.text('Eu,', L, yEu + 5); doc.text((P.contador || '').toUpperCase() + ',', L, yEu + 12);
      doc.setFontSize(fs);
      const partes = [['Contador responsável pela elaboração desta declaração de rendimentos, referente ao ', 0], ['Sr. ' + (pes.nome || '').toUpperCase(), 1], [', CPF ', 0], [masc(pes.cpf), 1], [(P.end ? ', domiciliado e residente ' + P.end : '') + ';', 0]];
      let x = L, y = yEu + 19;
      partes.forEach(([tx, neg]) => { doc.setFont('helvetica', neg ? 'bold' : 'normal'); tx.split(/(\s+)/).forEach(w => { if (!w) return; const lw = doc.getTextWidth(w); if (x + lw > L + W && w.trim()) { x = L; y += lh; } if (!(x === L && !w.trim())) { doc.text(w, x, y); x += lw; } }); });
      doc.setFillColor(...VE); doc.rect(L - 4, yEu, 1.2, y - yEu + 2.5, 'F');
      y += 11; doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.text('DECLARO,', L - 4, y); doc.setDrawColor(...VE); doc.setLineWidth(0.3); doc.line(L - 4, y + 2, L + W + 4, y + 2);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(fs); y += 9;
      String(P.texto || '').split('\n').filter(s => s.trim()).forEach(par => {
        const ls = doc.splitTextToSize(par, W + 8);
        ls.forEach((ln, i) => { if (i < ls.length - 1) doc.text(ln, L - 4, y, { align: 'justify', maxWidth: W + 8 }); else doc.text(ln, L - 4, y); y += lh; });
        y += 1.8;
      });
      // totais por empresa e total geral
      const corpo = sels.map(v => { const r = P.rows[v.eid] || {}; return [v.nomeEmp, masc(v.cnpj), fmt(r.luc), fmt(r.pro), fmt((r.luc || 0) + (r.pro || 0))]; });
      const T = sels.reduce((a, v) => { const r = P.rows[v.eid] || {}; a.l += r.luc || 0; a.p += r.pro || 0; return a; }, { l: 0, p: 0 });
      const bold = { fontStyle: 'bold', fillColor: VC };
      doc.autoTable({ startY: y + 1, head: [['Empresa', 'CNPJ', 'Lucros e dividendos (R$)', 'Pró-labore (R$)', 'Total (R$)']], body: corpo.concat([[{ content: 'TOTAL GERAL', colSpan: 2, styles: bold }, { content: fmt(T.l), styles: bold }, { content: fmt(T.p), styles: bold }, { content: fmt(T.l + T.p), styles: bold }]]),
        margin: { left: L - 4, right: 210 - (L + W + 4) }, theme: 'grid', styles: { fontSize: Math.min(8, fs - 2), cellPadding: 1.1, lineColor: [150, 150, 150], lineWidth: 0.15, textColor: [20, 20, 20] }, headStyles: { fillColor: VE, textColor: 255, fontSize: Math.min(7.5, fs - 2.5), overflow: 'visible' },
        columnStyles: { 1: { cellWidth: 29 }, 2: { halign: 'right', cellWidth: 38 }, 3: { halign: 'right', cellWidth: 28 }, 4: { halign: 'right', cellWidth: 26 } }, didDrawPage: () => rodape() });
      const yf = doc.lastAutoTable.finalY, ys = yf + 14;
      if (doc.getNumberOfPages() > 1 || ys + 17 > 273) estourou = true;
      doc.setPage(1); doc.setDrawColor(...VE); doc.setLineWidth(0.3); doc.line(65, ys, 145, ys); doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); doc.text(P.contador || '', 105, ys + 6, { align: 'center' });
      doc.text('Contador', 105, ys + 11, { align: 'center' }); doc.setFont('helvetica', 'normal'); doc.text((P.crc || '').replace(/^CRC:\s*/, 'CRC:'), 105, ys + 16, { align: 'center' });
      rodape();
      return { doc, estourou };
    }
    let r = null; for (const fs of [10.5, 10, 9.5, 9, 8.5, 8, 7.5]) { r = montar(fs); if (!r.estourou) break; }
    const slugs = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_+|_+$/g, '');
    r.doc.save(slugs(pes.nome) + '_Declaracao_de_Rendimentos_' + P.ano + '.pdf');
    toast(r.estourou ? 'Declaração gerada, mas ficou em mais de uma página (muitas empresas). Confira.' : 'Declaração gerada em uma página. A assinatura fica em branco. Confira os dados.', r.estourou ? 'err' : 'ok');
  }

  root.DeclPF = { render, ir, abrir, barraDirpf, barraHtml: barra };
})(window);
