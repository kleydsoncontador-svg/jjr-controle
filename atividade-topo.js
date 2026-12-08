// Barra do topo: última marcação do Timesheet de HOJE de cada operador, em letra pequena, antes do "JJR / CONTROLE CONTÁBIL" (pedido 08/12/2026).
(function(){
  const ROT = { inicio: 'Início', pausa: 'Pausa', volta: 'Volta', termino: 'Término' };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function caixa(){
    let el = document.getElementById('hdrAtiv'); if (el) return el;
    const logo = document.querySelector('header .logo'); if (!logo) return null;
    el = document.createElement('div'); el.id = 'hdrAtiv';
    el.style.cssText = 'display:flex;flex-direction:column;justify-content:center;gap:1px;max-height:48px;overflow:hidden;font-size:9.5px;line-height:11px;color:rgba(255,255,255,.78);font-family:var(--sans);white-space:nowrap;min-width:0;max-width:340px';
    logo.parentNode.insertBefore(el, logo);
    return el;
  }
  async function atualizar(){
    try {
      if (typeof _supaClient === 'undefined' || !_supaClient) return;
      const el = caixa(); if (!el) return;
      const ini = new Date(); ini.setHours(0, 0, 0, 0);
      const { data, error } = await _supaClient.from('timesheet_eventos').select('usuario,tipo,empresa_nome,criado_em').gte('criado_em', ini.toISOString()).order('criado_em', { ascending: false }).limit(300);
      if (error) return;
      const ult = {}; (data || []).forEach(r => { const u = r.usuario || '—'; if (!ult[u]) ult[u] = r; });
      const linhas = Object.values(ult).sort((a, b) => String(a.usuario).localeCompare(String(b.usuario)));
      el.innerHTML = linhas.map(r => {
        const h = new Date(r.criado_em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
        const emp = String(r.empresa_nome || '').slice(0, 34);
        return `<div title="${esc(r.usuario + ' — ' + (ROT[r.tipo] || r.tipo) + ' às ' + h + ' — ' + (r.empresa_nome || ''))}" style="overflow:hidden;text-overflow:ellipsis"><b style="color:#fff">${esc(r.usuario)}</b> · ${esc(ROT[r.tipo] || r.tipo)} ${h} · ${esc(emp)}</div>`;
      }).join('');
    } catch (e) { /* silencioso: é só informativo */ }
  }
  setTimeout(atualizar, 3000);
  setInterval(atualizar, 30000);
  window.AtividadeTopo = { atualizar };
})();
