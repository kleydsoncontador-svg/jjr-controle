// AVALIAÇÃO DE EQUIPE (pedido do usuário 07/12/2026) — só o Kleydson (administrador) abre.
// Card da tela Início / menu lateral "Avaliação de Equipe" → sub-módulos:
//   • Timesheet: o mesmo de antes (Timesheet.abrir(), sem mudança nenhuma).
//   • Avaliações: pessoa da equipe → empresas pelas quais responde (mesmo vínculo do RESP. da Visão geral: responsável do mês ou o fixo)
//     → comentário com flag 👍 Positivo / 👎 Negativo. Tabela avaliacoes_equipe (RLS: só o administrador lê e grava).
(function (root) {
  const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const J = v => JSON.stringify(v).replace(/"/g, '&quot;');
  const dhm = d => { const x = new Date(d); return x.toLocaleDateString('pt-BR') + ' ' + x.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); };
  const ehAdmin = () => typeof _ehKleydson === 'function' && typeof currentUser !== 'undefined' && _ehKleydson(currentUser);
  const usuario = () => (typeof currentUser !== 'undefined' && currentUser && currentUser.nome) || '';
  const FLAG = { positivo: { txt: '👍 Positivo', cor: '#15803d', bg: '#dcfce7' }, negativo: { txt: '👎 Negativo', cor: '#b91c1c', bg: '#fee2e2' } };
  const AE = { tela: 'inicio', pessoa: '', eid: '', tipo: '', lista: null, busca: '', fsel: '', mes: '' };

  function overlay() {
    let ov = document.getElementById('aeModal');
    if (!ov) { ov = document.createElement('div'); ov.id = 'aeModal'; ov.style.cssText = 'position:fixed;inset:0;background:var(--white);color:var(--ink);z-index:8990;overflow:auto'; document.body.appendChild(ov); }
    return ov;
  }
  function fechar() { const ov = document.getElementById('aeModal'); if (ov) ov.remove(); }
  function abrir() {
    if (!ehAdmin()) { toast('Avaliação de Equipe é de acesso restrito.', 'err'); return; }
    AE.tela = 'inicio'; desenhar();
  }
  const btnFechar = '<button class="btn bo" onclick="AvalEquipe.fechar()">✕ Fechar</button>';
  const card = (ic, tit, desc, onclick) => '<div onclick="' + onclick + '" style="cursor:pointer;border:1px solid var(--border);border-radius:12px;padding:22px;width:280px;background:var(--bg);display:flex;gap:14px;align-items:flex-start">'
    + '<div style="font-size:30px">' + ic + '</div><div><div style="font-weight:700;font-size:16px;margin-bottom:4px">' + tit + '</div><div style="font-size:13px;color:var(--slate)">' + desc + '</div></div></div>';

  async function carregarLista() {
    const { data, error } = await _lancctbFetchTudo(() => _supaClient.from('avaliacoes_equipe').select('*').order('criado_em', { ascending: false }).order('id', { ascending: false }));
    if (error) throw error;
    AE.lista = data || [];
  }
  const fechAtual = () => (typeof S !== 'undefined' && S.fechAtual && S.fechAtual()) || '';
  // fechamento escolhido na tela (botão "Fechamento atual" volta para o do sistema)
  const fech = () => AE.fsel || fechAtual();
  const mmaa = f => f ? f.slice(5) + '/' + f.slice(0, 4) : '';
  const MES3 = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  // colunas: os meses do ano do fechamento escolhido (2026 começa em novembro, início das avaliações)
  function meses() { const y = +(fech() || '2026').slice(0, 4), ini = y <= 2026 ? 11 : 1, r = []; for (let m = ini; m <= 12; m++) r.push(y + '-' + String(m).padStart(2, '0')); return r; }
  function mudarFech(n) { let [y, m] = fech().split('-').map(Number); m += n; if (m < 1) { m = 12; y--; } if (m > 12) { m = 1; y++; } AE.fsel = y + '-' + String(m).padStart(2, '0'); AE.eid = ''; desenhar(); }
  const respDe = e => (e.respMes && e.respMes[fech()]) || e.resp || '';
  const empsDe = p => ((typeof S !== 'undefined' && S.emps && S.emps()) || []).filter(e => respDe(e) === p).sort((a, b) => String(a.nome || '').localeCompare(String(b.nome || ''), 'pt-BR'));
  const pessoas = () => [...new Set([...(typeof getResps === 'function' ? getResps() : []), ...(AE.lista || []).map(a => a.pessoa)].filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const placar = arr => { const p = arr.filter(a => a.tipo === 'positivo').length, n = arr.length - p; return '<span style="white-space:nowrap;font-size:12.5px"><b style="color:' + FLAG.positivo.cor + '">👍 ' + p + '</b> &nbsp;<b style="color:' + FLAG.negativo.cor + '">👎 ' + n + '</b></span>'; };
  const flag = t => '<span style="display:inline-block;padding:2px 9px;border-radius:10px;font-size:12px;font-weight:700;white-space:nowrap;color:' + FLAG[t].cor + ';background:' + FLAG[t].bg + '">' + FLAG[t].txt + '</span>';
  function itens(arr, mostrarEmp, mostrarPessoa) {
    if (!arr.length) return '<div style="color:var(--slate);font-size:13px;padding:8px 0">Nenhuma avaliação ainda.</div>';
    return arr.map(a => '<div style="border-left:4px solid ' + FLAG[a.tipo].cor + ';background:var(--bg);border-radius:6px;padding:9px 12px;margin-bottom:8px">'
      + '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;font-size:12px;color:var(--slate);margin-bottom:4px">' + flag(a.tipo) + '<span>' + dhm(a.criado_em) + '</span>' + (a.fechamento ? '<span>fechamento ' + E(mmaa(a.fechamento)) + '</span>' : '')
      + (mostrarPessoa ? '<b style="color:var(--ink)">' + E(a.pessoa) + '</b>' : '') + (mostrarEmp ? '<span>' + E(a.empresa_nome || ('#' + a.empresa_eid)) + '</span>' : '') + (a.autor ? '<span>por ' + E(a.autor) + '</span>' : '') + '</div>'
      + '<div style="font-size:14px;white-space:pre-wrap">' + E(a.comentario) + '</div></div>').join('');
  }

  async function desenhar() {
    const ov = overlay();
    if (AE.tela === 'inicio') {
      ov.innerHTML = '<div style="padding:22px 48px"><div style="display:flex;align-items:center;gap:12px;margin-bottom:22px"><button class="btn bo" onclick="AvalEquipe.fechar()">‹ Voltar</button><b style="font-size:20px">👥 Avaliação de Equipe</b><span style="margin-left:auto">' + btnFechar + '</span></div>'
        + '<div style="display:flex;gap:18px;flex-wrap:wrap">' + card('⏱️', 'Timesheet', 'Início, pausa, volta e término por empresa; horas do mês por pessoa.', 'Timesheet.abrir()')
        + card('📝', 'Avaliações operacionais', 'Comentários positivos e negativos sobre cada pessoa da equipe, por empresa.', 'AvalEquipe.ir(\'aval\')')
        + card('📚', 'Avaliações teóricas', 'Provas de Auxiliar, Assistente e Analista (15 avaliações de cada), com correção e PDF.', 'AvalTeorica.abrir()') + '</div></div>';
      return;
    }
    if (!AE.lista) {
      ov.innerHTML = '<div style="padding:30px 48px;color:var(--slate)">⏳ Carregando…</div>';
      try { await carregarLista(); } catch (e) { ov.innerHTML = '<div style="padding:30px 48px;color:#dc2626">Erro: ' + E(e.message || e) + '</div>'; return; }
    }
    const L = AE.lista, ps = pessoas();
    let h = '<div style="padding:22px 48px"><div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:16px">'
      + '<button class="btn bo" onclick="' + (AE.eid ? 'AvalEquipe.empresa(\'\')' : AE.pessoa ? 'AvalEquipe.pessoa(' + J(AE.pessoa) + ')' : 'AvalEquipe.ir(\'inicio\')') + '">‹ Voltar</button><b style="font-size:20px">📝 Avaliações</b>'
      + (AE.pessoa ? '<span style="color:var(--slate)">›</span><b style="font-size:15px;cursor:pointer" onclick="AvalEquipe.empresa(\'\')">' + E(AE.pessoa) + '</b>' : '')
      + (AE.eid ? '<span style="color:var(--slate)">›</span><b style="font-size:15px">' + E(nomeEmp(AE.eid)) + '</b><span style="color:var(--slate)">›</span><b style="font-size:15px">' + E(mmaa(AE.mes)) + '</b>' : '')
      + '<span style="display:flex;gap:6px;align-items:center;margin-left:24px"><button class="btn bo bsm" onclick="AvalEquipe.mudarFech(-1)">‹</button><b style="font-size:14px;min-width:120px;text-align:center">Fechamento ' + E(mmaa(fech())) + '</b><button class="btn bo bsm" onclick="AvalEquipe.mudarFech(1)">›</button>'
      + (fech() !== fechAtual() ? '<button class="btn bsm" onclick="AvalEquipe.fechAtual()">Fechamento atual</button>' : '<span style="font-size:11.5px;color:var(--slate)">(atual)</span>') + '</span>'
      + '<span style="margin-left:auto">' + btnFechar + '</span></div>'
      + '<div style="display:flex;gap:22px;align-items:flex-start">';
    // coluna das pessoas
    h += '<div style="width:230px;flex-shrink:0;border:1px solid var(--border);border-radius:10px;overflow:hidden"><div style="padding:9px 12px;background:var(--ink2);color:#fff;font-weight:700;font-size:13px">Equipe</div>'
      + ps.map(p => '<div onclick="AvalEquipe.pessoa(' + J(p) + ')" style="cursor:pointer;padding:10px 12px;border-top:1px solid var(--border);display:flex;align-items:center;gap:8px;' + (p === AE.pessoa ? 'background:var(--teal-bg,#ccfbf1);font-weight:700' : '') + '"><span style="flex:1">' + E(p) + '</span>' + placar(L.filter(a => a.pessoa === p)) + '</div>').join('')
      + '</div><div style="flex:1;min-width:0">';
    if (!AE.pessoa) {
      h += '<div style="color:var(--slate);padding:6px 0 14px">Escolha uma pessoa da equipe para ver as empresas dela e avaliar.</div><b style="font-size:15px">Últimas avaliações</b><div style="margin-top:8px">' + itens(L.slice(0, 30), true, true) + '</div>';
    } else if (!AE.eid) {
      const ms = meses(), es = empsDe(AE.pessoa), bn = AE.busca.toLowerCase(), daP = L.filter(a => a.pessoa === AE.pessoa);
      h += '<div style="display:flex;gap:10px;align-items:center;margin-bottom:8px"><b style="font-size:15px">Empresas de ' + E(AE.pessoa) + '</b><span style="color:var(--slate);font-size:12.5px">(' + es.length + ' — responsável no fechamento ' + E(fech().slice(5) + '/' + fech().slice(0, 4)) + ')</span>'
        + '<input id="aeBusca" placeholder="🔎 Empresa" value="' + E(AE.busca) + '" oninput="AvalEquipe.buscar(this.value)" style="margin-left:auto;padding:5px 9px;border:1px solid var(--border);border-radius:6px;background:var(--white);color:var(--ink);font-size:13px;width:240px"></div>'
        + '<table style="width:100%;border-collapse:collapse;margin-bottom:22px"><thead><tr><th style="padding:7px 12px;text-align:left;font-size:12px;color:var(--slate)">Empresa</th>'
        + ms.map(f => '<th style="padding:7px 8px;text-align:center;font-size:12px;width:96px;' + (f === fech() ? 'color:var(--teal,#0f766e)' : 'color:var(--slate)') + '">' + MES3[+f.slice(5) - 1] + '/' + f.slice(2, 4) + '</th>').join('') + '</tr></thead><tbody id="aeEmps">'
        + es.map(e => '<tr data-n="' + E(String(e.nome || '').toLowerCase()) + '" style="border-bottom:1px solid var(--border);' + (bn && !String(e.nome || '').toLowerCase().includes(bn) ? 'display:none' : '') + '"><td style="padding:9px 12px;font-size:13px">' + E(e.nome || ('#' + e.eid)) + '</td>'
          + ms.map(f => { const a = daP.filter(x => String(x.empresa_eid) === String(e.eid) && x.fechamento === f); return '<td onclick="AvalEquipe.empresa(' + J(String(e.eid)) + ',' + J(f) + ')" title="Avaliar ' + E(mmaa(f)) + '" style="cursor:pointer;padding:6px 8px;text-align:center;border-left:1px solid var(--border);' + (f === fech() ? 'background:var(--bg)' : '') + '">' + (a.length ? placar(a) : '<span style="color:var(--slate);font-size:12px">＋</span>') + '</td>'; }).join('') + '</tr>').join('')
        + (es.length ? '' : '<tr><td style="padding:10px;color:var(--slate)">Nenhuma empresa com ' + E(AE.pessoa) + ' como responsável.</td></tr>')
        + '</tbody></table><b style="font-size:15px">Avaliações de ' + E(AE.pessoa) + '</b><div style="margin-top:8px">' + itens(daP, true, false) + '</div>';
    } else {
      const daEmp = L.filter(a => String(a.empresa_eid) === String(AE.eid)), dela = daEmp.filter(a => a.pessoa === AE.pessoa), outros = daEmp.filter(a => a.pessoa !== AE.pessoa);
      const tg = t => '<button type="button" onclick="AvalEquipe.tipo(\'' + t + '\')" style="padding:7px 16px;border-radius:8px;cursor:pointer;font-size:14px;font-weight:700;border:2px solid ' + FLAG[t].cor + ';' + (AE.tipo === t ? 'background:' + FLAG[t].cor + ';color:#fff' : 'background:var(--white);color:' + FLAG[t].cor) + '">' + FLAG[t].txt + '</button>';
      h += '<div style="border:1px solid var(--border);border-radius:10px;padding:16px;margin-bottom:20px"><div style="display:flex;gap:10px;align-items:center;margin-bottom:10px"><b style="font-size:15px">Nova avaliação de ' + E(AE.pessoa) + '</b><span style="color:var(--slate);font-size:13px">em ' + E(nomeEmp(AE.eid)) + ' — fechamento <b>' + E(mmaa(AE.mes)) + '</b></span></div>'
        + '<div style="display:flex;gap:10px;margin-bottom:10px">' + tg('positivo') + tg('negativo') + '</div>'
        + '<textarea id="aeTxt" rows="3" placeholder="Comentário" style="width:100%;box-sizing:border-box;padding:9px;border:1px solid var(--border);border-radius:8px;background:var(--white);color:var(--ink);font-size:14px;font-family:inherit"></textarea>'
        + '<div style="text-align:right;margin-top:8px"><button class="btn" onclick="AvalEquipe.salvar()">Salvar avaliação</button></div></div>'
        + '<b style="font-size:15px">Avaliações de ' + E(AE.pessoa) + ' nesta empresa</b><div style="margin-top:8px;margin-bottom:18px">' + itens(dela, false, false) + '</div>'
        + (outros.length ? '<b style="font-size:15px">Outras pessoas nesta empresa</b><div style="margin-top:8px">' + itens(outros, false, true) + '</div>' : '');
    }
    ov.innerHTML = h + '</div></div></div>';
  }
  function nomeEmp(eid) { const e = ((typeof S !== 'undefined' && S.emps && S.emps()) || []).find(x => String(x.eid) === String(eid)); return (e && e.nome) || ((AE.lista || []).find(a => String(a.empresa_eid) === String(eid)) || {}).empresa_nome || ('#' + eid); }
  function buscar(v) { AE.busca = v; const b = v.toLowerCase(); document.querySelectorAll('#aeEmps tr[data-n]').forEach(tr => { tr.style.display = !b || tr.dataset.n.includes(b) ? '' : 'none'; }); }
  async function salvar() {
    if (!ehAdmin()) { toast('Só o administrador pode avaliar.', 'err'); return; }
    const txt = ((document.getElementById('aeTxt') || {}).value || '').trim();
    if (!AE.tipo) { toast('Marque 👍 Positivo ou 👎 Negativo.', 'err'); return; }
    if (!txt) { toast('Escreva o comentário.', 'err'); return; }
    const { data, error } = await _supaClient.from('avaliacoes_equipe').insert({ autor: usuario(), pessoa: AE.pessoa, empresa_eid: String(AE.eid), empresa_nome: nomeEmp(AE.eid), fechamento: AE.mes || fech() || null, tipo: AE.tipo, comentario: txt }).select();
    if (error) { toast('Não consegui gravar: ' + error.message, 'err'); return; }
    if (!data || !data.length) { toast('O banco não confirmou a gravação.', 'err'); return; }
    toast('Avaliação salva ✓', 'ok'); AE.tipo = ''; AE.lista = null; desenhar();
  }
  root.AvalEquipe = {
    abrir, fechar, salvar, buscar,
    ir: t => { AE.tela = t; if (t === 'aval') { AE.lista = null; } desenhar(); },
    pessoa: p => { AE.pessoa = AE.pessoa === p ? '' : p; AE.eid = ''; AE.tipo = ''; AE.busca = ''; desenhar(); },
    empresa: (eid, mes) => { AE.eid = eid; AE.mes = mes || fech(); AE.tipo = ''; desenhar(); },
    mudarFech, fechAtual: () => { AE.fsel = ''; AE.eid = ''; desenhar(); },
    tipo: t => { const txt = (document.getElementById('aeTxt') || {}).value || ''; AE.tipo = AE.tipo === t ? '' : t; desenhar().then(() => { const el = document.getElementById('aeTxt'); if (el) el.value = txt; }); },
    _AE: AE
  };
})(window);
