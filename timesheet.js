// TIMESHEET (pedido do usuário 07/12/2026).
// Visão geral → coluna "Evolução" (Início | Pausa | Volta | Término) por empresa e mês de fechamento. Cada clique grava um evento
// (tabela timesheet_eventos: hora do servidor + usuário). Pausa e volta pedem o motivo (padrão "Almoço" / "Volta do almoço").
// Módulo Timesheet: só o Kleydson abre — uma linha por responsável e, ao clicar, o mês dia a dia (setas para trocar o mês).
(function (root) {
  const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const ROT = { inicio: 'Início', pausa: 'Pausa', volta: 'Volta', termino: 'Término' };
  const COR = { inicio: '#0f766e', pausa: '#d97706', volta: '#2563eb', termino: '#7c3aed' };
  const hm = d => new Date(d).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const dhm = d => new Date(d).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) + ' ' + hm(d);
  const usuario = () => (typeof currentUser !== 'undefined' && currentUser && currentUser.nome) || '';
  const cache = {}, carregando = {};

  // ── coluna da Visão geral ──
  async function carregar(fech) {
    if (carregando[fech]) return; carregando[fech] = true;
    try {
      const { data, error } = await _lancctbFetchTudo(() => _supaClient.from('timesheet_eventos').select('id,empresa_eid,tipo,motivo,usuario,criado_em').eq('fechamento', fech).order('criado_em').order('id'));
      if (error) throw error;
      const m = {}; (data || []).forEach(e => (m[e.empresa_eid] = m[e.empresa_eid] || []).push(e)); cache[fech] = m;
      if (typeof renderEmpsTable === 'function') renderEmpsTable();
    } catch (e) { console.warn('Timesheet:', e); } finally { carregando[fech] = false; }
  }
  function estado(eid, fech) {
    const ev = ((cache[fech] || {})[String(eid)]) || [];
    const ult = t => [...ev].reverse().find(e => e.tipo === t);
    const ultimo = ev[ev.length - 1];
    return { ev, inicio: ult('inicio'), termino: ult('termino'), pausa: ult('pausa'), volta: ult('volta'), pausado: !!ultimo && ultimo.tipo === 'pausa' };
  }
  const info = (e, extra) => '<div style="font-size:10.5px;line-height:1.25;color:var(--slate)" title="' + E((e.usuario || '') + (e.motivo ? ' — ' + e.motivo : '')) + '">' + dhm(e.criado_em) + (extra ? '<br>' + E(extra) : '') + '</div>';
  const btn = (eid, fech, tipo, txt, tit) => '<button class="btn bo bsm" style="padding:1px 6px;font-size:11px" title="' + tit + '" onclick="event.stopPropagation();Timesheet.marcar(\'' + E(eid) + '\',\'' + E(fech) + '\',\'' + tipo + '\')">' + txt + '</button>';
  function cel(eid, fech, col) {
    const td = h => '<td onclick="event.stopPropagation()" style="text-align:center;padding:2px 1px;min-width:0;width:40px;font-size:10px">' + h + '</td>';
    if (!cache[fech]) { carregar(fech); return td(''); }
    const s = estado(eid, fech), fim = !!s.termino && (!s.inicio || s.termino.criado_em >= s.inicio.criado_em);
    if (col === 'inicio') return td(s.inicio ? info(s.inicio, s.inicio.usuario) : '<input type="checkbox" title="Marcar o início do fechamento" onclick="event.stopPropagation();this.checked=false;Timesheet.marcar(\'' + E(eid) + '\',\'' + E(fech) + '\',\'inicio\')">');
    if (col === 'pausa') {
      if (s.pausado) return td('<div style="color:#d97706;font-weight:700;font-size:11px">⏸ ' + E(s.pausa.motivo || '') + '</div>' + info(s.pausa));
      return td((s.inicio && !fim ? btn(eid, fech, 'pausa', '⏸', 'Pausar (informe o motivo)') : '') + (s.pausa ? info(s.pausa, s.pausa.motivo) : ''));
    }
    if (col === 'volta') return td((s.pausado ? btn(eid, fech, 'volta', '▶', 'Voltar ao trabalho') : '') + (s.volta && !s.pausado ? info(s.volta, s.volta.motivo) : ''));
    return td(fim ? info(s.termino, s.termino.usuario) : (s.inicio && !s.pausado ? '<input type="checkbox" title="Marcar o término do fechamento" onclick="event.stopPropagation();this.checked=false;Timesheet.marcar(\'' + E(eid) + '\',\'' + E(fech) + '\',\'termino\')">' : ''));
  }
  async function marcar(eid, fech, tipo) {
    const emp = (S.emps() || []).find(e => String(e.eid) === String(eid)) || {};
    let motivo = null;
    if (tipo === 'pausa' || tipo === 'volta') {
      motivo = prompt(tipo === 'pausa' ? 'Motivo da pausa (' + (emp.nome || eid) + '):' : 'Volta — comentário:', tipo === 'pausa' ? 'Almoço' : 'Volta do almoço');
      if (motivo == null) return; motivo = motivo.trim();
      if (!motivo) { toast('Escreva o motivo.', 'err'); return; }
    } else if (!confirm(ROT[tipo] + ' do fechamento ' + fech.slice(5) + '/' + fech.slice(0, 4) + ' de ' + (emp.nome || eid) + ' agora?')) return;
    const { error } = await _supaClient.from('timesheet_eventos').insert({ empresa_eid: String(eid), empresa_nome: emp.nome || null, fechamento: fech, tipo, motivo, usuario: usuario() });
    if (error) { toast('Não consegui gravar: ' + error.message, 'err'); return; }
    toast(ROT[tipo] + ' registrado ✓', 'ok'); delete cache[fech]; carregar(fech);
  }

  // ── módulo Timesheet (só Kleydson) ──
  const ST = { pessoa: '', ym: '' };
  function abrir() {
    if (typeof _ehKleydson !== 'function' || !_ehKleydson(currentUser)) { toast('O Timesheet é de acesso restrito.', 'err'); return; }
    if (!ST.ym) { const d = new Date(); ST.ym = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); }
    let ov = document.getElementById('tsModal');
    if (!ov) { ov = document.createElement('div'); ov.id = 'tsModal'; ov.style.cssText = 'position:fixed;inset:0;background:var(--white);color:var(--ink);z-index:9000;overflow:auto'; document.body.appendChild(ov); }
    ov.innerHTML = '<div style="padding:16px 22px" id="tsBox"><div style="padding:30px;color:var(--slate)">⏳ Carregando…</div></div>';
    desenhar();
  }
  function mudarMes(n) { let [y, m] = ST.ym.split('-').map(Number); m += n; if (m < 1) { m = 12; y--; } if (m > 12) { m = 1; y++; } ST.ym = y + '-' + String(m).padStart(2, '0'); desenhar(); }
  // tempo trabalhado: de início/volta até pausa/término, por empresa, dentro do mesmo dia
  function tempo(ev) {
    let ms = 0; const ab = {};
    ev.forEach(e => { const k = e.empresa_eid, t = new Date(e.criado_em).getTime(); if (e.tipo === 'inicio' || e.tipo === 'volta') ab[k] = t; else if (ab[k] != null) { ms += t - ab[k]; ab[k] = null; } });
    const min = Math.round(ms / 60000); return Math.floor(min / 60) + 'h' + String(min % 60).padStart(2, '0');
  }
  async function desenhar() {
    const box = document.getElementById('tsBox'); if (!box) return;
    const [y, m] = ST.ym.split('-').map(Number), ini = new Date(y, m - 1, 1), fim = new Date(y, m, 1);
    const { data, error } = await _lancctbFetchTudo(() => _supaClient.from('timesheet_eventos').select('*').gte('criado_em', ini.toISOString()).lt('criado_em', fim.toISOString()).order('criado_em').order('id'));
    if (error) { box.innerHTML = '<div style="color:#dc2626">Erro: ' + E(error.message) + '</div>'; return; }
    const ev = data || [], pessoas = [...new Set([...(typeof getResps === 'function' ? getResps() : []), ...ev.map(e => e.usuario).filter(Boolean)])];
    let h = '<div style="display:flex;gap:10px;align-items:center;margin-bottom:12px"><b style="font-size:16px">⏱ Timesheet</b>'
      + '<button class="btn bo bsm" onclick="Timesheet.mes(-1)">‹</button><b style="min-width:130px;text-align:center">' + MESES[m - 1] + ' de ' + y + '</b><button class="btn bo bsm" onclick="Timesheet.mes(1)">›</button>'
      + (ST.pessoa ? '<button class="btn bo bsm" onclick="Timesheet.pessoa(\'\')">← Todos</button><b>' + E(ST.pessoa) + '</b>' : '')
      + '<span style="margin-left:auto"><button class="btn bo bsm" onclick="document.getElementById(\'tsModal\').remove()">✕ Fechar</button></span></div>';
    const th = t => '<th style="padding:6px 10px;text-align:left;background:var(--ink2);color:#fff;font-size:12px;position:sticky;top:0">' + t + '</th>';
    if (!ST.pessoa) {
      h += '<table style="width:100%;max-width:900px;border-collapse:collapse;font-size:13px"><thead><tr>' + th('Responsável') + th('Dias com registro') + th('Empresas') + th('Tempo trabalhado no mês') + '</tr></thead><tbody>'
        + pessoas.map(p => { const ep = ev.filter(e => e.usuario === p); return '<tr style="border-bottom:1px solid var(--border);cursor:pointer" onclick="Timesheet.pessoa(' + JSON.stringify(p).replace(/"/g, '&quot;') + ')"><td style="padding:8px 10px;font-weight:600">' + E(p) + '</td><td style="padding:8px 10px">' + new Set(ep.map(e => e.criado_em.slice(0, 10))).size + '</td><td style="padding:8px 10px">' + new Set(ep.map(e => e.empresa_eid)).size + '</td><td style="padding:8px 10px">' + (ep.length ? tempo(ep) : '—') + '</td></tr>'; }).join('')
        + '</tbody></table>';
      box.innerHTML = h; return;
    }
    const ep = ev.filter(e => e.usuario === ST.pessoa), dias = new Date(y, m, 0).getDate(), sem = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
    h += '<table style="width:100%;border-collapse:collapse;font-size:12.5px"><thead><tr>' + th('Dia') + th('O que fez') + th('Tempo') + '</tr></thead><tbody>';
    for (let d = 1; d <= dias; d++) {
      const dt = new Date(y, m - 1, d), doDia = ep.filter(e => { const x = new Date(e.criado_em); return x.getDate() === d; });
      h += '<tr style="border-bottom:1px solid var(--border);' + (dt.getDay() % 6 === 0 ? 'background:var(--bg)' : '') + '"><td style="padding:6px 10px;white-space:nowrap;vertical-align:top;font-weight:600">' + String(d).padStart(2, '0') + ' <span style="color:var(--slate);font-weight:400">' + sem[dt.getDay()] + '</span></td><td style="padding:6px 10px">'
        + (doDia.map(e => '<div><b style="color:' + COR[e.tipo] + '">' + hm(e.criado_em) + ' ' + ROT[e.tipo] + '</b> — #' + E(e.empresa_eid) + ' ' + E(e.empresa_nome || '') + ' <span style="color:var(--slate)">(fechamento ' + E(e.fechamento.slice(5) + '/' + e.fechamento.slice(0, 4)) + ')</span>' + (e.motivo ? ' · <i>' + E(e.motivo) + '</i>' : '') + ' <button title="Apagar este registro" onclick="Timesheet.apagar(' + e.id + ')" style="background:none;border:none;cursor:pointer;color:var(--slate)">🗑</button></div>').join('') || '<span style="color:var(--slate)">—</span>')
        + '</td><td style="padding:6px 10px;vertical-align:top;white-space:nowrap">' + (doDia.length ? tempo(doDia) : '') + '</td></tr>';
    }
    box.innerHTML = h + '</tbody></table>';
  }
  async function apagar(id) {
    if (!confirm('Apagar este registro do timesheet? Não dá para desfazer.')) return;
    const { error } = await _supaClient.from('timesheet_eventos').delete().eq('id', id);
    if (error) { toast('Erro: ' + error.message, 'err'); return; }
    Object.keys(cache).forEach(k => delete cache[k]); desenhar();
  }
  root.Timesheet = { cel, marcar, abrir, mes: mudarMes, pessoa: p => { ST.pessoa = p; desenhar(); }, apagar, _tempo: tempo };
})(window);
