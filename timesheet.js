// TIMESHEET (pedido do usuário 07/12/2026).
// Visão geral → coluna "Evolução" (Início | Pausa | Volta | Término) por empresa e mês de fechamento. Cada clique grava um evento
// (tabela timesheet_eventos: hora do servidor + usuário). Pausa e volta abrem, ao lado da empresa, uma lista de motivos padrão (opcional).
// Módulo Timesheet: só o Kleydson abre — uma linha por responsável e, ao clicar, o mês dia a dia (setas para trocar o mês).
(function (root) {
  const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const ROT = { inicio: 'Início', pausa: 'Pausa', volta: 'Volta', termino: 'Término' };
  const COR = { inicio: '#0f766e', pausa: '#d97706', volta: '#2563eb', termino: '#7c3aed' };
  const hm = d => new Date(d).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const dhm = d => new Date(d).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) + ' ' + hm(d);
  // registros antigos guardaram o e-mail: mostra só o 1º nome (matheus.cardoso@... → Matheus)
  const nomeCurto = u => { u = String(u || ''); if (u.indexOf('@') < 0) return u; const l = u.split('@')[0].split(/[._-]/)[0]; return l.charAt(0).toUpperCase() + l.slice(1).toLowerCase(); };
  const usuario = () => (typeof currentUser !== 'undefined' && currentUser && currentUser.nome) || '';
  const cache = {}, carregando = {};

  // ── Empresa do topo presa à atividade (pedido 09/12/2026) ──
  // Início ou Volta: a empresa fica selecionada no topo do site e travada (não dá para trocar nem limpar) até Pausa ou Término.
  // Guardado neste navegador (localStorage), com validade de 14 h para nunca ficar preso.
  const LK = 'jjr_ts_trava';
  function travada() {
    try { const o = JSON.parse(localStorage.getItem(LK) || 'null'); if (!o) return null; if (Date.now() - o.ts > 14 * 3600e3) { localStorage.removeItem(LK); return null; } return String(o.eid); } catch (e) { return null; }
  }
  function visualTrava() {
    const eid = travada(), lb = document.getElementById('gEmpLabel'), cl = document.getElementById('gEmpClear');
    if (!lb) return;
    if (eid) { if (cl) cl.style.display = 'none'; if (!/^🔒/.test(lb.textContent)) lb.textContent = '🔒 ' + lb.textContent; }
    else { lb.textContent = lb.textContent.replace(/^🔒\s*/, ''); if (cl && typeof _empresaGlobal !== 'undefined' && _empresaGlobal) cl.style.display = 'inline'; }
  }
  function travar(eid) {
    localStorage.removeItem(LK);
    if (typeof selecionarEmpresaGlobal === 'function') selecionarEmpresaGlobal(eid);
    localStorage.setItem(LK, JSON.stringify({ eid: String(eid), ts: Date.now() }));
    visualTrava();
  }
  function destravar(eid) { if (travada() === String(eid)) { localStorage.removeItem(LK); visualTrava(); toast('Atividade parada: já pode trocar a empresa do topo ou ver todas.', 'ok'); } }
  function avisoTrava() {
    const eid = travada(), emp = (S.emps() || []).find(e => String(e.eid) === String(eid)) || {};
    toast('Atividade em andamento em ' + (emp.nome || eid) + '. Faça Pausa ou Término para trocar de empresa.', 'err');
  }
  // O vínculo vale em QUALQUER navegador/computador do usuário (pedido do dono 10/12/2026): quem manda é o registro da Evolução no
  // banco, não só o navegador onde o botão foi clicado. Início/Volta sem Pausa/Término depois = empresa presa no topo.
  let sincronizando = false;
  async function sincTrava() {
    const eu = nomeCurto(usuario());
    if (!eu || sincronizando || !(S.emps() || []).length || !document.getElementById('gEmpLabel')) return;
    sincronizando = true;
    try {
      const desde = new Date(Date.now() - 14 * 3600e3).toISOString();
      const { data, error } = await _lancctbFetchTudo(() => _supaClient.from('timesheet_eventos').select('id,empresa_eid,fechamento,tipo,motivo,usuario,criado_em').gte('criado_em', desde).order('criado_em').order('id'));
      if (error) throw error;
      const ultimo = new Map();
      (data || []).forEach(e => ultimo.set(e.empresa_eid + '|' + e.fechamento, e));
      const ativa = [...ultimo.values()].filter(e => (e.tipo === 'inicio' || e.tipo === 'volta') && nomeCurto(e.usuario) === eu && !/^Início automático/.test(e.motivo || ''))
        .sort((a, b) => (a.criado_em < b.criado_em ? 1 : -1))[0];
      const atual = travada();
      if (!ativa) { if (atual) destravar(atual); return; }
      const eid = String(ativa.empresa_eid);
      if (atual !== eid || String(typeof _empresaGlobal !== 'undefined' ? _empresaGlobal : '') !== eid) travar(eid); else visualTrava();
    } catch (e) { console.warn('Timesheet: não conferi o vínculo da empresa', e); }
    finally { sincronizando = false; }
  }
  function restaurar() {
    let n = 0; const t = setInterval(() => {
      if (++n > 60) return clearInterval(t);
      if (!document.getElementById('gEmpLabel') || typeof S === 'undefined' || !(S.emps() || []).length || !usuario()) return;
      clearInterval(t);
      const eid = travada(); if (eid) { selecionarEmpresaGlobal(eid); visualTrava(); }
      sincTrava();
    }, 500);
    setInterval(() => { if (typeof S !== 'undefined' && document.visibilityState === 'visible') sincTrava(); }, 30000);
    document.addEventListener('visibilitychange', () => { if (typeof S !== 'undefined' && document.visibilityState === 'visible') sincTrava(); });
  }
  if (typeof document !== 'undefined') restaurar();

  // ── coluna da Visão geral ──
  const falhas = {};
  async function carregar(fech) {
    if (carregando[fech]) return; carregando[fech] = true;
    try {
      const { data, error } = await _lancctbFetchTudo(() => _supaClient.from('timesheet_eventos').select('id,empresa_eid,tipo,motivo,usuario,criado_em').eq('fechamento', fech).order('criado_em').order('id'));
      if (error) throw error;
      const m = {}; (data || []).forEach(e => (m[e.empresa_eid] = m[e.empresa_eid] || []).push(e)); cache[fech] = m;
      if (typeof renderEmpsTable === 'function') renderEmpsTable();
    } catch (e) { console.warn('Timesheet:', e); const n = (falhas[fech] = (falhas[fech] || 0) + 1); if (n <= 12) setTimeout(() => carregar(fech), 5000); /* banco lento: tenta de novo sozinho (09/12/2026) */ } finally { carregando[fech] = false; }
  }
  function estado(eid, fech) {
    const ev = ((cache[fech] || {})[String(eid)]) || [];
    const ult = t => [...ev].reverse().find(e => e.tipo === t);
    const ultimo = ev[ev.length - 1];
    return { ev, inicio: ult('inicio'), termino: ult('termino'), pausa: ult('pausa'), volta: ult('volta'), pausado: !!ultimo && ultimo.tipo === 'pausa' };
  }
  const info = (e, extra) => '<div style="font-size:10.5px;line-height:1.25;color:var(--slate)" title="' + E((e.usuario || '') + (e.motivo ? ' — ' + e.motivo : '')) + '">' + dhm(e.criado_em) + (extra ? '<br>' + E(nomeCurto(extra)) : '') + '</div>';
  const btn = (eid, fech, tipo, txt, tit) => '<button class="btn bo bsm" style="padding:1px 6px;font-size:11px" title="' + tit + '" onclick="event.stopPropagation();Timesheet.marcar(\'' + E(eid) + '\',\'' + E(fech) + '\',\'' + tipo + '\',this)">' + txt + '</button>';
  // motivos padrão (pedido do usuário 07/12/2026) — o motivo é opcional; registros antigos com texto livre continuam valendo
  const MOT_PAUSA = ['Dúvidas Técnicas', 'Final de Expediente', 'Almoço', 'Certificado Digital', 'Atendimento ao Cliente', 'Serviços Externos', 'Apoio ao DP', 'Apoio ao Fiscal', 'Apoio à Legalização', 'Aguardando Documentos', 'Aguardando Escrita Fiscal', 'Aguardando Folha de Pagamento', 'Pendências de automação'];
  const MOT_VOLTA = ['Dúvidas Técnicas Resolvidas', 'Início de Expediente', 'Escrita Fiscal Liberada', 'Folha Liberada', 'Retorno da automação'];
  const SUGERE_VOLTA = { 'Dúvidas Técnicas': 'Dúvidas Técnicas Resolvidas', 'Final de Expediente': 'Início de Expediente', 'Aguardando Escrita Fiscal': 'Escrita Fiscal Liberada', 'Aguardando Folha de Pagamento': 'Folha Liberada', 'Pendências de automação': 'Retorno da automação' };
  // lista de escolha ao lado da empresa (na própria linha). Resolve: texto do motivo, '' = sem motivo, null = cancelado
  function escolherMotivo(anchor, tipo, nomeEmp, opcoes, sugestao) {
    return new Promise(resolve => {
      const velho = document.getElementById('tsMotivoPop'); if (velho) velho.remove();
      const pop = document.createElement('div'); pop.id = 'tsMotivoPop';
      pop.style.cssText = 'position:fixed;z-index:9500;background:var(--white);color:var(--ink);border:1px solid var(--border);border-radius:8px;box-shadow:0 6px 24px rgba(0,0,0,.22);padding:8px;min-width:230px;font-size:12.5px';
      const cor = COR[tipo];
      const item = (v, txt, estilo) => '<button type="button" data-v="' + E(v) + '" style="display:block;width:100%;text-align:left;padding:5px 9px;margin:1px 0;border:1px solid transparent;border-radius:5px;background:none;color:var(--ink);cursor:pointer;font-size:12.5px;' + (estilo || '') + '" onmouseover="this.style.background=\'var(--bg)\'" onmouseout="this.style.background=\'' + (estilo && estilo.includes('background') ? '' : 'none') + '\'">' + txt + '</button>';
      const multi = tipo === 'pausa';
      const chk = o => '<label style="display:flex;align-items:center;gap:7px;padding:4px 9px;cursor:pointer;font-size:12.5px"><input type="checkbox" data-m="' + E(o) + '">' + E(o) + '</label>';
      pop.innerHTML = '<div style="font-weight:700;color:' + cor + ';margin:0 0 6px 2px">' + (tipo === 'pausa' ? '⏸ Motivo da pausa' : '▶ Motivo da volta') + ' <span style="color:var(--slate);font-weight:400">— ' + E(nomeEmp) + '</span></div>'
        + (multi ? '<div style="font-size:11px;color:var(--slate);margin:0 0 3px 2px">Pode marcar mais de um motivo</div>' + opcoes.map(chk).join('') + '<div style="text-align:right;margin-top:6px"><button type="button" data-ok="1" class="btn bp bsm" style="font-size:11px">Confirmar</button></div>' : opcoes.map(o => item(o, (o === sugestao ? '★ ' : '') + E(o), o === sugestao ? 'font-weight:700;border-color:' + cor : '')).join(''))
        + '<div style="border-top:1px solid var(--border);margin:6px 0 4px"></div>'
        + item('', '<i>Sem motivo</i>', 'color:var(--slate)')
        + '<div style="text-align:right;margin-top:4px"><button type="button" data-cancel="1" class="btn bo bsm" style="font-size:11px">Cancelar</button></div>';
      document.body.appendChild(pop);
      const r = anchor && anchor.getBoundingClientRect ? anchor.getBoundingClientRect() : { right: innerWidth / 2, left: innerWidth / 2, top: 100, bottom: 100 };
      const w = pop.offsetWidth, h = pop.offsetHeight;
      let x = r.right + 6; if (x + w > innerWidth - 8) x = Math.max(8, r.left - w - 6);
      let y = r.top - 8; if (y + h > innerHeight - 8) y = Math.max(8, innerHeight - h - 8);
      pop.style.left = x + 'px'; pop.style.top = y + 'px';
      const fechar = v => { pop.remove(); document.removeEventListener('mousedown', fora, true); document.removeEventListener('keydown', tecla, true); resolve(v); };
      const fora = ev => { if (!pop.contains(ev.target)) fechar(null); };
      const tecla = ev => { if (ev.key === 'Escape') fechar(null); };
      pop.addEventListener('click', ev => { ev.stopPropagation(); const b = ev.target.closest('button'); if (!b) return; if (b.dataset.cancel) fechar(null); else if (b.dataset.ok) fechar(Array.from(pop.querySelectorAll('input[data-m]:checked')).map(x => x.dataset.m).join(' + ')); else if (b.dataset.v != null) fechar(b.dataset.v); });
      setTimeout(() => { document.addEventListener('mousedown', fora, true); document.addEventListener('keydown', tecla, true); }, 0);
    });
  }
  // empresa com atividade em andamento neste fechamento (tem Início, não está pausada e não terminou) — a Visão geral pinta a linha (pedido do dono 09/12/2026)
  function emAndamento(eid, fech) {
    if (!cache[fech]) return false;
    const s = estado(eid, fech), fim = !!s.termino && (!s.inicio || s.termino.criado_em >= s.inicio.criado_em);
    return !!s.inicio && !s.pausado && !fim;
  }
  // empresa com atividade PAUSADA (a última marcação é uma pausa e não terminou): a Visão geral pinta de lilás
  function pausada(eid, fech) {
    if (!cache[fech]) return false;
    const s = estado(eid, fech), fim = !!s.termino && (!s.inicio || s.termino.criado_em >= s.inicio.criado_em);
    return !!s.inicio && s.pausado && !fim;
  }
  function cel(eid, fech, col) {
    const td = h => '<td onclick="event.stopPropagation()" style="text-align:center;padding:2px 1px;min-width:0;width:40px;font-size:10px">' + h + '</td>';
    if (!cache[fech]) { carregar(fech); return td(''); }
    const s = estado(eid, fech), fim = !!s.termino && (!s.inicio || s.termino.criado_em >= s.inicio.criado_em);
    if (col === 'inicio') return td(s.inicio ? info(s.inicio, s.inicio.usuario) : '<input type="checkbox" title="Marcar o início do fechamento" onclick="event.stopPropagation();this.checked=false;Timesheet.marcar(\'' + E(eid) + '\',\'' + E(fech) + '\',\'inicio\')">');
    if (col === 'pausa') {
      if (s.pausado) return td('<div style="color:#d97706;font-weight:700;font-size:11px">⏸ ' + E(s.pausa.motivo || '') + '</div>' + info(s.pausa));
      return td((s.inicio && !fim ? btn(eid, fech, 'pausa', '⏸', 'Pausar (escolha o motivo, opcional)') : '') + (s.pausa ? info(s.pausa, s.pausa.motivo) : ''));
    }
    if (col === 'volta') return td((s.pausado ? btn(eid, fech, 'volta', '▶', 'Voltar ao trabalho') : '') + (s.volta && !s.pausado ? info(s.volta, s.volta.motivo) : ''));
    return td(fim ? info(s.termino, s.termino.usuario) : (s.inicio && !s.pausado ? '<input type="checkbox" title="Marcar o término do fechamento" onclick="event.stopPropagation();this.checked=false;Timesheet.marcar(\'' + E(eid) + '\',\'' + E(fech) + '\',\'termino\')">' : ''));
  }
  // Balancete marcado como concluído na Visão geral → Término automático (se já houve Início e ainda não terminou)
  async function autoTermino(eid, fech) {
    try {
      if (!cache[fech]) { const { data } = await _lancctbFetchTudo(() => _supaClient.from('timesheet_eventos').select('id,empresa_eid,tipo,motivo,usuario,criado_em').eq('fechamento', fech).eq('empresa_eid', String(eid)).order('criado_em').order('id')); cache[fech] = cache[fech] || {}; cache[fech][String(eid)] = data || []; }
      const st = estado(eid, fech), fim = !!st.termino && (!st.inicio || st.termino.criado_em >= st.inicio.criado_em);
      if (!st.inicio || fim) return;
      const emp = (S.emps() || []).find(e => String(e.eid) === String(eid)) || {};
      const { error } = await _supaClient.from('timesheet_eventos').insert({ empresa_eid: String(eid), empresa_nome: emp.nome || null, fechamento: fech, tipo: 'termino', motivo: 'Balancete concluído', usuario: usuario() });
      if (error) { toast('Término automático não gravou: ' + error.message, 'err'); return; }
      toast('Término marcado (balancete concluído) ✓', 'ok'); delete cache[fech]; carregar(fech); destravar(eid);
    } catch (e) { console.warn('autoTermino', e); }
  }
  // Início de um mês (pedido 09/12/2026): os meses ANTERIORES da empresa cujo balancete ainda não foi concluído (nem "não se aplica")
  // também são iniciados, no mesmo instante — só se o mês ainda não tem nenhum registro no Timesheet e a empresa já existia nele.
  async function iniciarAnteriores(eid, fech, emp) {
    try {
      const ent = String(emp.entrada || '').slice(0, 7), fm = emp.fechMes || {};
      const meses = (S.meses() || []).filter(m => m < fech && (!ent || m >= ent) && !['ok', 'na'].includes((fm[m] || {}).balancete));
      if (!meses.length) return;
      const { data, error } = await _supaClient.from('timesheet_eventos').select('fechamento').eq('empresa_eid', String(eid)).in('fechamento', meses);
      if (error) throw error;
      const tem = new Set((data || []).map(x => x.fechamento));
      const novos = meses.filter(m => !tem.has(m)).map(m => ({ empresa_eid: String(eid), empresa_nome: emp.nome || null, fechamento: m, tipo: 'inicio', motivo: 'Início automático (mês seguinte iniciado)', usuario: usuario() }));
      if (!novos.length) return;
      const r = await _supaClient.from('timesheet_eventos').insert(novos);
      if (r.error) throw r.error;
      novos.forEach(x => delete cache[x.fechamento]);
      toast('Início também marcado em ' + novos.length + ' mês(es) anterior(es) sem balancete: ' + novos.map(x => x.fechamento.slice(5) + '/' + x.fechamento.slice(0, 4)).join(', '), 'ok');
    } catch (e) { console.warn('iniciarAnteriores', e); toast('Não consegui marcar o início dos meses anteriores: ' + (e.message || e), 'err'); }
  }
  // Pausa (pedido 09/12/2026): os meses anteriores que estão em andamento (têm Início, sem Término e não estão pausados) também pausam, com o mesmo motivo.
  async function pausarAnteriores(eid, fech, emp, motivo) {
    try {
      const ent = String(emp.entrada || '').slice(0, 7), fm = emp.fechMes || {};
      const meses = (S.meses() || []).filter(m => m < fech && (!ent || m >= ent) && !['ok', 'na'].includes((fm[m] || {}).balancete));
      if (!meses.length) return;
      const { data, error } = await _lancctbFetchTudo(() => _supaClient.from('timesheet_eventos').select('id,fechamento,tipo,criado_em').eq('empresa_eid', String(eid)).in('fechamento', meses).order('criado_em').order('id'));
      if (error) throw error;
      const por = {}; (data || []).forEach(x => (por[x.fechamento] = por[x.fechamento] || []).push(x));
      const alvo = meses.filter(m => { const ev = por[m] || [], u = ev[ev.length - 1]; return u && (u.tipo === 'inicio' || u.tipo === 'volta'); });
      if (!alvo.length) return;
      const novos = alvo.map(m => ({ empresa_eid: String(eid), empresa_nome: emp.nome || null, fechamento: m, tipo: 'pausa', motivo, usuario: usuario() }));
      const r = await _supaClient.from('timesheet_eventos').insert(novos);
      if (r.error) throw r.error;
      novos.forEach(x => delete cache[x.fechamento]);
      toast('Pausa também marcada em ' + novos.length + ' mês(es) anterior(es): ' + novos.map(x => x.fechamento.slice(5) + '/' + x.fechamento.slice(0, 4)).join(', '), 'ok');
    } catch (e) { console.warn('pausarAnteriores', e); toast('Não consegui pausar os meses anteriores: ' + (e.message || e), 'err'); }
  }
  async function voltarAnteriores(eid, fech, emp, motivo) {
    try {
      const ent = String(emp.entrada || '').slice(0, 7), fm = emp.fechMes || {};
      const meses = (S.meses() || []).filter(m => m < fech && (!ent || m >= ent) && !['ok', 'na'].includes((fm[m] || {}).balancete));
      if (!meses.length) return;
      const { data, error } = await _lancctbFetchTudo(() => _supaClient.from('timesheet_eventos').select('id,fechamento,tipo,criado_em').eq('empresa_eid', String(eid)).in('fechamento', meses).order('criado_em').order('id'));
      if (error) throw error;
      const por = {}; (data || []).forEach(x => (por[x.fechamento] = por[x.fechamento] || []).push(x));
      const alvo = meses.filter(m => { const ev = por[m] || [], u = ev[ev.length - 1]; return u && u.tipo === 'pausa'; });
      if (!alvo.length) return;
      const novos = alvo.map(m => ({ empresa_eid: String(eid), empresa_nome: emp.nome || null, fechamento: m, tipo: 'volta', motivo, usuario: usuario() }));
      const r = await _supaClient.from('timesheet_eventos').insert(novos);
      if (r.error) throw r.error;
      novos.forEach(x => delete cache[x.fechamento]);
      toast('Volta também marcada em ' + novos.length + ' mês(es) anterior(es): ' + novos.map(x => x.fechamento.slice(5) + '/' + x.fechamento.slice(0, 4)).join(', '), 'ok');
    } catch (e) { console.warn('voltarAnteriores', e); toast('Não consegui retomar os meses anteriores: ' + (e.message || e), 'err'); }
  }
  async function marcar(eid, fech, tipo, anchor) {
    const emp = (S.emps() || []).find(e => String(e.eid) === String(eid)) || {};
    if (tipo === 'pausa') {
      const ev = estado(eid, fech).ev, dono = [...ev].reverse().find(e => e.tipo === 'inicio' || e.tipo === 'volta'), eu = nomeCurto(usuario());
      if (dono && nomeCurto(dono.usuario) !== eu) {
        const quem = nomeCurto(dono.usuario) || 'outra pessoa';
        if (typeof _ehKleydson !== 'function' || !_ehKleydson(currentUser)) { toast('Só ' + quem + ' pode pausar esta atividade: foi ' + quem + ' quem deu o início.', 'err'); return; }
        if (!confirm('Esta atividade (' + (emp.nome || eid) + ') foi iniciada por ' + quem + ' em ' + dhm(dono.criado_em) + '.\n\nQuer pausar mesmo assim?')) return;
      }
    }
    let motivo = null;
    if (tipo === 'pausa' || tipo === 'volta') {
      const p = estado(eid, fech).pausa, sug = tipo === 'volta' && p ? (String(p.motivo || '').split(' + ').map(x => SUGERE_VOLTA[x]).find(Boolean) || null) : null;
      const esc = await escolherMotivo(anchor, tipo, emp.nome || eid, tipo === 'pausa' ? MOT_PAUSA : MOT_VOLTA, sug);
      if (esc == null) return;
      motivo = esc.trim() || null;
    } else if (!confirm(ROT[tipo] + ' do fechamento ' + fech.slice(5) + '/' + fech.slice(0, 4) + ' de ' + (emp.nome || eid) + ' agora?')) return;
    const { error } = await _supaClient.from('timesheet_eventos').insert({ empresa_eid: String(eid), empresa_nome: emp.nome || null, fechamento: fech, tipo, motivo, usuario: usuario() });
    if (error) { toast('Não consegui gravar: ' + error.message, 'err'); return; }
    toast(ROT[tipo] + ' registrado ✓', 'ok'); delete cache[fech]; carregar(fech);
    if (tipo === 'inicio') await iniciarAnteriores(eid, fech, emp);
    else if (tipo === 'pausa') await pausarAnteriores(eid, fech, emp, motivo);
    else if (tipo === 'volta') await voltarAnteriores(eid, fech, emp, motivo);
    if (tipo === 'inicio' || tipo === 'volta') travar(eid); else destravar(eid);
  }

  // 15/12/2026: ao processar uma empresa pela Automação Total (“Processar por empresa”), a Evolução já começa sozinha: Início se ainda não começou; Volta se estava pausada;
  // se já está em andamento, não faz nada; se já tem Término, deixa como está (nunca marca Término). Sem a pergunta de confirmação.
  // 17/12/2026: opts.solto = true (processamento feito pelo Claude/script, não por ele): registra Início/Volta na Evolução mas NÃO trava a empresa no topo
  // (motivo começa com "Início automático", que o sincTrava ignora) — ele precisa ficar livre para olhar outras empresas.
  async function iniciarAuto(eid, fech, opts) {
    const solto = !!(opts && opts.solto);
    try {
      if (!cache[fech]) await carregar(fech);
      const emp = (S.emps() || []).find(e => String(e.eid) === String(eid)) || {};
      const st = estado(eid, fech), fim = !!st.termino && (!st.inicio || st.termino.criado_em >= st.inicio.criado_em);
      if (fim) { toast('A Evolução desta empresa já tem Término em ' + fech.slice(5) + '/' + fech.slice(0, 4) + ' — não mexi.', 'sub'); return 'termino'; }
      if (st.inicio && !st.pausado) { if (!solto) travar(eid); return 'andamento'; }
      const tipo = st.pausado ? 'volta' : 'inicio';
      const motivo = solto ? 'Início automático (' + (tipo === 'volta' ? 'retorno da automação' : 'processamento') + ')' : (tipo === 'volta' ? 'Retorno da automação' : null);
      const { error } = await _supaClient.from('timesheet_eventos').insert({ empresa_eid: String(eid), empresa_nome: emp.nome || null, fechamento: fech, tipo, motivo, usuario: usuario() });
      if (error) { toast('Não consegui iniciar a Evolução: ' + error.message, 'err'); return 'erro'; }
      toast((tipo === 'volta' ? 'Volta' : 'Início') + ' registrado na Evolução ✓', 'ok'); delete cache[fech]; await carregar(fech);
      if (tipo === 'inicio') await iniciarAnteriores(eid, fech, emp); else await voltarAnteriores(eid, fech, emp, solto ? 'Início automático (retorno da automação)' : 'Retorno da automação');
      if (!solto) travar(eid); return tipo;
    } catch (e) { console.warn('iniciarAuto', e); return 'erro'; }
  }

  // ── módulo Timesheet (só Kleydson) ──
  const ST = { pessoa: '', ym: '', abertos: {}, fR: '', fD: '' };
  function abrir() {
    if (typeof _ehKleydson !== 'function' || !_ehKleydson(currentUser)) { toast('O Timesheet é de acesso restrito.', 'err'); return; }
    if (!ST.ym) { const d = new Date(); ST.ym = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); }
    let ov = document.getElementById('tsModal');
    if (!ov) { ov = document.createElement('div'); ov.id = 'tsModal'; ov.style.cssText = 'position:fixed;inset:0;background:var(--white);color:var(--ink);z-index:9000;overflow:auto'; document.body.appendChild(ov); }
    ov.innerHTML = '<div style="padding:22px 48px" id="tsBox"><div style="padding:30px;color:var(--slate)">⏳ Carregando…</div></div>';
    desenhar();
  }
  function mudarMes(n) { let [y, m] = ST.ym.split('-').map(Number); m += n; if (m < 1) { m = 12; y--; } if (m > 12) { m = 1; y++; } ST.ym = y + '-' + String(m).padStart(2, '0'); ST.abertos = {}; desenhar(); }
  // tempo trabalhado: de início/volta até pausa/término, por empresa
  function tempoMin(ev) {
    let ms = 0; const ab = {};
    ev.forEach(e => { const k = e.empresa_eid + '|' + e.fechamento, t = new Date(e.criado_em).getTime(); if (e.tipo === 'inicio' || e.tipo === 'volta') ab[k] = t; else if (ab[k] != null) { ms += t - ab[k]; ab[k] = null; } });
    return Math.round(ms / 60000);
  }
  const fmtH = (min, sinal) => { const a = Math.abs(Math.round(min)); return (sinal ? (min < 0 ? '−' : min > 0 ? '+' : '') : (min < 0 ? '−' : '')) + Math.floor(a / 60) + 'h' + String(a % 60).padStart(2, '0'); };
  const tempo = ev => fmtH(tempoMin(ev));

  // ── jornada esperada (07/12/2026): tabela timesheet_jornada, uma linha por vigência (vale de vigencia_inicio até a próxima) ──
  // fim de semana e feriado (mesma fonte do calendário dos Lembretes: _calFeriados) = 0h
  const SEMANA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  const JOR_PADRAO = [{ vigencia_inicio: '2000-01-01', horarios: { 0: null, 1: ['08:00', '18:00'], 2: ['08:00', '18:00'], 3: ['08:00', '18:00'], 4: ['08:00', '18:00'], 5: ['08:00', '17:00'], 6: null }, almoco_min: 0 }];
  let JOR = null;
  async function carregarJornada() {
    try { const { data, error } = await _supaClient.from('timesheet_jornada').select('*').order('vigencia_inicio'); if (error) throw error; JOR = data && data.length ? data : JOR_PADRAO; }
    catch (e) { console.warn('Timesheet jornada:', e); JOR = JOR_PADRAO; }
  }
  const ymd = dt => dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0');
  const hm2min = s => { const [h, mi] = String(s).split(':').map(Number); return h * 60 + (mi || 0); };
  function feriadoNome(dt) {
    const s = ymd(dt), a = dt.getFullYear();
    if (typeof _calFeriados !== 'function' || !_calFeriados(a).has(s)) return null;
    const fixos = { '01-01': 'Confraternização Universal', '04-21': 'Tiradentes', '05-01': 'Dia do Trabalho', '09-07': 'Independência', '10-12': 'N. Sra. Aparecida', '11-02': 'Finados', '11-15': 'Proclamação da República', '11-20': 'Consciência Negra', '12-25': 'Natal' };
    if (fixos[s.slice(5)]) return fixos[s.slice(5)];
    if (typeof _calPascoa === 'function') {
      const p = _calPascoa(a), d = n => { const x = new Date(p); x.setDate(x.getDate() + n); return ymd(x); };
      const mv = { [d(-48)]: 'Carnaval', [d(-47)]: 'Carnaval', [d(-2)]: 'Sexta-feira Santa', [d(60)]: 'Corpus Christi' };
      if (mv[s]) return mv[s];
    }
    return 'Feriado';
  }
  // {min, ini, fim (minutos do dia), folga: 'Feriado — X' | 'Final de semana' | null}
  // Férias individuais (comunicado de 14/10/2026 — férias coletivas). Período = dias fora; o retorno é o dia seguinte ao fim.
  const FERIAS = [
    { nomes: ['maciel', 'matheus'], ini: '2026-12-21', fim: '2027-01-05' },
    { nomes: ['lucas', 'felipe', 'isabel', 'vivian'], ini: '2026-12-21', fim: '2027-01-03' },
    { nomes: ['mariana'], ini: '2026-12-18', fim: '2027-01-03' },
  ];
  const semAc = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  function emFerias(pessoa, s) {
    const n = semAc(pessoa).split(/\s+/)[0]; if (!n) return false;
    return FERIAS.some(f => f.nomes.includes(n) && s >= f.ini && s <= f.fim);
  }
  function jornadaDia(dt) {
    const wd = dt.getDay(), fer = feriadoNome(dt);
    if (emFerias(ST.pessoa, ymd(dt))) return { min: 0, folga: 'Férias' };
    if (fer) return { min: 0, folga: fer === 'Feriado' ? 'Feriado' : 'Feriado — ' + fer };
    if (wd === 0 || wd === 6) return { min: 0, folga: 'Final de semana' };
    const s = ymd(dt), lista = JOR || JOR_PADRAO; let v = null;
    lista.forEach(j => { if (String(j.vigencia_inicio).slice(0, 10) <= s) v = j; });
    const hr = v && v.horarios && v.horarios[wd];
    if (!hr) return { min: 0, folga: null };
    const ini = hm2min(hr[0]), fim = hm2min(hr[1]);
    return { min: Math.max(0, fim - ini - (Number(v.almoco_min) || 0)), ini, fim, almoco: Number(v.almoco_min) || 0, folga: null };
  }
  // pausas COM motivo dentro do expediente do dia (da pausa até a volta/término/início seguinte da mesma empresa; sem retorno no dia = até o fim do expediente)
  function pausaJustMin(doDia, dt, J) {
    if (!J.min) return 0;
    const base = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate()).getTime(), jI = base + J.ini * 60000, jF = base + J.fim * 60000;
    let ms = 0;
    doDia.forEach((e, i) => {
      if (e.tipo !== 'pausa' || !e.motivo) return;
      const k = e.empresa_eid + '|' + e.fechamento, prox = doDia.slice(i + 1).find(x => x.empresa_eid + '|' + x.fechamento === k && x.tipo !== 'pausa');
      const a = Math.max(new Date(e.criado_em).getTime(), jI), b = Math.min(prox ? new Date(prox.criado_em).getTime() : jF, jF);
      if (b > a) ms += b - a;
    });
    return Math.round(ms / 60000);
  }
  // esperado até agora (hoje conta só até a hora atual; dias futuros não entram no "sem justificativa")
  function esperadoAteAgora(dt, J) {
    const hoje = new Date(), d0 = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate());
    if (d0 > hoje) return 0;
    if (!mesmoDia(hoje, dt) || !J.min) return J.min;
    const agora = hoje.getHours() * 60 + hoje.getMinutes(), dec = Math.max(0, Math.min(agora, J.fim) - J.ini);
    return Math.max(0, Math.min(J.min, dec - (agora >= J.fim ? J.almoco : 0)));
  }
  function resumoDia(doDia, dt) {
    const J = jornadaDia(dt), uso = tempoMin(doDia), just = pausaJustMin(doDia, dt, J);
    return { J, esp: J.min, uso, saldo: J.min - uso, semJust: Math.max(0, esperadoAteAgora(dt, J) - uso - just) };
  }
  const mesmoDia = (a, d) => { const x = new Date(a); return x.getFullYear() === d.getFullYear() && x.getMonth() === d.getMonth() && x.getDate() === d.getDate(); };
  function filtrar() {
    const r = (document.getElementById('tsFR') || {}).value || '', d = (document.getElementById('tsFD') || {}).value || '';
    ST.fR = r; ST.fD = d; const rn = r.toLowerCase();
    document.querySelectorAll('#tsLista tr[data-p]').forEach(tr => {
      const ok = (!rn || tr.dataset.p.toLowerCase().includes(rn)) && (!d || (d === 'com' ? +tr.dataset.d > 0 : +tr.dataset.d === 0));
      tr.style.display = ok ? '' : 'none';
    });
  }
  async function desenhar() {
    const box = document.getElementById('tsBox'); if (!box) return;
    const [y, m] = ST.ym.split('-').map(Number), ini = new Date(y, m - 1, 1), fim = new Date(y, m, 1), ant = new Date(y, m - 3, 1);
    // busca 2 meses antes também, para mostrar quando começou uma empresa terminada neste mês
    const { data, error } = await _lancctbFetchTudo(() => _supaClient.from('timesheet_eventos').select('*').gte('criado_em', ant.toISOString()).lt('criado_em', fim.toISOString()).order('criado_em').order('id'));
    if (error) { box.innerHTML = '<div style="color:#dc2626">Erro: ' + E(error.message) + '</div>'; return; }
    if (!JOR) await carregarJornada();
    const todos = data || [], ev = todos.filter(e => new Date(e.criado_em) >= ini);
    ST.dados = { todos, ev, y, m };
    const pessoas = [...new Set([...(typeof getResps === 'function' ? getResps() : []), ...ev.map(e => e.usuario).filter(Boolean)])];
    let h = '<div style="display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin-bottom:16px">' + (ST.pessoa ? '<button class="btn bo" onclick="Timesheet.pessoa(\'\')">‹ Voltar</button>' : '<button class="btn bo" onclick="document.getElementById(\'tsModal\').remove()">‹ Voltar</button>') + '<b style="font-size:20px;white-space:nowrap">⏱ Timesheet</b>'
      + '<button class="btn bo" onclick="Timesheet.mes(-1)">‹</button><b style="min-width:160px;text-align:center;font-size:15px">' + MESES[m - 1] + ' de ' + y + '</b><button class="btn bo" onclick="Timesheet.mes(1)">›</button>'
      + (ST.pessoa ? '<button class="btn bo" onclick="Timesheet.pessoa(\'\')">← Todos</button><b style="font-size:15px">' + E(ST.pessoa) + '</b>' : '')
      + (ST.pessoa ? '<button class="btn bo" onclick="Timesheet.tudo(1)">Expandir tudo</button><button class="btn bo" onclick="Timesheet.tudo(0)">Recolher tudo</button><span id="tsResumo" style="display:flex;gap:8px;white-space:nowrap"></span>' : '')
      + '<span style="margin-left:auto;display:flex;gap:8px"><button class="btn bo" onclick="Timesheet.jornada()" title="Horário esperado por dia da semana, com data de início de vigência">⚙ Jornada</button><button class="btn bo" onclick="Timesheet.excel()">Excel</button><button class="btn bo" onclick="Timesheet.pdf()">PDF</button><button class="btn bo" onclick="document.getElementById(\'tsModal\').remove()">✕ Fechar</button></span></div>';
    const th = (t, x) => '<th style="padding:10px 14px;text-align:left;background:var(--ink2);color:#fff;font-size:13px;position:sticky;top:0' + (x || '') + '">' + t + '</th>';
    const td = 'padding:11px 14px;font-size:14px';
    if (!ST.pessoa) {
      const inp = 'width:100%;padding:5px 8px;font-size:13px;border:1px solid var(--border);border-radius:6px;background:var(--white);color:var(--ink)';
      h += '<table id="tsLista" style="width:100%;max-width:1200px;border-collapse:collapse"><thead><tr>' + th('Responsável') + th('Dias com registro') + th('Tempo trabalhado no mês') + '</tr>'
        + '<tr><th style="padding:6px 14px"><input id="tsFR" placeholder="🔎 Responsável" value="' + E(ST.fR) + '" oninput="Timesheet.filtrar()" style="' + inp + '"></th>'
        + '<th style="padding:6px 14px"><select id="tsFD" onchange="Timesheet.filtrar()" style="' + inp + '"><option value="">Todos</option><option value="com"' + (ST.fD === 'com' ? ' selected' : '') + '>Com registro</option><option value="sem"' + (ST.fD === 'sem' ? ' selected' : '') + '>Sem registro</option></select></th><th></th></tr></thead><tbody>'
        + pessoas.map(p => { const ep = ev.filter(e => e.usuario === p), nd = new Set(ep.map(e => new Date(e.criado_em).getDate())).size; return '<tr data-p="' + E(p) + '" data-d="' + nd + '" style="border-bottom:1px solid var(--border);cursor:pointer" onclick="Timesheet.pessoa(' + JSON.stringify(p).replace(/"/g, '&quot;') + ')"><td style="' + td + ';font-weight:700">' + E(p) + '</td><td style="' + td + '">' + nd + '</td><td style="' + td + '">' + (ep.length ? tempo(ep) : '—') + '</td></tr>'; }).join('')
        + '</tbody></table>';
      box.innerHTML = h; box.firstElementChild.insertAdjacentHTML('afterend', barraDesfazer()); filtrar(); return;
    }
    const tp = todos.filter(e => e.usuario === ST.pessoa), ep = ev.filter(e => e.usuario === ST.pessoa), dias = new Date(y, m, 0).getDate(), sem = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
    const admin = typeof _ehKleydson === 'function' && _ehKleydson(currentUser);
    const marca = (e, cor) => '<span style="white-space:nowrap"><b style="color:' + cor + '">' + dhm(e.criado_em) + '</b>' + (e.motivo ? ' <i style="color:var(--slate)">' + E(e.motivo) + '</i>' : '') + (admin ? ' <button title="Apagar só esta marcação (administrador)" onclick="event.stopPropagation();Timesheet.apagar(' + e.id + ')" style="background:none;border:none;cursor:pointer;color:var(--slate);font-size:11px">🗑</button>' : '') + '</span>';
    const lista = (arr, cor) => arr.length ? arr.map(e => marca(e, cor)).join('<br>') : '<span style="color:var(--slate)">—</span>';
    h += '<table style="width:100%;border-collapse:collapse"><thead><tr>' + th('Dia', ';width:120px') + th('Empresa') + th('Tempo', ';width:100px') + th('Horas do dia', ';width:110px') + th('Horas utilizadas', ';width:130px') + th('Saldo', ';width:100px') + '</tr></thead><tbody>';
    const tot = { esp: 0, uso: 0, semJust: 0 };
    for (let d = 1; d <= dias; d++) {
      const dt = new Date(y, m - 1, d), doDia = ep.filter(e => mesmoDia(e.criado_em, dt)), R = resumoDia(doDia, dt);
      tot.esp += R.esp; tot.uso += R.uso; tot.semJust += R.semJust;
      const folga = R.J.folga ? '<span style="display:inline-block;padding:1px 8px;border-radius:10px;font-size:12px;font-weight:600;' + (R.J.folga === 'Final de semana' ? 'background:#e2e8f0;color:#475569' : R.J.folga === 'Férias' ? 'background:#bbf7d0;color:#166534' : 'background:#fde68a;color:#92400e') + '">' + E(R.J.folga) + '</span>' : '';
      const chaves = [...new Set(doDia.map(e => e.empresa_eid + '|' + e.fechamento))];
      const nomes = chaves.map(k => { const e = doDia.find(x => x.empresa_eid + '|' + x.fechamento === k); return E(e.empresa_nome || ('#' + e.empresa_eid)); });
      const aberto = !!ST.abertos[d] && chaves.length;
      h += '<tr style="border-bottom:1px solid var(--border);' + (chaves.length ? 'cursor:pointer;' : '') + (R.J.folga ? 'background:var(--bg)' : '') + '"' + (chaves.length ? ' onclick="Timesheet.dia(' + d + ')"' : '') + '>'
        + '<td style="' + td + ';white-space:nowrap;font-weight:700">' + (chaves.length ? (aberto ? '▾ ' : '▸ ') : '&nbsp;&nbsp; ') + String(d).padStart(2, '0') + ' <span style="color:var(--slate);font-weight:400">' + sem[dt.getDay()] + '</span></td>'
        + '<td style="' + td + '">' + (chaves.length ? (folga ? folga + ' ' : '') + chaves.length + (chaves.length > 1 ? ' empresas' : ' empresa') + ' <span style="color:var(--slate)">— ' + nomes.join(', ') + '</span>' : (folga || '<span style="color:var(--slate)">—</span>')) + '</td>'
        + '<td style="' + td + ';white-space:nowrap">' + (doDia.length ? tempo(doDia) : '') + '</td>'
        + '<td style="' + td + ';white-space:nowrap">' + (R.esp ? fmtH(R.esp) : '<span style="color:var(--slate)">0h00</span>') + '</td>'
        + '<td style="' + td + ';white-space:nowrap">' + (R.uso ? fmtH(R.uso) : '<span style="color:var(--slate)">0h00</span>') + '</td>'
        + '<td style="' + td + ';white-space:nowrap;font-weight:600;color:' + (R.saldo < 0 ? '#dc2626' : R.saldo > 0 ? '#0f766e' : 'var(--slate)') + '">' + (R.esp || R.uso ? fmtH(R.saldo, 1) : '') + '</td></tr>';
      if (aberto) {
        const sub = 'padding:8px 12px;font-size:13px;vertical-align:top;border-bottom:1px solid var(--border)';
        const sth = t => '<th style="padding:7px 12px;text-align:left;font-size:12px;color:var(--slate);border-bottom:1px solid var(--border)">' + t + '</th>';
        h += '<tr><td></td><td colspan="5" style="padding:4px 0 14px"><table style="width:100%;border-collapse:collapse;background:var(--bg);border-radius:8px"><thead><tr>' + sth('Empresa') + sth('Início') + sth('Pausa') + sth('Volta') + sth('Término') + (admin ? sth('') : '') + '</tr></thead><tbody>'
          + chaves.map(k => {
            // resumo da empresa até o fim deste dia (o início pode ter sido em outro dia ou no mês anterior)
            const fimDia = new Date(y, m - 1, d + 1), ee = tp.filter(e => e.empresa_eid + '|' + e.fechamento === k && new Date(e.criado_em) < fimDia), e0 = ee[0];
            const f = e0.fechamento;
            return '<tr><td style="' + sub + ';font-weight:600">' + E(e0.empresa_nome || ('#' + e0.empresa_eid)) + ' <span style="color:var(--slate);font-weight:400;font-size:11.5px">(fechamento ' + E(f.slice(5) + '/' + f.slice(0, 4)) + ')</span></td>'
              + '<td style="' + sub + '">' + lista(ee.filter(e => e.tipo === 'inicio'), COR.inicio) + '</td>'
              + '<td style="' + sub + '">' + lista(ee.filter(e => e.tipo === 'pausa'), COR.pausa) + '</td>'
              + '<td style="' + sub + '">' + lista(ee.filter(e => e.tipo === 'volta'), COR.volta) + '</td>'
              + '<td style="' + sub + '">' + lista(ee.filter(e => e.tipo === 'termino'), COR.termino) + '</td>'
              + (admin ? '<td style="' + sub + ';text-align:right"><button class="btn bo bsm" style="color:#dc2626;font-size:11px;padding:2px 8px" title="Apagar todas as marcações desta empresa (administrador)" onclick="event.stopPropagation();Timesheet.apagarLinha(\'' + E(e0.empresa_eid) + '\',\'' + E(f) + '\')">🗑 Apagar linha</button></td>' : '') + '</tr>';
          }).join('') + '</tbody></table></td></tr>';
      }
    }
    box.innerHTML = h + '</tbody></table>'; box.firstElementChild.insertAdjacentHTML('afterend', barraDesfazer());
    ST.tot = tot;
    const chip = (rot, v, cor, tit) => '<span title="' + tit + '" style="display:inline-block;white-space:nowrap;padding:5px 12px;border-radius:8px;background:var(--bg);border:1px solid var(--border);font-size:13px">' + rot + ' <b style="color:' + cor + '">' + fmtH(v) + '</b></span>';
    const rs = document.getElementById('tsResumo');
    if (rs) rs.innerHTML = chip('Horas do mês:', tot.esp, 'var(--ink)', 'Jornada esperada no mês (fim de semana e feriado = 0h)')
      + chip('Utilizadas:', tot.uso, '#2563eb', 'Tempo registrado nas empresas (início/volta até pausa/término)')
      + chip('Sem justificativa:', tot.semJust, tot.semJust ? '#dc2626' : '#0f766e', 'Horas esperadas até agora sem registro de empresa nem pausa com motivo');
  }
  // linhas para Excel/PDF (o que está na tela: lista de responsáveis ou o mês de uma pessoa, dia × empresa)
  function linhasExport() {
    const D = ST.dados; if (!D) return null;
    const { todos, ev, y, m } = D, txt = arr => arr.map(e => dhm(e.criado_em) + (e.motivo ? ' (' + e.motivo + ')' : '')).join(' | ');
    if (!ST.pessoa) {
      const pes = [...new Set([...(typeof getResps === 'function' ? getResps() : []), ...ev.map(e => e.usuario).filter(Boolean)])].filter(p => (!ST.fR || p.toLowerCase().includes(ST.fR.toLowerCase())));
      const rows = pes.map(p => { const ep = ev.filter(e => e.usuario === p), nd = new Set(ep.map(e => new Date(e.criado_em).getDate())).size; return [p, nd, ep.length ? tempo(ep) : '']; })
        .filter(r => !ST.fD || (ST.fD === 'com' ? r[1] > 0 : r[1] === 0));
      return { tit: 'Timesheet - ' + MESES[m - 1] + ' de ' + y, cab: ['Responsável', 'Dias com registro', 'Tempo trabalhado no mês'], rows };
    }
    const tp = todos.filter(e => e.usuario === ST.pessoa), ep = ev.filter(e => e.usuario === ST.pessoa), rows = [], dias = new Date(y, m, 0).getDate();
    for (let d = 1; d <= dias; d++) {
      const dt = new Date(y, m - 1, d), doDia = ep.filter(e => mesmoDia(e.criado_em, dt)), fimDia = new Date(y, m - 1, d + 1), R = resumoDia(doDia, dt);
      const dia = String(d).padStart(2, '0') + '/' + String(m).padStart(2, '0') + '/' + y, horas = [fmtH(R.esp), fmtH(R.uso), R.esp || R.uso ? fmtH(R.saldo, 1) : ''];
      const chs = [...new Set(doDia.map(e => e.empresa_eid + '|' + e.fechamento))];
      if (!chs.length) { rows.push([dia, R.J.folga || '—', '', '', '', '', '', '', ...horas]); continue; }
      chs.forEach((k, i) => {
        const ee = tp.filter(e => e.empresa_eid + '|' + e.fechamento === k && new Date(e.criado_em) < fimDia), e0 = ee[0];
        rows.push([dia, (i === 0 && R.J.folga ? '[' + R.J.folga + '] ' : '') + (e0.empresa_nome || ('#' + e0.empresa_eid)), e0.fechamento.slice(5) + '/' + e0.fechamento.slice(0, 4),
          txt(ee.filter(e => e.tipo === 'inicio')), txt(ee.filter(e => e.tipo === 'pausa')), txt(ee.filter(e => e.tipo === 'volta')), txt(ee.filter(e => e.tipo === 'termino')), i === 0 ? tempo(doDia) : '', ...(i === 0 ? horas : ['', '', ''])]);
      });
    }
    const T = ST.tot || { esp: 0, uso: 0, semJust: 0 };
    rows.push(['TOTAL', 'Horas do mês ' + fmtH(T.esp) + ' · Utilizadas ' + fmtH(T.uso) + ' · Sem justificativa ' + fmtH(T.semJust), '', '', '', '', '', '', fmtH(T.esp), fmtH(T.uso), fmtH(T.esp - T.uso, 1)]);
    return { tit: 'Timesheet - ' + ST.pessoa + ' - ' + MESES[m - 1] + ' de ' + y, cab: ['Dia', 'Empresa', 'Fechamento', 'Início', 'Pausa', 'Volta', 'Término', 'Tempo do dia', 'Horas do dia', 'Horas utilizadas', 'Saldo'], rows };
  }
  function excel() {
    const L = linhasExport(); if (!L) return; if (typeof XLSX === 'undefined') { toast('Biblioteca do Excel não carregada.', 'err'); return; }
    const wb = XLSX.utils.book_new(), ws = XLSX.utils.aoa_to_sheet([[L.tit], [], L.cab, ...L.rows]);
    ws['!cols'] = L.cab.map((c, i) => ({ wch: i === 1 && ST.pessoa ? 45 : (i >= 8 ? 14 : i >= 3 ? 28 : 18) }));
    XLSX.utils.book_append_sheet(wb, ws, 'Timesheet'); XLSX.writeFile(wb, L.tit.replace(/[\/:*?"<>|]/g, '') + '.xlsx');
  }
  function pdf() {
    const L = linhasExport(); if (!L) return; if (!window.jspdf) { toast('Biblioteca do PDF não carregada.', 'err'); return; }
    const doc = new window.jspdf.jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    doc.setFontSize(13); doc.text(L.tit, 10, 11);
    doc.autoTable({ head: [L.cab], body: L.rows.length ? L.rows : [[ 'Sem registros neste mês' ]], startY: 16, margin: { left: 8, right: 8 }, styles: { fontSize: 8, cellPadding: 1.5 }, headStyles: { fillColor: [30, 53, 88] } });
    doc.save(L.tit.replace(/[\/:*?"<>|]/g, '') + '.pdf');
  }
  // sequência das marcações de uma empresa/fechamento: devolve o primeiro problema (ou '')
  function incoerencia(ev) {
    let st = 'fora'; // fora | trabalhando | pausado | terminado
    for (const e of ev) {
      const q = ROT[e.tipo] + ' de ' + dhm(e.criado_em);
      if (e.tipo === 'inicio') { st = 'trabalhando'; continue; }
      if (e.tipo === 'pausa') { if (st !== 'trabalhando') return 'a ' + q + ' fica sem Início antes'; st = 'pausado'; continue; }
      if (e.tipo === 'volta') { if (st !== 'pausado') return 'a ' + q + ' fica sem Pausa antes'; st = 'trabalhando'; continue; }
      if (e.tipo === 'termino') { if (st === 'fora' || st === 'terminado') return 'o ' + q + ' fica sem Início antes'; st = 'terminado'; }
    }
    return '';
  }
  const ART = { inicio: 'o início', pausa: 'a pausa', volta: 'a volta', termino: 'o término' };
  // 07/12/2026: só o administrador apaga (o banco também bloqueia — política ts_delete_admin). Apaga só a marcação clicada.
  async function apagar(id) {
    if (typeof _ehKleydson !== 'function' || !_ehKleydson(currentUser)) { toast('Só o administrador pode apagar marcações.', 'err'); return; }
    const e = ((ST.dados && ST.dados.todos) || []).find(x => x.id === id);
    if (!e) { toast('Marcação não encontrada — recarregue a tela.', 'err'); return; }
    // todas as marcações da mesma empresa/fechamento, para avisar se a sequência ficar incoerente
    const { data: irmas, error: e1 } = await _lancctbFetchTudo(() => _supaClient.from('timesheet_eventos').select('id,tipo,criado_em').eq('empresa_eid', e.empresa_eid).eq('fechamento', e.fechamento).order('criado_em').order('id'));
    if (e1) { toast('Erro: ' + e1.message, 'err'); return; }
    const resto = (irmas || []).filter(x => x.id !== id), prob = incoerencia(resto);
    const empresa = e.empresa_nome || ('#' + e.empresa_eid);
    let msg = 'Apagar ' + ART[e.tipo] + ' de ' + dhm(e.criado_em) + (e.motivo ? ' – ' + e.motivo : '') + '?\n\n' + empresa + ' (fechamento ' + e.fechamento.slice(5) + '/' + e.fechamento.slice(0, 4) + ')\nSó esta marcação será apagada (dá para desfazer depois).';
    if (prob) msg += '\n\n⚠ Atenção: depois de apagar, ' + prob + '. A coluna Evolução da Visão geral passa a mostrar o estado pelas marcações que sobrarem.';
    if (!confirm(msg)) return;
    const { data: apagados, error } = await _supaClient.from('timesheet_eventos').delete().eq('id', id).select('*');
    if (error) { toast('Erro: ' + error.message, 'err'); return; }
    if (!apagados || !apagados.length) { toast('O banco não permitiu apagar (só o administrador pode).', 'err'); return; }
    guardarLixo(apagados); toast(ROT[e.tipo] + ' apagado(a) ✓ — dá para desfazer no alto da tela', 'ok');
    Object.keys(cache).forEach(k => delete cache[k]); carregar(e.fechamento); desenhar();
  }
  // Desfazer: o que foi apagado fica guardado (memória + navegador) e volta ao banco com o mesmo id e horário
  const LIXO_K = 'ts_lixo';
  function lixo() { try { return JSON.parse(localStorage.getItem(LIXO_K) || '[]'); } catch (e) { return []; } }
  function guardarLixo(rows) { const L = lixo(); L.push({ em: new Date().toISOString(), rows }); localStorage.setItem(LIXO_K, JSON.stringify(L.slice(-20))); }
  async function desfazer() {
    const L = lixo(), u = L.pop(); if (!u) { toast('Nada para desfazer.', 'err'); return; }
    const { error } = await _supaClient.from('timesheet_eventos').insert(u.rows);
    if (error) { toast('Não consegui desfazer: ' + error.message, 'err'); return; }
    localStorage.setItem(LIXO_K, JSON.stringify(L));
    toast('Desfeito ✓ (' + u.rows.length + ' marcação(ões) de volta)', 'ok');
    Object.keys(cache).forEach(k => delete cache[k]); u.rows.forEach(r => carregar(r.fechamento)); desenhar();
  }
  function barraDesfazer() {
    const u = lixo().slice(-1)[0]; if (!u) return '';
    const r0 = u.rows[0] || {};
    return '<div style="display:flex;gap:10px;align-items:center;padding:8px 14px;margin-bottom:12px;border-radius:8px;background:#fef3c7;color:#92400e;font-size:13px">↩ Último apagado: <b>' + u.rows.length + ' marcação(ões)</b> de ' + E(r0.empresa_nome || ('#' + r0.empresa_eid)) + ' (' + E(r0.usuario || '') + ') em ' + dhm(u.em)
      + ' <button class="btn bsm" style="margin-left:auto" onclick="Timesheet.desfazer()">Desfazer</button></div>';
  }
  // apaga a linha inteira: todas as marcações desta pessoa nesta empresa/fechamento
  async function apagarLinha(eid, fech) {
    if (typeof _ehKleydson !== 'function' || !_ehKleydson(currentUser)) { toast('Só o administrador pode apagar marcações.', 'err'); return; }
    const ids = ((ST.dados && ST.dados.todos) || []).filter(x => String(x.empresa_eid) === String(eid) && x.fechamento === fech && x.usuario === ST.pessoa).map(x => x.id);
    if (!ids.length) return;
    const e0 = ST.dados.todos.find(x => x.id === ids[0]);
    if (!confirm('Apagar a linha inteira?\n\n' + (e0.empresa_nome || ('#' + eid)) + ' (fechamento ' + fech.slice(5) + '/' + fech.slice(0, 4) + ') — ' + ids.length + ' marcação(ões) de ' + ST.pessoa + '.\nDepois dá para desfazer.')) return;
    const { data: apagados, error } = await _supaClient.from('timesheet_eventos').delete().in('id', ids).select('*');
    if (error) { toast('Erro: ' + error.message, 'err'); return; }
    if (!apagados || !apagados.length) { toast('O banco não permitiu apagar (só o administrador pode).', 'err'); return; }
    guardarLixo(apagados); toast('Linha apagada ✓ (' + apagados.length + ') — dá para desfazer no alto da tela', 'ok');
    Object.keys(cache).forEach(k => delete cache[k]); carregar(fech); desenhar();
  }
  // ── ⚙ Jornada: lista as vigências e permite incluir uma nova (as antigas não são alteradas, para não mudar o cálculo dos meses anteriores) ──
  async function jornada() {
    await carregarJornada();
    let ov = document.getElementById('tsJorModal'); if (ov) ov.remove();
    ov = document.createElement('div'); ov.id = 'tsJorModal';
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:9600;display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:40px 16px';
    const ult = JOR[JOR.length - 1] || JOR_PADRAO[0], ord = [1, 2, 3, 4, 5, 6, 0];
    const desc = j => ord.map(w => { const hr = j.horarios && j.horarios[w]; return SEMANA[w].slice(0, 3) + ' ' + (hr ? hr[0] + '–' + hr[1] : '—'); }).join(' · ') + (Number(j.almoco_min) ? ' · almoço ' + j.almoco_min + ' min' : ' · sem desconto de almoço');
    const dBR = v => { const x = String(v).slice(0, 10).split('-'); return x[0] === '2000' ? 'desde o início' : x[2] + '/' + x[1] + '/' + x[0]; };
    const inp = 'padding:5px 7px;border:1px solid var(--border);border-radius:6px;background:var(--white);color:var(--ink);font-size:13px';
    ov.innerHTML = '<div style="background:var(--white);color:var(--ink);border-radius:12px;padding:22px 26px;width:100%;max-width:760px;box-shadow:0 10px 40px rgba(0,0,0,.3)">'
      + '<div style="display:flex;align-items:center;margin-bottom:12px"><b style="font-size:18px">⚙ Jornada esperada</b><button class="btn bo" style="margin-left:auto" onclick="document.getElementById(\'tsJorModal\').remove()">✕</button></div>'
      + '<div style="font-size:12.5px;color:var(--slate);margin-bottom:10px">Cada escala vale a partir da data de início até a próxima. Fim de semana e feriado (calendário dos Lembretes) contam 0h.</div>'
      + '<table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:18px"><thead><tr><th style="text-align:left;padding:6px;border-bottom:1px solid var(--border)">Vale a partir de</th><th style="text-align:left;padding:6px;border-bottom:1px solid var(--border)">Horários</th></tr></thead><tbody>'
      + JOR.map(j => '<tr><td style="padding:6px;border-bottom:1px solid var(--border);white-space:nowrap;font-weight:600">' + dBR(j.vigencia_inicio) + '</td><td style="padding:6px;border-bottom:1px solid var(--border)">' + E(desc(j)) + (j.obs ? '<div style="color:var(--slate);font-size:11.5px">' + E(j.obs) + '</div>' : '') + '</td></tr>').join('')
      + '</tbody></table>'
      + '<b style="font-size:14px">Nova escala</b><div style="display:flex;gap:14px;align-items:center;margin:8px 0 10px;flex-wrap:wrap"><label>Vale a partir de <input type="date" id="tsJorData" style="' + inp + '"></label>'
      + '<label>Desconto de almoço <input type="number" id="tsJorAlm" min="0" step="5" value="' + (Number(ult.almoco_min) || 0) + '" style="' + inp + ';width:70px"> min</label></div>'
      + '<table style="border-collapse:collapse;font-size:13px">' + ord.map(w => { const hr = ult.horarios && ult.horarios[w]; return '<tr><td style="padding:3px 10px 3px 0;width:90px">' + SEMANA[w] + '</td><td><input type="time" data-w="' + w + '" data-p="0" value="' + (hr ? hr[0] : '') + '" style="' + inp + '"> às <input type="time" data-w="' + w + '" data-p="1" value="' + (hr ? hr[1] : '') + '" style="' + inp + '"></td></tr>'; }).join('') + '</table>'
      + '<div style="font-size:11.5px;color:var(--slate);margin:4px 0 10px">Deixe os horários em branco nos dias sem expediente.</div>'
      + '<input id="tsJorObs" placeholder="Observação (opcional)" style="' + inp + ';width:100%;margin-bottom:12px">'
      + '<div style="text-align:right"><button class="btn" onclick="Timesheet.jornadaSalvar()">Salvar nova escala</button></div></div>';
    ov.addEventListener('mousedown', e => { if (e.target === ov) ov.remove(); });
    document.body.appendChild(ov);
  }
  async function jornadaSalvar() {
    const data = (document.getElementById('tsJorData') || {}).value;
    if (!data) { toast('Informe a data de início da nova escala.', 'err'); return; }
    if (JOR.some(j => String(j.vigencia_inicio).slice(0, 10) === data)) { toast('Já existe uma escala começando em ' + data.split('-').reverse().join('/') + '.', 'err'); return; }
    const horarios = {}; let erro = '';
    for (let w = 0; w < 7; w++) {
      const a = document.querySelector('#tsJorModal input[data-w="' + w + '"][data-p="0"]').value, b = document.querySelector('#tsJorModal input[data-w="' + w + '"][data-p="1"]').value;
      if (!a && !b) { horarios[w] = null; continue; }
      if (!a || !b || hm2min(b) <= hm2min(a)) erro = SEMANA[w] + ': horário inválido.';
      horarios[w] = [a, b];
    }
    if (erro) { toast(erro, 'err'); return; }
    const alm = Math.max(0, parseInt((document.getElementById('tsJorAlm') || {}).value, 10) || 0), obs = ((document.getElementById('tsJorObs') || {}).value || '').trim() || null;
    if (!confirm('Salvar a nova escala valendo a partir de ' + data.split('-').reverse().join('/') + '? Os dias anteriores continuam com a escala antiga.')) return;
    const { error } = await _supaClient.from('timesheet_jornada').insert({ vigencia_inicio: data, horarios, almoco_min: alm, obs, usuario: usuario() });
    if (error) { toast('Não consegui gravar: ' + error.message, 'err'); return; }
    toast('Nova escala salva ✓', 'ok'); JOR = null; await carregarJornada(); jornada(); desenhar();
  }
  root.Timesheet = { iniciarAuto, emAndamento, pausada, travada, avisoTrava, visualTrava, cel, autoTermino, jornada, jornadaSalvar, marcar, abrir, mes: mudarMes, pessoa: p => { ST.pessoa = p; ST.abertos = {}; desenhar(); }, dia: d => { ST.abertos[d] = !ST.abertos[d]; desenhar(); }, filtrar, apagar, apagarLinha, desfazer, excel, pdf, tudo: v => { const D = ST.dados; ST.abertos = {}; if (v && D) for (let d = 1; d <= 31; d++) ST.abertos[d] = true; desenhar(); }, _tempo: tempo };
})(window);
