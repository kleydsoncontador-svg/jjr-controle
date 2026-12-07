// CONTABILIDADE ANTERIOR (pedido do usuário 07/12/2026) — módulo Demonstrativos Contábeis.
// Sobe o balancete da contabilidade anterior (Excel/CSV ou PDF com texto), lista as contas ANALÍTICAS com saldo e, em cada uma,
// escolhe o que pedir ao cliente (composição de saldo, mapa de depreciação, ata de distribuição de lucros, controle de evolução do
// empréstimo/parcelamento). Marca as linhas e monta o e-mail. Fica salvo por empresa em dados_app contab_ant_<eid>.
// Leitor genérico: linha = classificação (1.1.2.01...) + descrição + saldo (último valor da linha). Modelos específicos entram depois.
(function (root) {
  const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const F = v => (Number(v) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const nrm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();
  const PEDIDOS = {
    '': '— não pedir —',
    comp: 'Composição de saldo',
    deprec: 'Mapa de depreciação',
    lucros: 'Ata de distribuição de lucros',
    evol: 'Controle de evolução (empréstimo/parcelamento)'
  };
  const TXT = {
    comp: 'a composição do saldo (relação dos valores que formam o saldo)',
    deprec: 'o mapa de depreciação (bens, datas de aquisição, valores e depreciação acumulada)',
    lucros: 'a ata (ou documento) de aprovação da distribuição de lucros',
    evol: 'o controle da evolução (contrato, parcelas pagas e saldo devedor)'
  };
  // sugestão pelo nome da conta (só sugere; o contador troca)
  const sugerir = d => { const n = nrm(d); return /DEPRECIA|AMORTIZA/.test(n) ? 'deprec' : /LUCRO|DIVIDEND/.test(n) ? 'lucros' : /EMPRESTIM|FINANCIAMENT|PARCELAMENT/.test(n) ? 'evol' : 'comp'; };
  const ST = { eid: '', d: null, filtro: '' };
  const get = eid => { let v = null; try { v = S.g('contab_ant_' + eid); } catch (e) { } return (v && typeof v === 'object') ? v : { linhas: [] }; };
  const salvar = () => { try { S.s('contab_ant_' + ST.eid, ST.d); } catch (e) { toast('Não consegui salvar.', 'err'); } };

  const num = s => { s = String(s).trim(); const neg = /^-|\(|D$/i.test(s) && !/C$/i.test(s) ? 0 : 0; const v = parseFloat(s.replace(/[^\d,.-]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.')); return isNaN(v) ? null : v; };
  // texto de uma linha → {classif, desc, saldo, dc}
  function lerLinha(t) {
    t = String(t || '').replace(/\s+/g, ' ').trim();
    const m = t.match(/^(?:\d+\s+)?(\d+(?:\.\d+)+)\s+(.+?)\s+((?:-?\(?[\d.]+,\d{2}\)?\s*[DC]?\s*)+)$/i);
    if (!m) return null;
    const vals = m[3].match(/-?\(?[\d.]+,\d{2}\)?\s*[DC]?/gi) || []; const ult = vals[vals.length - 1].trim();
    const v = parseFloat(ult.replace(/[^\d,]/g, '').replace(',', '.') .replace(/^$/, '0')) ;
    const valor = parseFloat(ult.replace(/[()DCdc\s-]/g, '').replace(/\./g, '').replace(',', '.'));
    return { classif: m[1], desc: m[2].replace(/^\d+\s+/, '').trim(), saldo: valor || 0, dc: (ult.match(/[DC]$/i) || [''])[0].toUpperCase() || (/^-|\(/.test(ult) ? 'C' : '') };
  }
  // analítica = nenhuma outra classificação começa com ela + "."
  function marcarAnaliticas(ls) { const cs = ls.map(l => l.classif); ls.forEach(l => { l.analitica = !cs.some(c => c !== l.classif && c.startsWith(l.classif + '.')); }); return ls; }

  async function lerArquivo(file) {
    const nome = file.name.toLowerCase(), linhas = [];
    if (/\.pdf$/.test(nome)) {
      _convItauGarantirWorker();
      const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
      for (let p = 1; p <= pdf.numPages; p++) {
        const its = await _lancctbExtrairItensPagina(await pdf.getPage(p));
        _lancctbAgruparLinhasPorY(its, 3).forEach(L => linhas.push(L.itens.sort((a, b) => a.x - b.x).map(i => i.str).join(' ')));
      }
    } else {
      const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' });
      wb.SheetNames.forEach(n => XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: false }).forEach(r => linhas.push((r || []).filter(c => c != null && String(c).trim() !== '').join(' '))));
    }
    const out = [], visto = new Set();
    linhas.forEach(t => { const r = lerLinha(t); if (r && !visto.has(r.classif)) { visto.add(r.classif); out.push(r); } });
    return marcarAnaliticas(out);
  }

  function abrir() {
    let ov = document.getElementById('cantModal');
    if (!ov) { ov = document.createElement('div'); ov.id = 'cantModal'; ov.style.cssText = 'position:fixed;inset:0;background:var(--white);color:var(--ink);z-index:9000;overflow:auto'; document.body.appendChild(ov); }
    const emps = (S.emps() || []).filter(e => e.status !== 'inativo').sort((a, b) => String(a.nome).localeCompare(String(b.nome)));
    ov.innerHTML = '<div style="padding:16px 22px"><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:10px"><b style="font-size:16px">📚 Contabilidade anterior</b>'
      + '<select id="cantEmp" class="si" style="min-width:320px" onchange="ContabAnterior.empresa(this.value)"><option value="">— Escolha a empresa —</option>' + emps.map(e => '<option value="' + E(e.eid) + '"' + (String(e.eid) === ST.eid ? ' selected' : '') + '>#' + E(e.eid) + ' ' + E(e.nome) + '</option>').join('') + '</select>'
      + '<span style="margin-left:auto"><button class="btn bo bsm" onclick="document.getElementById(\'cantModal\').remove()">✕ Fechar</button></span></div><div id="cantBox"></div></div>';
    if (ST.eid) empresa(ST.eid);
  }
  function empresa(eid) { ST.eid = String(eid || ''); ST.d = ST.eid ? get(ST.eid) : null; desenhar(); }
  async function importar(inp) {
    const f = inp.files && inp.files[0]; if (!f) return;
    try {
      const ls = await lerArquivo(f);
      if (!ls.length) { toast('Não reconheci nenhuma linha de conta neste arquivo. Me mande o modelo para eu ensinar o site a ler.', 'err'); return; }
      if (ST.d.linhas.length && !confirm('Trocar o balancete já importado (' + ST.d.linhas.length + ' contas) por este? As escolhas de pedido das contas iguais são mantidas.')) return;
      const ant = new Map(ST.d.linhas.map(l => [l.classif, l]));
      ST.d = { arquivo: f.name, importado: new Date().toISOString().slice(0, 10), linhas: ls.map(l => { const a = ant.get(l.classif); return Object.assign(l, { pedido: a ? a.pedido : '', obs: a ? a.obs : '', enviado: a ? a.enviado : '' }); }) };
      salvar(); desenhar(); toast(ls.filter(l => l.analitica).length + ' conta(s) analítica(s) lida(s).', 'ok');
    } catch (e) { console.error(e); toast('Erro ao ler o arquivo: ' + (e.message || e), 'err'); }
    finally { inp.value = ''; }
  }
  function visiveis() { const q = nrm(ST.filtro); return ST.d.linhas.filter(l => l.analitica && Math.abs(l.saldo) >= 0.005 && (!q || nrm(l.classif + ' ' + l.desc).includes(q))); }
  function desenhar() {
    const box = document.getElementById('cantBox'); if (!box) return;
    if (!ST.eid) { box.innerHTML = '<div style="padding:20px;color:var(--slate)">Escolha a empresa.</div>'; return; }
    let h = '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:10px"><label class="btn bo bsm" style="cursor:pointer">⬆ Importar balancete (Excel ou PDF)<input type="file" accept=".pdf,.xlsx,.xls,.csv" style="display:none" onchange="ContabAnterior.importar(this)"></label>'
      + (ST.d.arquivo ? '<span style="font-size:12px;color:var(--slate)">' + E(ST.d.arquivo) + ' · importado em ' + E(ST.d.importado.split('-').reverse().join('/')) + '</span>' : '')
      + '<input class="si" placeholder="🔎 filtrar conta" value="' + E(ST.filtro) + '" oninput="ContabAnterior.filtrar(this.value)" style="min-width:220px">'
      + '<span style="margin-left:auto;display:flex;gap:6px"><button class="btn bo bsm" onclick="ContabAnterior.sugerirTodas()" title="Preenche o pedido das contas ainda sem escolha, pelo nome da conta">✨ Sugerir pedidos</button><button class="btn bp bsm" onclick="ContabAnterior.email()">📧 Enviar por e-mail (<span id="cantN">0</span>)</button></span></div>';
    if (!ST.d.linhas.length) { box.innerHTML = h + '<div style="padding:20px;border:1px dashed var(--border);border-radius:8px;color:var(--slate)">Importe o balancete da contabilidade anterior. Aparecem só as contas analíticas com saldo.</div>'; return; }
    const th = (t, al) => '<th style="padding:6px 8px;text-align:' + (al || 'left') + ';background:var(--ink2);color:#fff;font-size:11.5px;position:sticky;top:0">' + t + '</th>';
    h += '<div style="overflow:auto;max-height:calc(100vh - 150px);border:1px solid var(--border);border-radius:6px"><table style="width:100%;border-collapse:collapse;font-size:12.5px"><thead><tr>' + th('<input type="checkbox" title="Marcar todas as que têm pedido" onchange="ContabAnterior.todas(this.checked)">', 'center') + th('Classificação') + th('Conta') + th('Saldo', 'right') + th('O que pedir') + th('Observação para o cliente') + th('Enviado em', 'center') + '</tr></thead><tbody id="cantCorpo">';
    visiveis().forEach(l => {
      const i = ST.d.linhas.indexOf(l);
      h += '<tr style="border-bottom:1px solid var(--border)"><td style="padding:4px 8px;text-align:center"><input type="checkbox" class="cantSel" data-i="' + i + '" onchange="ContabAnterior.contar()"></td>'
        + '<td style="padding:4px 8px;font-family:var(--mono);font-size:11.5px">' + E(l.classif) + '</td><td style="padding:4px 8px">' + E(l.desc) + '</td>'
        + '<td style="padding:4px 8px;text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap">R$ ' + F(l.saldo) + (l.dc ? ' ' + l.dc : '') + '</td>'
        + '<td style="padding:4px 8px"><select class="si" style="font-size:11.5px" onchange="ContabAnterior.set(' + i + ',\'pedido\',this.value)">' + Object.keys(PEDIDOS).map(k => '<option value="' + k + '"' + (l.pedido === k ? ' selected' : '') + '>' + PEDIDOS[k] + '</option>').join('') + '</select></td>'
        + '<td style="padding:4px 8px"><input class="si" style="width:100%;min-width:180px;font-size:11.5px" value="' + E(l.obs || '') + '" onchange="ContabAnterior.set(' + i + ',\'obs\',this.value)"></td>'
        + '<td style="padding:4px 8px;text-align:center;font-size:11.5px;color:var(--slate)">' + (l.enviado ? E(l.enviado.split('-').reverse().join('/')) : '—') + '</td></tr>';
    });
    box.innerHTML = h + '</tbody></table></div>';
  }
  function set(i, k, v) { ST.d.linhas[i][k] = v; salvar(); }
  function filtrar(v) { ST.filtro = v; clearTimeout(ST.t); ST.t = setTimeout(() => { desenhar(); const i = document.querySelector('#cantBox input[placeholder^="🔎"]'); if (i) { i.focus(); i.setSelectionRange(v.length, v.length); } }, 300); }
  function contar() { const n = document.getElementById('cantN'); if (n) n.textContent = document.querySelectorAll('#cantBox .cantSel:checked').length; }
  function todas(on) { document.querySelectorAll('#cantBox .cantSel').forEach(c => { c.checked = on && !!ST.d.linhas[+c.dataset.i].pedido; }); contar(); }
  function sugerirTodas() { let n = 0; visiveis().forEach(l => { if (!l.pedido) { l.pedido = sugerir(l.desc); n++; } }); salvar(); desenhar(); toast(n + ' conta(s) receberam sugestão. Confira antes de enviar.', 'ok'); }
  function email() {
    const sel = [...document.querySelectorAll('#cantBox .cantSel:checked')].map(c => ST.d.linhas[+c.dataset.i]);
    if (!sel.length) { toast('Marque ao menos uma conta.', 'err'); return; }
    if (sel.some(l => !l.pedido)) { toast('Escolha "O que pedir" em todas as contas marcadas.', 'err'); return; }
    const emp = (S.emps() || []).find(e => String(e.eid) === ST.eid); if (!emp) return;
    const dest = _destinatariosEmpresa(emp);
    if (!dest.para.length) { toast(dest.excluidos ? 'Todos os e-mails desta empresa estão marcados como "Não enviar".' : 'Nenhum e-mail cadastrado para esta empresa.', 'err'); return; }
    const grupos = Object.keys(TXT).map(k => [k, sel.filter(l => l.pedido === k)]).filter(g => g[1].length);
    const corpo = dest.saudacao + '\n\n' + dest.bemEstar + '\n\n'
      + 'Para darmos continuidade à contabilidade da ' + emp.nome + ' a partir dos saldos deixados pela contabilidade anterior, precisamos, por gentileza, dos documentos abaixo:\n\n'
      + grupos.map(([k, ls]) => 'Para as contas abaixo, solicitamos ' + TXT[k] + ':\n' + ls.map(l => '» ' + l.desc + ' (' + l.classif + '): saldo de R$ ' + F(l.saldo) + (l.obs ? '\n    ' + l.obs : '')).join('\n')).join('\n\n')
      + '\n\nEssas informações são importantes para conferirmos e mantermos corretos os saldos da contabilidade.\n\nAgradecemos desde já e ficamos à disposição para qualquer dúvida.';
    window.open('mailto:' + dest.para.join(';') + '?cc=' + encodeURIComponent([...dest.cc, 'atendimento@jjrcontabil.com.br'].join(';')) + '&subject=' + encodeURIComponent('JJR Controle Contábil - Composição de saldos da contabilidade anterior - ' + emp.nome) + '&body=' + encodeURIComponent(corpo.replace(/\r?\n/g, '\r\n')), '_self');
    setTimeout(() => { if (confirm('Marcar estas ' + sel.length + ' conta(s) como enviadas hoje?\n\n(OK só se você enviou o e-mail.)')) { const hoje = new Date().toISOString().slice(0, 10); sel.forEach(l => l.enviado = hoje); salvar(); desenhar(); } }, 700);
  }
  root.ContabAnterior = { abrir, empresa, importar, set, filtrar, contar, todas, sugerirTodas, email, _lerLinha: lerLinha, _analiticas: marcarAnaliticas };
})(window);
