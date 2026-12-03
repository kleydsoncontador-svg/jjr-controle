/* Lucros / Dividendos > Pró-labore (pedido do usuário 03/12/2026): por empresa, cada sócio de janeiro a dezembro e o total.
   Valor gravado em dados_app "luc_prolabore_AAAA_eid" = { sid: { "01": valor } } (digitado ou vindo do PDF).
   De 11/2026 em diante, mês sem valor gravado vem da aba Folha (folha_liquidos, categoria CONTRIBUTOR = líquido). */
(function (root) {
  const dig = s => String(s || '').replace(/\D/g, '');
  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/\s+/g, ' ').trim();
  const MM = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'];
  const chave = (ano, eid) => 'luc_prolabore_' + ano + '_' + eid;
  const dados = (ano, eid) => { const v = S.g(chave(ano, eid)); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; };
  const usaFolha = (ano, m) => ano + '-' + m >= '2026-11';
  const folhaCache = {}; // ano -> linhas
  let pedido = 0;

  async function folha(ano) {
    if (folhaCache[ano]) return folhaCache[ano];
    const comps = MM.filter(m => usaFolha(ano, m)).map(m => ano + '-' + m);
    if (!comps.length) return [];
    const { data, error } = await _lancctbFetchTudo(() => _supaClient.from('folha_liquidos').select('empresa_eid,competencia,nome,cpf,valor').eq('categoria', 'CONTRIBUTOR').in('competencia', comps).order('id'));
    if (error) throw error;
    folhaCache[ano] = data || [];
    setTimeout(() => delete folhaCache[ano], 60000);
    return folhaCache[ano];
  }
  function daFolha(linhas, eid, soc, ano, m) {
    const doc = dig(soc.doc), nome = norm(soc.nome);
    const l = linhas.filter(x => String(x.empresa_eid) === String(eid) && x.competencia === ano + '-' + m && ((doc && dig(x.cpf) === doc) || norm(x.nome) === nome));
    return l.length ? Math.round(l.reduce((a, x) => a + (Number(x.valor) || 0), 0) * 100) / 100 : null;
  }

  async function render(el) {
    const ano = lucCurrentAno || '2026', n = ++pedido;
    const busca = ((document.getElementById('lucBusca') || {}).value || '').toLowerCase().trim();
    el.innerHTML = '<div style="color:var(--slate);font-size:13px">Carregando pró-labore…</div>';
    let linhas = [], aviso = '';
    try { linhas = await folha(ano); } catch (e) { aviso = '<div style="color:var(--red);font-size:12.5px;margin-bottom:8px">Não consegui ler a aba Folha agora: os meses que viriam dela estão em branco.</div>'; }
    if (n !== pedido || lucCurrentSub !== 'lucProlabore') return;
    const emps = lucEmps().filter(e => (!busca || (e.nome || '').toLowerCase().includes(busca) || (e.cnpj || '').includes(busca)) && (!e.entrada || e.entrada.substring(0, 4) <= ano) && lucSocGet(e.eid).length);
    const th = 'padding:7px 8px;font-size:11px;font-weight:700;white-space:nowrap;background:var(--ink2);color:#fff;text-align:right';
    let h = '<div style="color:var(--ink)"><div style="font-weight:700;font-size:14px;color:var(--teal);margin-bottom:4px">Pró-labore / ' + ano + '</div>'
      + '<div style="font-size:12px;color:var(--slate);margin-bottom:12px">Valor de cada sócio por mês e total do ano. A partir de 11/2026, mês em branco é preenchido pela aba Folha (<span style="color:var(--teal)">em verde: valor líquido da folha</span>). Dá para digitar ou corrigir.</div>' + aviso;
    emps.forEach(e => {
      const eid = e.eid, d = dados(ano, eid), tot = {}; let geral = 0;
      h += '<div style="border:1px solid var(--border);border-radius:var(--r2);margin-bottom:10px;overflow:hidden"><div style="padding:8px 14px;background:var(--bg);font-weight:600;font-size:13px"><span class="idtag" style="margin-right:8px">' + eid + '</span>' + esc(e.nome) + '</div>'
        + '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:12px"><thead><tr><th style="' + th + ';text-align:left;min-width:200px">Sócio / Acionista</th>'
        + MM.map((m, i) => '<th style="' + th + '">' + LUC_MLABELS[i] + '</th>').join('') + '<th style="' + th + '">Total do ano</th></tr></thead><tbody>';
      lucSocGet(eid).forEach(s => {
        let soma = 0;
        h += '<tr><td style="padding:5px 8px;white-space:nowrap">' + esc(s.nome) + '</td>' + MM.map(m => {
          let v = d[s.id] && d[s.id][m], f = false;
          if (v === undefined && usaFolha(ano, m)) { const x = daFolha(linhas, eid, s, ano, m); if (x !== null) { v = x; f = true; } }
          v = Number(v) || 0; soma += v; tot[m] = (tot[m] || 0) + v;
          return '<td style="padding:3px 4px;text-align:right"><input class="luc-brl-in" type="text" style="width:100%;min-width:78px' + (f ? ';color:var(--teal)' : '') + '" value="' + (v ? esc(lucFmtBRL(v)) : '') + '" onfocus="this.select()" onchange="LucProlabore.salvar(this,\'' + eid + '\',\'' + s.id + '\',\'' + m + '\')"></td>';
        }).join('') + '<td style="padding:5px 8px;text-align:right;font-family:var(--mono);font-weight:700;white-space:nowrap">' + lucFmtBRL(soma) + '</td></tr>';
        geral += soma;
      });
      const tf = 'padding:6px 8px;text-align:right;font-family:var(--mono);font-weight:700;border-top:2px solid var(--border);background:var(--bg);white-space:nowrap';
      h += '</tbody><tfoot><tr><td style="' + tf + ';text-align:left">TOTAL</td>' + MM.map(m => '<td style="' + tf + '">' + lucFmtBRL(tot[m] || 0) + '</td>').join('') + '<td style="' + tf + '">' + lucFmtBRL(geral) + '</td></tr></tfoot></table></div></div>';
    });
    el.innerHTML = h + (emps.length ? '' : '<div style="font-size:13px;color:var(--slate)">Nenhuma empresa com sócio cadastrado no Percentual de Participação.</div>') + '</div>';
  }

  function salvar(inp, eid, sid, m) {
    const ano = lucCurrentAno || '2026', d = dados(ano, eid), txt = inp.value.trim();
    d[sid] = Object.assign({}, d[sid]);
    if (txt) d[sid][m] = lucParseBRL(txt); else delete d[sid][m]; // vazio = volta a valer a folha
    S.s(chave(ano, eid), d);
    render(document.getElementById('lucContent'));
  }
  root.LucProlabore = { render, salvar };
})(window);
