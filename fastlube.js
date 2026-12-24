/* FAST LUBE (empresa 163) — Registro Contábil PARTINDO DO FLUXO DE CAIXA (pedido do usuário 06-07/11/2026), só para Itaú (conta 1) e Banco do Brasil (conta 4).
   Modelo:
   • O extrato real (aba "Extrato Bancário") entra só como REFERÊNCIA (status 'referencia'): não vai pro Registro nem pro motor; serve para conferir o saldo.
   • O Fluxo de Caixa sobe por um botão dentro do Registro Contábil; o banco de cada linha vem da coluna Portador (ITAU / BANCO DO BRASIL). Cada linha vira uma linha do Registro (fonte 'fluxo').
   • Botões trazem do extrato os recebimentos e o que faltar (pagamentos que o fluxo não explica) para o saldo diário bater; nada do fluxo é tirado.
   • Coluna Saldo (corrente) ao lado do Valor; "Conciliar saldo" mostra dia a dia onde o Registro difere do extrato; "Excluir filtradas" apaga em lote o que está filtrado.
   Depende de funções globais do index.html (_supaClient, S, toast, _lancctb*). */
(function (root) {
  // Empresas no modelo "Registro Contábil pelo Fluxo". desde = início do modelo (antes disso nada é tocado). port = portador do Fluxo → conta bancária.
  const CFG = {
    '163': { nome: 'Fast Lube', nomes: { '1': 'Itaú', '4': 'Banco do Brasil' }, port: [[/ITAU/, 1], [/BANCO DO BRASIL|^BB\b/, 4]], semFluxo: [], desde: '', corrigeSentido: false },
    '4': { nome: 'Rufato', nomes: { '23': 'Bradesco', '25': 'Itaú', '26': 'Banco do Brasil', '28': 'Mercado Pago ...4235' }, port: [[/BRADESCO/, 23], [/ITAU/, 25], [/BANCO DO BRASIL|^BB\b/, 26], [/MERCADO\s*PAGO|\bMP\b/, 28]], semFluxo: ['93543986564'], desde: '2026-10-01', corrigeSentido: true, fluxoLancamento: true },
    // Nasa Truck (250): modelo da Fast Lube — Fluxo sobe pelo Registro Contábil (Excel com 1 aba por banco; portador = nome do banco), extrato vira referência. Início 01/07/2026.
    '250': { nome: 'Nasa Truck', nomes: { '73': 'Sicoob', '74': 'Mercado Pago', '65': 'Bradesco', '66': 'Itaú', '67': 'Inter' }, port: [[/SICOOB/, 73], [/MERCADO\s*PAGO/, 74], [/BRADESCO/, 65], [/ITAU/, 66], [/\bINTER\b/, 67]], semFluxo: [], desde: '2026-07-01', corrigeSentido: false, pareiaEntradas: true },
    // Peixoto Auto Peças (156): modelo da Fast Lube SÓ no Itaú (conta 11), a partir de 01/11/2026 (pedido 08/12/2026). Sicoob e Safra seguem só com o extrato. Fluxo sobe pelo importador comum (regras da PAP: só Local pagto ITAU, sem CARTAO).
    '156': { nome: 'Peixoto Auto Peças', nomes: { '11': 'Itaú' }, port: [[/ITAU/, 11]], semFluxo: [], desde: '2026-11-01', corrigeSentido: false },
    // RodaCentro (165) e Super Troca de Óleo 2000 (166): modelo da Fast Lube SÓ no Itaú (contas 96 e 97), a partir de 01/10/2026 (pedido 09/12/2026). Até setembro nada é tocado (conciliação e registros ficam como estão).
    '165': { nome: 'RodaCentro', nomes: { '96': 'Itaú' }, port: [[/ITAU/, 96]], semFluxo: [], desde: '2026-10-01', corrigeSentido: false },
    '166': { nome: 'Super Troca de Óleo 2000', nomes: { '97': 'Itaú' }, port: [[/ITAU/, 97]], semFluxo: [], desde: '2026-10-01', corrigeSentido: false },
    // Auto Técnica Nacional (34, a partir de 01/11/2026) e Adelpe (89, a partir de 01/10/2026): modelo da Fast Lube SÓ no Itaú (contas 8 e 6) (pedido 09/12/2026). Antes de outubro nada é tocado. O Fluxo da Adelpe pode ter mais de uma aba (pagamentos e recebimentos).
    '34': { nome: 'Auto Técnica Nacional', nomes: { '8': 'Itaú' }, port: [[/ITAU/, 8]], semFluxo: [], desde: '2026-11-01', corrigeSentido: false },
    '89': { nome: 'Adelpe', nomes: { '6': 'Itaú' }, port: [[/ITAU/, 6]], semFluxo: [], desde: '2026-10-01', corrigeSentido: false },
    // Karater (15): modelo da Fast Lube SÓ no Bradesco (conta 84), a partir de 01/11/2026 (pedido 14/12/2026). O Fluxo são 2 PDFs por mês: "Fluxo de Caixa - Pagamentos" (sem coluna de banco: só existe o Bradesco, por isso portador vazio também vai pra conta 84)
    // e "Recibo-Demonstrativo do Aluguel Recebido" (coluna Banco = Bradesco). Até outubro nada é tocado. A XP (investimento) não entra no modelo.
    '15': { nome: 'Karater', nomes: { '84': 'Bradesco' }, port: [[/BRADESCO|^$/, 84]], semFluxo: [], desde: '2026-11-01', corrigeSentido: false, pareiaEntradas: true }
  };
  // data a partir da qual a conta entra no modelo (antes disso o extrato segue o normal)
  root._flDesdeRef = eid => (({ '4': '2026-10-01', '156': '2026-11-01', '165': '2026-10-01', '166': '2026-10-01', '34': '2026-11-01', '89': '2026-10-01', '15': '2026-11-01' })[String(eid)]) || '';
  // empresa/conta no modelo Fluxo (Peixoto: só quando a conta aberta é o Itaú)
  root._flModelo = eid => ['163', '4', '250'].includes(String(eid)) || (['156', '165', '166', '34', '89', '15'].includes(String(eid)) && root._flContaRef(eid, typeof _lancctbExtratoContaSel !== 'undefined' ? _lancctbExtratoContaSel : ''));
  const EID = () => { const e = String(_lancctbEidAtual); return CFG[e] ? e : '163'; };
  const cfg = () => CFG[EID()];
  // Pedido do usuário 18/11/2026: as melhorias novas da Fast Lube valem só de OUTUBRO/2026 em diante (setembro já está fechado) — nunca mexer em meses anteriores.
  const DESDE_ALT = () => (({ '163': '2026-10-01' })[EID()]) || '';
  const NOME = () => cfg().nome;
  const desde = () => cfg().desde || '';
  const NOMES = new Proxy({}, { get: (t, k) => cfg().nomes[k], ownKeys: () => Object.keys(cfg().nomes), getOwnPropertyDescriptor: (t, k) => (k in cfg().nomes ? { enumerable: true, configurable: true, value: cfg().nomes[k] } : undefined), has: (t, k) => k in cfg().nomes });
  const ctIds = () => Object.keys(cfg().nomes).map(Number);
  const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const r2 = v => Math.round(v * 100) / 100;
  const cents = v => Math.round(Number(v || 0) * 100);
  const fmt = v => { try { return _fmt(v); } catch (e) { return Number(v).toFixed(2); } };
  const norm = s => String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().trim();
  const eidAtual = () => String(_lancctbEidAtual);
  const contaAtual = () => String(_lancctbExtratoContaSel || '');
  const brData = d => String(d || '').split('-').reverse().join('/');
  root._flStatusExcluidos = () => ativo() ? '(reabsorvido,referencia)' : '(ignorado,reabsorvido,referencia)'; // Fast Lube: linha ignorada continua visível (apagada)
  root._flContaRef = (eid, conta) => !!CFG[String(eid)] && CFG[String(eid)].nomes[String(conta)] !== undefined;
  const ativo = () => root._flContaRef(eidAtual(), contaAtual());
  const dormir = ms => new Promise(r => setTimeout(r, ms));
  // lê TODAS as linhas de uma consulta paginando pelo id (estável; o paginador geral estava cortando ~1.000 linhas)
  // (Bradesco da Rufato tem ~67 mil linhas: páginas de 1.000 lidas em ondas de 8 ao mesmo tempo, ordenadas pelo id)
  async function todosPorId(build) {
    let out = [], off = 0; const ONDA = 8;
    for (;;) {
      const rs = await Promise.all(Array.from({ length: ONDA }, (_, i) => build().order('id', { ascending: true }).range(off + i * 1000, off + i * 1000 + 999)));
      for (const r of rs) { if (r.error) return { data: out, error: r.error }; out = out.concat(r.data || []); }
      if ((rs[ONDA - 1].data || []).length < 1000) break;
      off += ONDA * 1000;
    }
    return { data: out, error: null };
  }
  const porDataId = (a, b) => (a.data_pagamento < b.data_pagamento ? -1 : a.data_pagamento > b.data_pagamento ? 1 : a.id - b.id);

  // ── portador do Fluxo → conta bancária ──
  function contaDoPortador(p) {
    const n = norm(p), c = cfg();
    if ((c.semFluxo || []).some(x => n.indexOf(x) >= 0)) return null;
    for (const [re, id] of c.port) if (re.test(n)) return id;
    return null; // CARTEIRA e outros: não são banco → não vão pro Registro
  }
  // Histórico bancário das linhas vindas do Fluxo (pedido 07/11/2026): Razão social | Número X (Parcela N) | CNPJ/CPF n | Descrição da conta | Histórico | MATRIZ/FILIAL 003
  function unidadeCurta(u) { const m = String(u || '').match(/(MATRIZ|FILIAL\s*\d+)/i); return m ? m[1].toUpperCase().replace(/FILIAL\s*/, 'FILIAL ') : ''; }
  function histFluxo(f) {
    if (EID() === '156') return String(f.descricao || '').trim() || null; // Peixoto: histórico já montado na importação (Fornecedor - Documento - Parcela - (Conta))
    const p = [];
    const nome = String(f.cliente_fornecedor_nome || '').trim(); if (nome) p.push(nome);
    const num = String(f.numero || f.documento_numero || '').trim();
    if (num) { const pc = (f.parcela != null && String(f.parcela).trim() !== '') ? ' (Parcela ' + String(f.parcela).replace(/\.0+$/, '') + ')' : ''; p.push('Número ' + num + pc); }
    const doc = String(f.cnpj_cpf || '').trim(); if (doc) p.push('CNPJ/CPF ' + doc);
    const dc = String(f.descricao_conta_origem || '').trim(); if (dc) p.push(dc);
    const h = String(f.descricao || '').trim(); if (h) p.push(h);
    const u = unidadeCurta(f.unidade); if (u) p.push(u);
    const out = p.join(' | ') || null;
    return (out && typeof _lancctbHistSemBaixaConc === 'function') ? _lancctbHistSemBaixaConc(EID(), out) : out; // Adelpe (89): sem o "- Baixa por conciliação" do relatório dela
  }
  // regras "não trazer do fluxo" (o usuário vai definir): [{campo:'descricao_conta_origem'|'descricao'|'cliente_fornecedor_nome'|'unidade'|'forma_pagamento', contem:'texto'}]
  function excluidoPorRegra(f) {
    let regras = []; try { regras = S.g('fl_fluxo_regras_excluir_' + EID()) || []; } catch (e) {}
    return regras.some(r => r && r.campo && r.contem && norm(f[r.campo]).indexOf(norm(r.contem)) >= 0);
  }
  // Tributos que o Fluxo traz mas NÃO entram no Registro da Fast Lube (vêm pelo extrato/Processar Tributos): são criados já IGNORADOS (ficam em 🚫 Ignorados, fora do saldo e do TXT)
  const CODIGOS_IGNORAR = ['F02-COFINS', 'A04-GPS', 'F01-PIS', 'F10-DARF IR FUNCIONARIOS', 'F06-IPI', 'F17-DARFS SERV'];
  const ignoraAuto = f => { if (EID() === '4') return norm(f && f.descricao_conta_origem).indexOf('FORA:') === 0; if (EID() !== '163') return false; const c = norm(f && f.descricao_conta_origem); return !!c && CODIGOS_IGNORAR.some(k => c.indexOf(norm(k)) === 0); };
  root._flIgnoraAuto = ignoraAuto;
  // Os vínculos Fluxo ↔ linha do Registro da Fast Lube são intencionais: entram na lista de associações MANUAIS (as rotinas que revalidam/soltam preservam essa lista)
  function marcarManuais(ids) {
    try {
      const k = 'lancctb_fluxo_manual_' + EID(), at = new Set((S.g(k) || []).map(Number)); let mudou = false;
      ids.forEach(i => { if (!at.has(Number(i))) { at.add(Number(i)); mudou = true; } });
      if (mudou) S.s(k, [...at]);
    } catch (e) {}
  }
  function desmarcarManuais(ids) {
    try { const k = 'lancctb_fluxo_manual_' + EID(), rm = new Set(ids.map(Number)); S.s(k, (S.g(k) || []).filter(x => !rm.has(Number(x)))); } catch (e) {}
  }
  const getExcl = () => { try { return new Set((S.g('fl_fluxo_excluidos_' + EID()) || []).map(String)); } catch (e) { return new Set(); } };
  const setExcl = set => { try { S.s('fl_fluxo_excluidos_' + EID(), [...set]); } catch (e) {} };

  // ── janelinha simples de resultado ──
  function janela(titulo, html, largura) {
    let el = document.getElementById('mFlInfo');
    if (!el) { el = document.createElement('div'); el.className = 'mb'; el.id = 'mFlInfo'; el.innerHTML = '<div class="modal" style="width:96%"></div>'; document.body.appendChild(el); }
    el.firstChild.style.maxWidth = (largura || 900) + 'px';
    el.firstChild.innerHTML = '<div class="mt" style="display:flex;justify-content:space-between;align-items:center"><span>' + titulo + '</span><button onclick="closeModal(\'mFlInfo\')" style="background:none;border:none;font-size:18px;cursor:pointer;color:var(--slate)">✕</button></div>'
      + '<div style="max-height:70vh;overflow:auto">' + html + '</div><div class="ma"><button class="btn bo" onclick="closeModal(\'mFlInfo\')">Fechar</button></div>';
    openModal('mFlInfo');
  }

  // ── barra de botões do Registro ──
  root._flToolbarHtml = function () {
    if (!ativo()) return '';
    const n = (root.__regIdsFiltrados || []).length;
    return '<button class="btn bp" onclick="_flSubirFluxo()" title="Sobe o Fluxo de Caixa do mês (Excel). O banco de cada linha vem da coluna Portador: ITAU → Itaú, BANCO DO BRASIL → Banco do Brasil.">⬆ Subir Fluxo de Caixa</button>'
      + '<button class="btn bo" style="color:#0f9d00;border-color:#14c200;font-weight:700;text-shadow:0 0 5px rgba(20,194,0,.55);box-shadow:0 0 8px rgba(20,194,0,.5)" onclick="_flTrazerExtrato(\'receb\')" title="Traz do extrato bancário desta conta (aba Extrato Bancário) todos os RECEBIMENTOS (entradas) do período para o Registro.">⬇ Trazer recebimentos do extrato</button>'
      + '<button class="btn bo" style="color:#ff2a2a;border-color:#ff2a2a;font-weight:700;text-shadow:0 0 6px #ff2a2a,0 0 12px rgba(255,42,42,.7);box-shadow:0 0 8px rgba(255,42,42,.45)" onclick="_flTrazerExtrato(\'pag\')" title="Traz do extrato os PAGAMENTOS (saídas) que o Fluxo não explica (aplicações, tarifas, impostos...), para o saldo diário bater. Nada do Fluxo é tirado.">⬇ Trazer pagamentos do extrato</button>'
      + (cfg().corrigeSentido ? '<button class="btn bo" onclick="_flCorrigirSentido()" title="Acha no Fluxo linhas lançadas como entrada que o extrato mostra como saída (ou o contrário) e inverte o sentido. Só mexe em linha do Fluxo ainda não classificada e que não tem par no mesmo sentido; tudo fica em 💲 Valores alterados.">🔁 Corrigir entrada/saída</button>' : '')
      + '<button class="btn bo" onclick="_flNovoAjuste()" title="Inclui uma linha de ajuste (histórico: Ajuste incluído para acerto do saldo diário). Fica em amarelo, com origem Ajuste manual; você pode editar ou excluir.">➕ Adicionar ajuste</button>'
      + '<button class="btn bo" onclick="_flAlterarDataFiltradas()" title="Muda a data de todas as linhas filtradas (só as não classificadas).">📅 Alterar data das filtradas (' + n + ')</button>'
      + '<button class="btn bo" onclick="_flAbrirIgnorados()" title="Linhas que você ignorou (do Fluxo ou do extrato). Dá para resgatar para o mesmo banco, para o outro banco, ou mudar a data.">🚫 Ignorados</button>'
      + '<button class="btn bo" style="color:#dc2626;border-color:#dc2626" onclick="_flAbrirExcluidos()" title="Linhas que você excluiu do Registro (a partir de agora): quem, quando e como. Dá para restaurar (volta como pendente).">🗑 Excluídos</button>'
            + '<button class="btn bo" style="background:rgba(250,204,21,.25);border-color:#eab308" onclick="_flAbrirImpedidos()" title="Textos de histórico que você mandou NUNCA fazerem parte do saldo nem do TXT (ignorados para sempre). Lá dá para clicar em Permitir e escolher a partir de qual competência volta.">⛔ Impedidos</button>'
+ '<button class="btn bo" onclick="_flAbrirValores()" title="Valores que foram corrigidos (✏️ ao lado do valor, ou ajuste automático de centavos em tributos): original, novo, quem e quando.">💲 Valores alterados</button>'
      + '<button class="btn bo" onclick="_flAbrirBancos()" title="Linhas do Fluxo que foram mandadas para outro banco porque o extrato do outro banco é que mostra o pagamento: de qual banco para qual, quando e quem. Dá para voltar ao banco original.">🏦 Bancos alterados</button>'
      + '<button class="btn bo" onclick="_flAbrirDatas()" title="Lançamentos cuja data foi alterada em relação à data de origem (Fluxo ou extrato): quando, quem, data original e nova. Dá para voltar à data original.">📆 Datas alteradas</button>'
      + '<button class="btn bo" onclick="_flAbrirRelatorios()" title="Relatórios gerados pelos botões de recebimentos e pagamentos do extrato (o que foi trazido, diferenças, avisos).">📑 Relatórios</button>'
      + '<button class="btn bo" onclick="_flConciliarSaldo()" title="Compara, dia a dia, o saldo do extrato bancário com o saldo do Registro Contábil.">⚖ Conciliar saldo</button>'
      + '<button class="btn bo" onclick="_flIgnorarFiltradas()" title="Ignora todas as linhas filtradas: ficam apagadas, fora do saldo e do TXT, e o extrato pode trazer o pagamento delas de novo.">🚫 Ignorar filtradas (' + n + ')</button>'
      + '<button class="btn bo" style="color:#dc2626;border-color:#dc2626" onclick="_flExcluirFiltradas()" title="Exclui do Registro TODAS as linhas que estão filtradas na tela (não só a página atual).">🗑 Excluir filtradas (' + n + ')</button>'
      + '<button class="btn bo" onclick="_flBuscarOutroBanco()" title="Procura, nos OUTROS bancos desta empresa, tributos ICMS (partilhado / ICMS-ST) lançados lá na mesma data e com o valor exato de linhas pendentes daqui. Você escolhe quais trazer.">🔎 Buscar em outro banco</button>';
  };

  // chips da regra: a Fast Lube ganha CNPJ/CPF e junta com " | " (outras empresas não mudam)
  root._flHistChipsExtra = () => (String(_lancctbEidAtual) === EID() ? [{ tok: '{FLUXO_CNPJ}', rot: 'CNPJ/CPF (Fluxo)' }] : []);
  root._flHistJuntador = () => ' '; // Histórico Utilizado personalizado: só espaço entre os campos (sem a barra vertical |)
  // ── regra em PARTES (Fast Lube): o histórico do Registro vem separado por " | "; a regra guarda as partes escolhidas (separadas por " | ")
  //    e vale para todo lançamento cujo histórico tenha TODAS as partes, em qualquer posição.
  root._flGatilhoBate = function (g, t) {
    g = String(g || ''); t = String(t || '');
    if (g.indexOf(' | ') >= 0 && String(_lancctbEidAtual) === EID()) return g.split(' | ').map(x => x.trim().toLowerCase()).filter(Boolean).every(p => t.toLowerCase().indexOf(p) >= 0);
    return t.indexOf(g) >= 0;
  };
  root._flRegraChips = function (hist) {
    const velho = document.getElementById('flGatilhoPartes'); if (velho) velho.remove();
    if (String(_lancctbEidAtual) !== EID()) return;
    const partes = String(typeof _lancctbHistSemBaixaConc === 'function' ? _lancctbHistSemBaixaConc(_lancctbEidAtual, hist) : hist || '').split(' | ').map(x => x.trim()).filter(Boolean);
    if (partes.length < 2) return;
    const campo = document.getElementById('lancctbRegraHistoricoGatilho'); if (!campo) return;
    const sel = []; // índices na ordem em que foram marcados
    const cur = partes.slice(), extras = []; // cur = texto ATUAL de cada parte (o usuário pode encurtar à mão, ex.: só "FCP/AL"); extras = trechos digitados que não são de nenhuma parte
    const wrap = document.createElement('div'); wrap.id = 'flGatilhoPartes'; wrap.style.cssText = 'margin:6px 0 4px';
    wrap.innerHTML = '<div style="font-size:11px;color:var(--slate);margin-bottom:5px">Marque as partes do histórico (separadas por <b>|</b>) que devem aparecer, na ordem que quiser. A regra vale para todo lançamento que tiver <b>todas</b> as partes marcadas, em qualquer posição do histórico.</div><div style="display:flex;flex-wrap:wrap;gap:6px"></div>';
    const lista = wrap.lastChild;
    const pintar = () => {
      [...lista.children].forEach((lb, i) => { const k = sel.indexOf(i); lb.querySelector('input').checked = k >= 0; lb.querySelector('span:last-child').textContent = cur[i]; lb.title = partes[i]; lb.querySelector('.fln').textContent = k >= 0 ? String(k + 1) : ''; lb.querySelector('.fln').style.visibility = k >= 0 ? 'visible' : 'hidden'; lb.style.borderColor = k >= 0 ? 'var(--teal)' : 'var(--border)'; });
      try { _lancctbRegraAvaliarDas(); } catch (e) {}
    };
    const atualizar = () => { campo.value = sel.map(i => cur[i]).concat(extras).join(' | '); pintar(); };
    // o usuário pode EDITAR o texto à mão (encurtar uma parte, ex.: "FCP/AL - MEL ESPOSA… - Linha digitável…" → "FCP/AL"): vale como certo; a regra casa por trecho contido em qualquer posição do histórico
    campo.addEventListener('input', () => {
      const digitado = campo.value.split(' | ').map(x => x.trim()).filter(Boolean), nSel = [];
      extras.length = 0;
      digitado.forEach(tp => { const i = partes.findIndex((p, ix) => nSel.indexOf(ix) < 0 && (cur[ix] === tp || p.toLowerCase().indexOf(tp.toLowerCase()) >= 0 || cur[ix].toLowerCase().indexOf(tp.toLowerCase()) >= 0)); if (i >= 0) { cur[i] = tp; nSel.push(i); } else extras.push(tp); });
      sel.length = 0; nSel.forEach(i => sel.push(i)); pintar();
    });
    partes.forEach((pt, i) => {
      const lb = document.createElement('label');
      lb.style.cssText = 'display:flex;align-items:center;gap:6px;cursor:pointer;border:1px solid var(--border);border-radius:14px;padding:3px 10px 3px 7px;font-size:11.5px;max-width:100%';
      lb.title = pt;
      lb.innerHTML = '<input type="checkbox"><span class="fln" style="min-width:12px;font-weight:700;color:var(--teal);visibility:hidden"></span><span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:340px">' + E(pt) + '</span>';
      lb.querySelector('input').addEventListener('change', e => { const k = sel.indexOf(i); if (e.target.checked && k < 0) sel.push(i); else if (!e.target.checked && k >= 0) sel.splice(k, 1); atualizar(); });
      lista.appendChild(lb);
    });
    campo.insertAdjacentElement('afterend', wrap);
    campo.value = ''; // começa vazio: o usuário vai clicando nas partes que quer
    try { _lancctbRegraAvaliarDas(); } catch (e) {}
  };
  // Fast Lube: avisa em que banco e período o botão de processar vai agir (só o que está na tela; sem filtro de data = a conta inteira)
  root._flAvisoEscopo = function (nome) {
    if (!ativo()) return;
    const ag = (_lancctbRegistroAgenciasCache || []).find(a => String(a.id) === contaAtual());
    const banco = ag ? (_lancctbNomeBancoExibicao(ag.banco_nome) + (ag.conta_corrente ? ' Cc ' + ag.conta_corrente : '')) : 'conta ' + contaAtual();
    let per;
    if (_lancctbRegistroDataExata) per = (_lancctbRegistroDataExataAte && _lancctbRegistroDataExataAte !== _lancctbRegistroDataExata) ? 'de ' + brData(_lancctbRegistroDataExata) + ' até ' + brData(_lancctbRegistroDataExataAte) : 'o dia ' + brData(_lancctbRegistroDataExata);
    else if (_lancctbRegistroDataDe || _lancctbRegistroDataAte) per = 'de ' + (_lancctbRegistroDataDe ? brData(_lancctbRegistroDataDe) : 'o início') + ' até ' + (_lancctbRegistroDataAte ? brData(_lancctbRegistroDataAte) : 'o fim');
    else per = 'TODO o período (sem filtro de data)';
    const rot = String(nome || '').replace('_lancctbProcessar', '').replace(/FonteRegistro/, 'Pagamentos/Recebimentos');
    toast('Processando ' + rot + ' — ' + banco + ' — ' + per, 'info');
  };
  // ── filtro "Dias": todos / conciliados / não conciliados (Fast Lube). Dia conciliado = o saldo de fechamento do dia no Registro é igual ao do extrato.
  root.__flFiltroDias = root.__flFiltroDias || '';
  root._flFiltroDiasHtml = function () {
    if (!ativo()) return '';
    const v = root.__flFiltroDias;
    return '<select class="si" data-filtro="registro-dias" title="Mostra só os lançamentos dos dias cujo saldo (Registro × extrato) já bate, ou só dos que ainda não batem" onchange="__flFiltroDias=this.value;_lancctbRegistroPagina=0;renderLancctbRegistroContabil()">'
      + '<option value=""' + (v === '' ? ' selected' : '') + '>Todos os dias</option><option value="conc"' + (v === 'conc' ? ' selected' : '') + '>Dias conciliados</option><option value="nao"' + (v === 'nao' ? ' selected' : '') + '>Dias NÃO conciliados</option></select>';
  };
  root._flPrepararFiltroDias = async function () {
    root.__flDiasConc = null;
    if (!ativo() || !root.__flFiltroDias) return;
    const conta = contaAtual();
    const { data: ag } = await agSaldo(conta, 'saldo_inicial');
    const ref = await carregarRef(conta, { de: '', ate: '' }), reg = await carregarRegistro(conta, '', '');
    const mv = l => { const m = {}; l.forEach(x => { m[x.data_pagamento] = (m[x.data_pagamento] || 0) + cents(x.valor_entrada) - cents(x.valor_saida); }); return m; };
    const mr = mv(ref), mg = mv(reg); let sr = cents((ag && ag.saldo_inicial) || 0), sg = sr; const conc = [];
    [...new Set([...Object.keys(mr), ...Object.keys(mg)])].sort().forEach(d => { sr += mr[d] || 0; sg += mg[d] || 0; if (sr === sg) conc.push(d); });
    root.__flDiasConc = conc;
  };
  root.__flFiltroOrigem = root.__flFiltroOrigem || '';
  root.__flFiltroDif = root.__flFiltroDif || '';
  root._flLimparFiltros = function () { root.__flFiltroOrigem = ''; root.__flFiltroDif = ''; };
  const idsValorAlterado = () => { try { return [...new Set((S.g('fl_valores_alterados_' + EID()) || []).map(x => x.id).filter(Boolean))]; } catch (e) { return []; } };
  root._flAplicaFiltroDias = function (q) {
    if (ativo() && root.__flFiltroOrigem) q = q.eq('fonte', root.__flFiltroOrigem);
    if (ativo() && root.__flFiltroDif) {                                  // coluna DIF.: onde houve diferença/correção
      const f = root.__flFiltroDif, ids = idsValorAlterado();
      const marc = Object.keys((S.g('fl_dif_marcas_' + EID()) || {})).map(Number).filter(Boolean);
      if (f === 'conc') q = marc.length ? q.or('fonte.eq.conciliacao,id.in.(' + marc.join(',') + ')') : q.eq('fonte', 'conciliacao');
      else if (f === 'ajuste') q = q.eq('fonte', 'ajuste_manual');
      else if (f === 'valor') q = ids.length ? q.in('id', ids) : q.eq('id', -1);
      else { const todos = ids.concat(marc); q = todos.length ? q.or('fonte.in.(conciliacao,ajuste_manual),id.in.(' + todos.join(',') + ')') : q.in('fonte', ['conciliacao', 'ajuste_manual']); }
    }
    const v = root.__flFiltroDias, conc = root.__flDiasConc;
    if (!ativo() || !v || !conc) return q;
    if (v === 'conc') return conc.length ? q.in('data_pagamento', conc) : q.eq('id', -1);
    return conc.length ? q.not('data_pagamento', 'in', '(' + conc.join(',') + ')') : q;
  };
  // ── 1) subir o Fluxo ──
  // ───────── RUFATO: Fluxo de Caixa em layout de lançamento contábil (dtpgto | pladeb | placre | vlliq | plahis | descr ...), um arquivo por banco (EXCLUSIVO da Rufato).
  // Conta do banco no CRÉDITO = saída; no DÉBITO = entrada. Se o arquivo (subido dentro de UM banco) traz outro banco no lugar do banco certo (ela errou a conta), corrige para o banco aberto.
  // Banco deste lado + outro banco do outro lado = transferência entre contas (fica como está; você classifica). Sem nenhum banco = não faz parte: ignora e avisa.
  async function importarFluxoRufato(conta, files, opts) {
    const sil = !!(opts && opts.silencioso), res = { novas: 0, dup: 0, fora: 0, erros: [] };
    if (!files.length) return res;
    if (typeof XLSX === 'undefined') { toast('Leitor de Excel não carregado.', 'err'); res.erros.push('leitor de Excel não carregado'); return res; }
    const eid = EID();
    const ags = (await _supaClient.from('agencias_bancarias').select('id,banco_nome,conta_contabil_id').eq('empresa_eid', eid)).data || [];
    const idsCtb = ags.map(a => a.conta_contabil_id).filter(Boolean);
    const pc = idsCtb.length ? ((await _supaClient.from('plano_contas').select('id,numero_conta').in('id', idsCtb)).data || []) : [];
    const numPorId = new Map(pc.map(p => [p.id, String(p.numero_conta).trim()]));
    const bancos = new Set(); ags.forEach(a => { const n = numPorId.get(a.conta_contabil_id); if (n) bancos.add(n); });
    const ag = ags.find(a => String(a.id) === String(conta)), cur = ag && numPorId.get(ag.conta_contabil_id);
    if (!cur) { toast('Esta conta bancária não tem conta contábil cadastrada em Agência Bancária.', 'err'); res.erros.push('a conta bancária não tem conta contábil cadastrada em Agência Bancária'); return res; }
    const nomeBanco = cfg().nomes[String(conta)] || '', d0 = desde();
    const pad = n => String(n).padStart(2, '0');
    const diaIso = v => {
      if (v instanceof Date && !isNaN(v)) return v.getFullYear() + '-' + pad(v.getMonth() + 1) + '-' + pad(v.getDate());
      if (typeof v === 'number' && v > 20000 && v < 80000) { const t = new Date(Math.round((v - 25569) * 86400000)); return t.getUTCFullYear() + '-' + pad(t.getUTCMonth() + 1) + '-' + pad(t.getUTCDate()); }
      try { return _lancctbDataIsoFlex(v); } catch (e) { return null; }
    };
    const linhas = [], foraL = []; let corrigidas = 0, anteriores = 0;
    const chaveBanco = tx => { const n = norm(tx); return n.indexOf('BRADESCO') >= 0 ? 'BRADESCO' : n.indexOf('ITAU') >= 0 ? 'ITAU' : (n.indexOf('BRASIL') >= 0 || n.indexOf('BB') >= 0) ? 'BRASIL' : n.indexOf('MERC') >= 0 ? 'MERCADO' : ''; };
    const meuKey = chaveBanco(nomeBanco);
    const transfBancos = tx => { const m = String(tx).match(/\(([^()]*?)\s*P\s*\/\s*([^()]*?)\)/i); if (!m) return null; const o = chaveBanco(m[1]), d = chaveBanco(m[2]); return o && d ? { orig: o, dest: d } : null; };
    const barra = t => { const e = document.getElementById('lancctbRegistroProcessarStatus'); if (e) e.textContent = t; };
    const ceda = () => new Promise(r => setTimeout(r, 0));
    try {
    let nf = 0;
    for (const f of files) {
      nf++; barra('Fluxo ' + nomeBanco + ': lendo o arquivo ' + nf + '/' + files.length + ' (' + f.name + ')'); await ceda();
      const wb = XLSX.read(await f.arrayBuffer(), { type: 'array', cellDates: true });
      const aoa = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: true, defval: '' });
      // o relatório vem com quebras de nível (linha "SALDO" no topo, subtotais "CRÉDITO"/"DÉBITO" entre os blocos): o cabeçalho pode estar em qualquer linha do começo; só entram as linhas com data na coluna dtpgto
      let hi = aoa.findIndex(row => { const t = row.map(x => norm(x)); return t.includes('DTPGTO') && t.includes('PLADEB') && t.includes('PLACRE') && t.includes('VLLIQ'); });
      if (hi < 0) { res.erros.push(f.name + ': não é o layout de Fluxo da Rufato (faltam dtpgto, pladeb, placre ou vlliq)'); if (sil) continue; toast('"' + f.name + '": não é o layout de Fluxo da Rufato (faltam dtpgto, pladeb, placre ou vlliq).', 'err'); return res; }
      const h = aoa[hi].map(x => norm(x));
      const ix = n => h.indexOf(n), cD = ix('DTPGTO'), cDeb = ix('PLADEB'), cCre = ix('PLACRE'), cV = ix('VLLIQ'), cH = ix('DESCR');
      for (let i = hi + 1; i < aoa.length; i++) {
        const r = aoa[i], deb = String(r[cDeb] == null ? '' : r[cDeb]).trim(), cre = String(r[cCre] == null ? '' : r[cCre]).trim();
        if (norm(deb) === 'PLADEB' || (!deb && !cre)) continue;
        const dia = diaIso(r[cD]); if (!dia) continue;
        const v = Math.abs(Number(r[cV])); if (!(v > 0)) continue;
        if (d0 && dia < d0) { anteriores++; continue; }
        const descr = String(cH >= 0 && r[cH] != null ? r[cH] : '').trim() || '(sem descrição)';
        // Tudo é importado (nada some). O lado do banco no arquivo manda, salvo quando o histórico diz "(ORIGEM P/ DESTINO)": aí o banco aberto é saída se for a origem e entrada se for o destino.
        const t = transfBancos(descr);
        let entrada = null, corrigida = false, fora = '';
        if (t && meuKey && t.orig !== t.dest && (t.orig === meuKey || t.dest === meuKey)) {
          entrada = t.dest === meuKey;
          const peloArquivo = (deb === cur && cre !== cur) ? true : (cre === cur && deb !== cur) ? false : null;
          if (peloArquivo !== entrada) corrigida = true;
        }
        else if (deb === cur && cre !== cur) entrada = true;
        else if (cre === cur && deb !== cur) entrada = false;
        else if (deb === cur && cre === cur) { entrada = false; fora = 'mesma conta nos dois lados, sem indicação no histórico'; }
        else if (bancos.has(cre) && !bancos.has(deb)) { entrada = false; corrigida = true; }
        else if (bancos.has(deb) && !bancos.has(cre)) { entrada = true; corrigida = true; }
        else { entrada = false; fora = (bancos.has(deb) && bancos.has(cre)) ? 'transferência entre outros bancos (não envolve este banco)' : 'nenhum banco da empresa na linha (contas ' + (deb || '-') + ' / ' + (cre || '-') + ')'; }
        if (corrigida) corrigidas++;
        if (fora) foraL.push({ dia, v, descr, motivo: fora });
        // histórico no padrão da Rufato (mesmas regras do Conversor: CLIENTES/devolução, FORNECEDORES, salário, pró-labore etc.); sem regra específica fica como veio
        let descrNova = descr; try { if (typeof _rufatoReescreverHistorico === 'function' && !fora) { const rr = _rufatoReescreverHistorico(descr, entrada ? 'recebimento' : 'pagamento'); if (rr && rr.historico) descrNova = rr.historico; } } catch (e) {}
        linhas.push({ empresa_eid: eid, data: dia, descricao: descrNova, _raw: descr, valor_saida: entrada ? 0 : v, valor_entrada: entrada ? v : 0, port_nom: nomeBanco, arquivo_origem: f.name, descricao_conta_origem: fora ? 'FORA: ' + fora : null });
      }
    }
    barra('Fluxo ' + nomeBanco + ': conferindo o que já existe (' + linhas.length + ' linhas lidas)'); await ceda();
    // duplicidade (mesmo dia, valores e descrição já no Fluxo deste banco): conta as ocorrências, para repetições legítimas dentro do arquivo
    const exist = (await todosPorId(() => { let q = _supaClient.from('fluxo_caixa_lancamentos').select('id,data,descricao,valor_saida,valor_entrada').eq('empresa_eid', eid).eq('port_nom', nomeBanco); if (d0) q = q.gte('data', d0); return q; })).data || [];
    const ch = x => x.data + '|' + cents(x.valor_saida) + '|' + cents(x.valor_entrada) + '|' + String(x.descricao || '').trim();
    const jaTem = new Map(); exist.forEach(x => jaTem.set(ch(x), (jaTem.get(ch(x)) || 0) + 1));
    const vistas = new Map(), novas = []; let dup = 0;
    linhas.forEach(x => { const k = ch(x), k0 = ch({ ...x, descricao: x._raw }), n = (vistas.get(k) || 0) + 1; vistas.set(k, n); if (n <= Math.max(jaTem.get(k) || 0, jaTem.get(k0) || 0)) dup++; else novas.push(x); });
    novas.forEach(x => { delete x._raw; });
    for (let i = 0; i < novas.length; i += 400) {
      barra('Fluxo ' + nomeBanco + ': gravando ' + Math.min(i + 400, novas.length) + '/' + novas.length);
      const e = await _supaClient.from('fluxo_caixa_lancamentos').insert(novas.slice(i, i + 400));
      if (e.error) { toast('Erro ao importar o Fluxo: ' + e.error.message, 'err'); res.erros.push('erro ao gravar: ' + e.error.message); return res; }
    }
    res.novas = novas.length; res.dup = dup; res.fora = foraL.length;
    try { if (corrigidas) S.s('fl_fluxo_banco_corrigido_' + eid, [{ em: new Date().toISOString(), banco: nomeBanco, arquivos: files.map(f => f.name), n: corrigidas }].concat(S.g('fl_fluxo_banco_corrigido_' + eid) || []).slice(0, 200)); } catch (e) {}
    if (!sil) toast('Fluxo ' + nomeBanco + ': ' + novas.length + ' linha(s) importada(s)' + (dup ? ' · ' + dup + ' já existiam' : '') + (corrigidas ? ' · ' + corrigidas + ' com banco/sentido corrigidos' : '') + (foraL.length ? ' · ' + foraL.length + ' sem relação com o banco (entram como Ignoradas)' : '') + (anteriores ? ' · ' + anteriores + ' anteriores a ' + brData(d0) + ' (não mexo)' : '') + '.', 'ok');
    if (foraL.length && !sil) janela('Linhas do Fluxo sem relação clara com este banco (' + foraL.length + ')', '<div style="font-size:12.5px;margin-bottom:8px">Entraram como <b>Ignoradas</b> (nada foi perdido): veja em 🚫 Ignorados e resgate para o banco certo, se for o caso.</div><table style="width:100%;border-collapse:collapse;font-size:12px">' + foraL.slice(0, 200).map(x => '<tr style="border-bottom:1px solid var(--border)"><td style="padding:4px 6px;white-space:nowrap">' + brData(x.dia) + '</td><td style="padding:4px 6px;text-align:right;white-space:nowrap">' + fmt(x.v) + '</td><td style="padding:4px 6px">' + E(x.descr).slice(0, 120) + '</td><td style="padding:4px 6px;color:var(--slate)">' + E(x.motivo) + '</td></tr>').join('') + '</table>', 900);
    barra('Fluxo ' + nomeBanco + ': levando ao Registro Contábil…'); await ceda();
    if (!sil) await root._flAposImportarFluxo();
    } finally { barra(''); }
    return res;
  }
  // Automação Total: sobe TODOS os arquivos do mês (o Bradesco vem em 4, 5, 6… pedaços), agrupando por banco pelo nome do arquivo
  root._flFluxoLancamento = eid => !!(CFG[String(eid)] && CFG[String(eid)].fluxoLancamento);
  root._flImportarFluxoRufatoArquivos = async function (eid, arqs) {
    const ch = tx => { const n = norm(tx); return n.indexOf('BRADESCO') >= 0 ? 'BRADESCO' : n.indexOf('ITAU') >= 0 ? 'ITAU' : (n.indexOf('BRASIL') >= 0 || /\bBB\b/.test(n)) ? 'BRASIL' : n.indexOf('MERC') >= 0 ? 'MERCADO' : ''; };
    const nomes = CFG[String(eid)].nomes, grupos = new Map(), semBanco = [];
    for (const a of arqs) { const k = ch(a.name), conta = Object.keys(nomes).find(id => ch(nomes[id]) === k); if (!k || !conta) { semBanco.push(a.name); continue; } if (!grupos.has(conta)) grupos.set(conta, []); grupos.get(conta).push(a); }
    const out = { novas: 0, dup: 0, fora: 0, erros: [], porBanco: [], semBanco };
    for (const [conta, lista] of grupos) {
      const files = []; for (const a of lista) files.push(await a.getFile());
      const r = await importarFluxoRufato(conta, files, { silencioso: true });
      out.novas += r.novas; out.dup += r.dup; out.fora += r.fora; out.erros.push(...r.erros);
      out.porBanco.push(nomes[conta] + ': ' + lista.length + ' arquivo(s), ' + r.novas + ' linha(s) nova(s)' + (r.dup ? ', ' + r.dup + ' já existiam' : '') + (r.fora ? ', ' + r.fora + ' sem relação com o banco (entram como Ignoradas)' : ''));
    }
    return out;
  };
  root._flSubirFluxo = async function () {
    if (cfg().fluxoLancamento) {
      const conta = contaAtual(), inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.xlsx,.xls'; inp.multiple = true;
      inp.onchange = () => { importarFluxoRufato(conta, [...inp.files]).catch(e => toast('Erro ao ler o Fluxo: ' + e.message, 'err')); };
      inp.click(); return;
    }
    // fluxo que já está no site mas ainda não virou linha do Registro (ex.: Karater, 14/12/2026: soltei as ligações do extrato e o arquivo já estava importado, então subir de novo não trazia nada): leva primeiro
    try {
      const { count } = await _supaClient.from('fluxo_caixa_lancamentos').select('id', { count: 'exact', head: true }).eq('empresa_eid', EID()).is('lancamento_extrato_id', null).gte('data', desde() || '2000-01-01');
      if (count) { const r = await converterFluxo(); try { renderLancctbRegistroContabil(); } catch (e) {} if (r && r.criadas) { toast(NOME() + ': ' + r.criadas + ' linha(s) do Fluxo que já estavam no site foram levadas ao Registro. Para subir arquivos novos, clique em Subir Fluxo de Caixa de novo.', 'ok'); return; } }
    } catch (e) { console.warn('Fluxo já no site → Registro:', e); }
    await abrirLancctbFluxoImportModal();
    const chk = document.getElementById('lancctbFluxoImportSoMesAtual'); if (chk) chk.checked = false; // o mês é o do arquivo, não o do Fechamento Atual
  };
  root._flReligarFluxo = async function () { const r = await converterFluxo(); const { data: lig } = await todosPorId(() => _supaClient.from('fluxo_caixa_lancamentos').select('id').eq('empresa_eid', EID()).not('lancamento_extrato_id', 'is', null)); marcarManuais((lig || []).map(x => x.id)); return r; };
  root._flAposImportarFluxo = async function () {
    if (eidAtual() !== EID()) return;
    const r = await converterFluxo();
    try { renderLancctbRegistroContabil(); } catch (e) {}
    return r;
  };
  // ───────── CONSOLIDAR IRPJ / CSLL: o cliente manda "parcelas" do mesmo tributo no mesmo dia (mesmo código F03-IRPJ / F04-CSLL): vira UMA linha com a soma ─────────
  const COD_TRIB = /\bF\d{2}-(IRPJ|CSLL|CSSL)\b/i;
  async function consolidarTributos(simular) {
    const regs = (await todosPorId(() => _supaClient.from('lancamentos_extrato').select('id,conta_bancaria_id,data_pagamento,valor_saida,historico_bancario,documento').eq('empresa_eid', EID()).eq('fonte', 'fluxo').gt('valor_saida', 0).eq('status_conciliacao', 'pendente'))).data || [];
    const grupos = {};
    regs.forEach(r => { const m = String(r.historico_bancario || '').match(COD_TRIB); if (!m) return; const k = r.conta_bancaria_id + '|' + r.data_pagamento + '|' + m[1].toUpperCase().replace('CSSL', 'CSLL'); (grupos[k] = grupos[k] || []).push(r); });
    const lista = Object.values(grupos).filter(g => g.length > 1).map(g => g.sort((a, b) => a.id - b.id));
    if (simular || !lista.length) return lista;
    const logV = [], logC = [];
    for (const g of lista) {
      const keep = g[0], outros = g.slice(1), ids = outros.map(x => x.id), total = g.reduce((a, x) => a + cents(x.valor_saida), 0);
      const hist = String(keep.historico_bancario || '') + ' | CONSOLIDADO: ' + g.length + ' lançamentos do Fluxo somados (' + g.map(x => fmt(x.valor_saida)).join(' + ') + ')';
      const u = await _supaClient.from('lancamentos_extrato').update({ valor_saida: total / 100, historico_bancario: hist }).eq('id', keep.id).eq('status_conciliacao', 'pendente'); if (u.error) throw new Error(u.error.message);
      const lig = await _supaClient.from('fluxo_caixa_lancamentos').select('id').in('lancamento_extrato_id', ids);
      const fids = (lig.data || []).map(f => f.id);
      // as outras linhas do Fluxo ficam guardadas no sistema, mas soltas e marcadas como 'não trazer' (assim o Registro mostra UMA linha só, sem abrir em várias)
      if (fids.length) { await _supaClient.from('fluxo_caixa_lancamentos').update({ lancamento_extrato_id: null, status_associado: 'nao_associado', conta_bancaria_id: null }).in('id', fids); const ex = getExcl(); fids.forEach(i => ex.add(String(i))); setExcl(ex); desmarcarManuais(fids); }
      for (const t of ['notas_fiscais_parcelas', 'comprovantes_bancarios', 'comprovantes_recebimento', 'comprovantes_salarios']) await _supaClient.from(t).update({ lancamento_extrato_id: null, status_conciliacao: 'pendente' }).in('lancamento_extrato_id', ids);
      await _supaClient.from('lancamentos_contabeis').delete().in('lancamento_extrato_id', ids);
      const d = await _supaClient.from('lancamentos_extrato').delete().in('id', ids); if (d.error) throw new Error(d.error.message);
      logV.push({ id: keep.id, em: new Date().toISOString(), por: quemFez(), dia: keep.data_pagamento, nome: String(keep.historico_bancario || '').split(' | ')[0].slice(0, 60) + ' (' + (String(keep.historico_bancario || '').match(COD_TRIB) || [''])[0] + ')', de: Number(keep.valor_saida), para: total / 100, via: 'consolidação: ' + g.length + ' parcelas do mesmo tributo somadas numa linha' });
      logC.push({ em: new Date().toISOString(), dia: keep.data_pagamento, mantida: keep.id, linhas: g.map(x => ({ id: x.id, v: Number(x.valor_saida), h: x.historico_bancario, doc: x.documento })) });
    }
    gravarLogValor(logV);
    try { S.s('fl_consolidados_' + EID(), logC.concat(S.g('fl_consolidados_' + EID()) || []).slice(0, 500)); } catch (e) {}
    return lista;
  }
  root._flConsolidarTributos = async function () {
    if (!ativo()) return;
    const l = await consolidarTributos(true);
    if (!l.length) { toast('Nada a consolidar: não há IRPJ/CSLL em parcelas no mesmo dia.', 'info'); return; }
    if (!confirm('Somar em UMA linha as parcelas de IRPJ/CSLL do mesmo dia?\n\n' + l.length + ' grupo(s), ' + l.reduce((a, g) => a + g.length, 0) + ' linhas viram ' + l.length + '.\nOs valores originais ficam guardados (página Valores alterados).')) return;
    try { const r = await consolidarTributos(false); toast(r.length + ' grupo(s) consolidado(s) ✓', 'ok'); } catch (e) { toast('Erro ao consolidar: ' + e.message, 'err'); }
    renderLancctbRegistroContabil();
  };
  async function converterFluxo() {
    const { data: fx, error } = await todosPorId(() => _supaClient.from('fluxo_caixa_lancamentos')
      .select('id,empresa_eid,data,descricao,valor_saida,valor_entrada,cliente_fornecedor_nome,cnpj_cpf,documento_numero,numero,parcela,port_nom,descricao_conta_origem,unidade,forma_pagamento')
      .eq('empresa_eid', EID()).is('lancamento_extrato_id', null));
    if (error) { toast(NOME() + ': não consegui ler o Fluxo: ' + error.message, 'err'); return null; }
    const excl = getExcl(), itens = []; let semBanco = 0, porRegra = 0, jaExc = 0, semValor = 0;
    (fx || []).forEach(f => {
      if (desde() && String(f.data) < desde()) { semValor++; return; } // antes do início do modelo novo: não mexe
      if (excl.has(String(f.id))) { jaExc++; return; }
      const c = contaDoPortador(f.port_nom); if (!c) { semBanco++; return; }
      if (excluidoPorRegra(f)) { porRegra++; return; }
      if (!(Number(f.valor_saida) > 0 || Number(f.valor_entrada) > 0)) { semValor++; return; }
      itens.push({ f, c });
    });
    let criadas = 0;
    for (let i = 0; i < itens.length; i += 300) {
      const lote = itens.slice(i, i + 300);
      const rows = lote.map(({ f, c }) => ({ empresa_eid: EID(), conta_bancaria_id: c, data_pagamento: f.data, valor_saida: f.valor_saida || 0, valor_entrada: f.valor_entrada || 0, historico_bancario: histFluxo(f), documento: f.documento_numero || null, informacao: f.cliente_fornecedor_nome || null, origem_importacao: 'excel', hash_dedup: 'flx' + f.id, fonte: 'fluxo', status_conciliacao: (ignoraAuto(f) || root._flImpedidoPorRegra(histFluxo(f), f.data)) ? 'ignorado' : 'pendente' }));
      const up = await _supaClient.from('lancamentos_extrato').upsert(rows, { onConflict: 'conta_bancaria_id,hash_dedup', ignoreDuplicates: true });
      if (up.error) { toast(NOME() + ': erro ao criar linhas do Registro: ' + up.error.message, 'err'); return null; }
      const hs = rows.map(r => r.hash_dedup);
      const sel = await _supaClient.from('lancamentos_extrato').select('id,hash_dedup').eq('empresa_eid', EID()).in('hash_dedup', hs);
      if (sel.error) { toast(NOME() + ': erro ao ligar o Fluxo ao Registro: ' + sel.error.message, 'err'); return null; }
      const idPorHash = new Map((sel.data || []).map(x => [x.hash_dedup, x.id]));
      const lig = lote.filter(({ f }) => idPorHash.has('flx' + f.id)).map(({ f, c }) => ({ id: f.id, empresa_eid: EID(), data: f.data, descricao: f.descricao || '(sem descrição)', lancamento_extrato_id: idPorHash.get('flx' + f.id), status_associado: 'associado', conta_bancaria_id: c }));
      for (let k = 0; k < lig.length; k += 200) {
        const u = await _supaClient.from('fluxo_caixa_lancamentos').upsert(lig.slice(k, k + 200), { onConflict: 'id' });
        if (u.error) { toast(NOME() + ': erro ao marcar o Fluxo como associado: ' + u.error.message, 'err'); return null; }
      }
      criadas += lig.length; marcarManuais(lig.map(x => x.id));
    }
    // (soma automática de IRPJ/CSLL desligada a pedido do usuário em 09/11/2026: o pagamento vem do extrato)
    toast(NOME() + ': ' + criadas + ' linha(s) do Fluxo levadas ao Registro' + (semBanco ? ' · ' + semBanco + ' sem banco (ex.: CARTEIRA) ficaram de fora' : '') + (porRegra ? ' · ' + porRegra + ' barradas pela regra' : '') + (jaExc ? ' · ' + jaExc + ' já excluídas por você' : '') + '.', 'ok');
    return { criadas, semBanco, porRegra };
  }

  // reescreve o histórico bancário das linhas do Registro que vieram do Fluxo (as já convertidas antes da regra de concatenação)
  root._flRefazerHistoricos = async function () {
    const { data: fx } = await todosPorId(() => _supaClient.from('fluxo_caixa_lancamentos').select('id,data,descricao,cliente_fornecedor_nome,cnpj_cpf,documento_numero,numero,parcela,descricao_conta_origem,unidade,port_nom,lancamento_extrato_id').eq('empresa_eid', EID()).not('lancamento_extrato_id', 'is', null));
    const rows = []; (fx || []).forEach(f => { const c = contaDoPortador(f.port_nom); if (!c) return; rows.push({ empresa_eid: EID(), conta_bancaria_id: c, data_pagamento: f.data, hash_dedup: 'flx' + f.id, origem_importacao: 'excel', historico_bancario: histFluxo(f) }); });
    for (let i = 0; i < rows.length; i += 300) { const u = await _supaClient.from('lancamentos_extrato').upsert(rows.slice(i, i + 300), { onConflict: 'conta_bancaria_id,hash_dedup' }); if (u.error) { toast('Erro ao refazer históricos: ' + u.error.message, 'err'); return 0; } }
    return rows.length;
  };
  // ── 2) trazer do extrato (referência) ──
  function periodo() {
    let de = _lancctbRegistroDataDe || '', ate = _lancctbRegistroDataAte || '';
    const mes = _lancctbRegistroMes;
    if (!de && !ate && /^\d{4}-\d{2}$/.test(mes || '')) { const [a, m] = mes.split('-').map(Number); de = mes + '-01'; ate = mes + '-' + String(new Date(a, m, 0).getDate()).padStart(2, '0'); }
    return { de, ate };
  }
  async function carregarRef(conta, p) {
    const r = await todosPorId(() => {
      let q = _supaClient.from('lancamentos_extrato').select('id,data_pagamento,valor_entrada,valor_saida,historico_bancario,documento,informacao').eq('empresa_eid', EID()).eq('conta_bancaria_id', conta).eq('status_conciliacao', 'referencia');
      if (p.de) q = q.gte('data_pagamento', p.de); if (p.ate) q = q.lte('data_pagamento', p.ate);
      return q;
    });
    if (r.error) falhouLeitura(r.error);
    return (r.data || []).sort(porDataId);
  }
  // leitura incompleta nunca pode passar por "não há lançamentos" (viraria banco batendo ou linha trazida em dobro): para e avisa
  function falhouLeitura(e) { toast('O banco de dados não respondeu a tempo — parei sem processar. Tente de novo em instantes.', 'err'); throw (e instanceof Error ? e : new Error((e && e.message) || 'leitura incompleta')); }
  async function agSaldo(conta, cols) {
    const r = await _supaClient.from('agencias_bancarias').select(cols).eq('id', conta).maybeSingle();
    const d = desde(); if (!d || !r.data) return r;
    // soma no servidor (saldo_extrato_conta): tudo antes do mês de 'desde' (Rufato Bradesco: ~58 mil linhas antigas)
    if (/^\d{4}-\d{2}-01$/.test(d)) { try { const rp = await _supaClient.rpc('saldo_extrato_conta', { p_eid: String(EID()), p_conta: Number(conta), p_mes: d.slice(0, 7) }); const x = rp && !rp.error && rp.data && rp.data[0]; if (x) return { data: Object.assign({}, r.data, { saldo_inicial: (cents(r.data.saldo_inicial || 0) + cents(x.ant)) / 100 }), error: null }; } catch (e) {} }
    const l = await todosPorId(() => _supaClient.from('lancamentos_extrato').select('id,valor_entrada,valor_saida').eq('empresa_eid', EID()).eq('conta_bancaria_id', conta).lt('data_pagamento', d).not('status_conciliacao', 'in', '(ignorado,reabsorvido,referencia)'));
    if (l.error) falhouLeitura(l.error);
    const sal = cents(r.data.saldo_inicial || 0) + (l.data || []).reduce((a, x) => a + cents(x.valor_entrada) - cents(x.valor_saida), 0);
    return { data: Object.assign({}, r.data, { saldo_inicial: sal / 100 }), error: null };
  }
  async function carregarRegistro(conta, de, ate, extra) {
    { const d0 = desde(); if (d0 && (!de || de < d0)) de = d0; }
    const r = await todosPorId(() => {
      let q = _supaClient.from('lancamentos_extrato').select('id,data_pagamento,valor_entrada,valor_saida,fonte,status_conciliacao').eq('empresa_eid', EID()).eq('conta_bancaria_id', conta).not('status_conciliacao', 'in', '(ignorado,reabsorvido,referencia)');
      if (de) q = q.gte('data_pagamento', de); if (ate) q = q.lte('data_pagamento', ate);
      if (extra) q = extra(q);
      return q;
    });
    if (r.error) falhouLeitura(r.error);
    return (r.data || []).sort(porDataId);
  }
  // subconjunto cuja soma (em centavos) é exatamente o alvo
  function subsetSum(itens, alvo) {
    const reach = new Map([[0, null]]);
    for (let k = 0; k < itens.length; k++) {
      const v = itens[k].c; if (v <= 0 || v > alvo) continue;
      const novos = [];
      for (const s of reach.keys()) { const ns = s + v; if (ns <= alvo && !reach.has(ns)) novos.push([ns, { prev: s, k }]); }
      novos.forEach(([ns, p]) => reach.set(ns, p));
      if (reach.has(alvo)) break;
      if (reach.size > 250000) return null;
    }
    if (!reach.has(alvo)) return null;
    const sel = []; let s = alvo; while (s !== 0) { const p = reach.get(s); sel.push(p.k); s = p.prev; }
    return sel;
  }
  // há subconjunto dos itens (em centavos) que soma exatamente o alvo? programação dinâmica (0/1); devolve os índices ou null
  function exatoSubset(itens, alvo) {
    if (alvo === 0) return [];
    if (alvo < 0 || alvo > 60000000) return null;
    const via = new Int16Array(alvo + 1).fill(-1); via[0] = -2;
    for (let k = 0; k < itens.length; k++) { const c = itens[k].c; if (c <= 0 || c > alvo) continue; for (let t = alvo; t >= c; t--) { if (via[t] === -1 && via[t - c] !== -1) via[t] = k; } }
    if (via[alvo] === -1) return null;
    const sel = []; let t = alvo; while (t > 0) { const k = via[t]; sel.push(k); t -= itens[k].c; } return sel;
  }
  // ───────── CONCILIADOR DE PAGAMENTOS (preciso: só inclui o que falta; nunca tira nada do Fluxo; tudo fica explicado no histórico) ─────────
  // Por dia: (1) saída do extrato com o MESMO valor de uma linha do Fluxo = é a mesma saída, não traz; (2) saída do extrato (Sispag) = SOMA exata de linhas do Fluxo do dia = não traz;
  // (3) idem (1) em dia próximo (±3) só quando o valor é igual; (4) o que sobra do extrato: aplicações/tarifas/impostos... entram como linha do extrato;
  // sobra de Sispag com sobra de Fluxo no mesmo dia: entra só a DIFERENÇA, como "Conciliação", com a conta explicada no histórico; sobra de Fluxo maior que a do extrato é apenas avisada.
  // categorias do extrato: sispag / outros (podem casar com o Fluxo, por valor igual ou por SOMA exata de linhas) · aplic / banco (aplicações, tarifas, IOF, impostos do banco: nunca estão no Fluxo, entram sempre)
  const catExtrato = h => { h = String(h || '').toUpperCase(); if (/SISPAG/.test(h)) return 'sispag'; if (/APLIC/.test(h)) return 'aplic'; if (/\bTAR\b|TAR\/|TARIFA|\bIOF\b|DA REC|CONTR IMP|FIN VENDA|JUROS|CUSTAS/.test(h)) return 'banco'; return 'outros'; };
  const nomeCat = ls => [...new Set(ls.map(l => String(l.r.historico_bancario || '').trim()).filter(Boolean))].slice(0, 3).join(' / ') || 'Extrato';
  const listaValores = (vs, max) => { const f = x => fmt(x / 100); return vs.length <= max ? vs.map(f).join(' + ') : vs.slice(0, max).map(f).join(' + ') + ' + … (+' + (vs.length - max) + ')'; };
  // Histórico das partes da folha: "Pagamento ref. Salário 06/2026 - NOME", com o tipo e a competência do RELATÓRIO DA FOLHA (aba Folha / folha_liquidos), achado por valor + nome.
  // Quem não é achado no relatório fica com um texto neutro (sem a palavra "Sispag Salários", que casava com a Regra de adiantamento de férias): o Processar FOPAG identifica depois.
  const ROT_FOLHA = { salario: 'salário', adiantamento: 'adiantamento', ferias: 'férias', rescisao: 'rescisão' }; // minúsculo: é o texto que a aba Folha reconhece para marcar a pessoa como conciliada
  async function histPartesFolha(dia, partes) {
    const normN = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/\s+/g, ' ').trim();
    const y = +dia.slice(0, 4), m = +dia.slice(5, 7), d = +dia.slice(8, 10), pad = n => String(n).padStart(2, '0');
    const mAnt = m === 1 ? (y - 1) + '-12' : y + '-' + pad(m - 1), mCur = y + '-' + pad(m);
    const tent = d <= 10 ? [['salario', mAnt], ['salario', mCur]] : d <= 14 ? [['salario', mAnt], ['adiantamento', mCur]] : [['adiantamento', mCur], ['adiantamento', mAnt], ['salario', mAnt]];
    const rows = (await todosPorId(() => _supaClient.from('folha_liquidos').select('id,tipo,competencia,nome,cpf,valor').eq('empresa_eid', EID()).in('competencia', [mAnt, mCur]))).data || [];
    const usados = new Set();
    return partes.map(pt => {
      const nm = normN(pt.nome), v = Math.round(Number(pt.valor) * 100);
      for (const [tipo, comp] of tent.concat([['ferias', mAnt], ['ferias', mCur], ['rescisao', mAnt], ['rescisao', mCur]])) {
        let c = rows.find(r => !usados.has(r.id) && r.tipo === tipo && r.competencia === comp && Math.round(Number(r.valor) * 100) === v && (!nm || normN(r.nome).indexOf(nm) === 0 || nm.indexOf(normN(r.nome)) === 0));
        if (!c && nm) { const p1 = nm.split(' ')[0], viz = rows.filter(r => !usados.has(r.id) && r.tipo === tipo && r.competencia === comp && Math.round(Number(r.valor) * 100) === v && normN(r.nome).split(' ')[0] === p1); if (viz.length === 1) c = viz[0]; } // nome do comprovante abreviado/diferente: mesmo valor + mesmo 1º nome + único no relatório
        if (c) { usados.add(c.id); return { historico: 'Pagamento ref. ' + (ROT_FOLHA[tipo] || tipo) + ' ' + comp.slice(5) + '/' + comp.slice(0, 4) + ' - ' + c.nome, nome: c.nome, cpf: c.cpf || pt.cpf || null, tipo, competencia: comp.slice(5) + '/' + comp.slice(0, 4) }; }
      }
      return { historico: 'Folha a identificar' + (pt.nome ? ' - ' + pt.nome : ''), nome: pt.nome, cpf: pt.cpf || null, tipo: null, competencia: null };
    });
  }
  root._flHistPartesFolha = histPartesFolha;
  // Contas da folha (as mesmas de sempre): salário 187 · adiantamento de salário 724 · férias 567 · rescisão/homologação 647 · diferença = "Diferença de folha" das Contas padrão. Quem tem conta já sai classificado.
  const CONTA_FOLHA = { salario: '187', adiantamento: '724', ferias: '567', rescisao: '647' };
  async function aplicarContasFolha(dia, itens) {
    const padrao = (() => { try { return S.g('lancctb_contas_padrao_' + EID()) || {}; } catch (e) { return {}; } })();
    const nums = Object.values(CONTA_FOLHA).concat(padrao.dif_folha ? [String(padrao.dif_folha)] : []);
    const pc = (await _supaClient.from('plano_contas').select('id,numero_conta').eq('empresa_eid', EID()).in('numero_conta', nums)).data || [];
    const idDe = n => { const c = pc.find(x => String(x.numero_conta) === String(n)); return c ? c.id : null; };
    const comp = (+dia.slice(8, 10) > 10) ? dia.slice(5, 7) + '/' + dia.slice(0, 4) : (dia.slice(5, 7) === '01' ? '12/' + (+dia.slice(0, 4) - 1) : String(+dia.slice(5, 7) - 1).padStart(2, '0') + '/' + dia.slice(0, 4)); // dia até 10 = salário do mês anterior; depois = adiantamento do mês
    // PENSÃO ALIMENTÍCIA: quem está na lista (S 'fl_folha_pensao_' + EID()) não é diferença de folha: vai na conta 653 (Pensão alimentícia a pagar) com o histórico "Pagamento ref. pensão alimentícia - NOME"
    let pensao = []; try { pensao = S.g('fl_folha_pensao_' + EID()); } catch (e) {}
    if (!Array.isArray(pensao) || !pensao.length) { pensao = EID() !== '163' ? [] : ['TAINA RAIANE DE BRITO OLIVEIRA', 'REGILAINE ROCHA DA SILVA']; try { S.s('fl_folha_pensao_' + EID(), pensao); } catch (e) {} }
    const nN = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/\s+/g, ' ').trim(), listaP = pensao.map(nN);
    const pensaoId = (await _supaClient.from('plano_contas').select('id').eq('empresa_eid', EID()).eq('numero_conta', '653').maybeSingle()).data;
    return itens.map(it => {
      if (!it.tipo_folha && pensaoId && listaP.some(n => n && nN(it.nome).indexOf(n.split(' ').slice(0, 2).join(' ')) === 0)) { const h = 'Pagamento ref. pensão alimentícia - ' + (it.nome || ''); return Object.assign({}, it, { historico: h, denominacao: h, resumo: h, gatilho: h, tipo_folha: 'pensao', conta_contabil_id: pensaoId.id }); }
      if (it.tipo_folha) return Object.assign({}, it, { conta_contabil_id: idDe(CONTA_FOLHA[it.tipo_folha]) || it.conta_contabil_id || null });
      const dif = idDe(padrao.dif_folha); // sem identificar no relatório: vai para a conta da DIFERENÇA (padrão), com o texto de diferença
      return Object.assign({}, it, { historico: 'Diferença folha ' + (it.competencia || comp) + ' - ' + (it.nome || ''), denominacao: 'Diferença folha', resumo: 'Diferença folha', gatilho: 'Diferença folha', conta_contabil_id: dif || null });
    });
  }
  root._flAplicarContasFolha = aplicarContasFolha;
  // ───────── FOLHA PELO FLUXO: linhas do Fluxo de UMA pessoa (rescisão, férias, adiantamento, salário) casam com o RELATÓRIO DA FOLHA por tipo + valor exato + nome → já saem classificadas ─────────
  // Ex.: "A03-RESCISAO | RESCISAO MURILO" R$ 1.583,45 = rescisão de MURILO AUGUSTO SAMPAIO (06/2026) → "Pagamento ref. rescisão 06-2026 - MURILO AUGUSTO SAMPAIO", D 647 / C banco. Só classifica quando o par é ÚNICO.
  async function classificarFolhaDoFluxo(conta, p, diasSel) {
    if (EID() !== '163') return 0; // regras de código do Fluxo (A01-A03...) são da Fast Lube
    const normN = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
    const regs = (await todosPorId(() => { let q = _supaClient.from('lancamentos_extrato').select('id,data_pagamento,valor_saida,historico_bancario,composicao_tributo').eq('empresa_eid', EID()).eq('conta_bancaria_id', conta).eq('fonte', 'fluxo').eq('status_conciliacao', 'pendente').gt('valor_saida', 0); if (p.de) q = q.gte('data_pagamento', p.de); if (p.ate) q = q.lte('data_pagamento', p.ate); return q; })).data || [];
    const alvo = regs.filter(r => (!diasSel || diasSel.has(r.data_pagamento)) && !(r.composicao_tributo || []).length && /A0[1-3]-/i.test(r.historico_bancario || '') && !/FOLHA\s*\|/i.test(r.historico_bancario || '') && !/FGTS|INSS|IRRF|SINDIC|PENS/i.test(r.historico_bancario || ''));
    if (!alvo.length) return 0;
    const ent = await _supaClient.from('agencias_bancarias').select('conta_contabil_id,plano_contas(classificacao)').eq('id', conta).single(); const ag = ent.data;
    const pc = (await _supaClient.from('plano_contas').select('id,numero_conta,classificacao').eq('empresa_eid', EID()).in('numero_conta', ['187', '567', '724', '647'])).data || [];
    const contaDe = n => pc.find(x => String(x.numero_conta) === n);
    const MAPA = { salario: ['187', 'salário'], adiantamento: ['724', 'adiantamento'], ferias: ['567', 'férias'], rescisao: ['647', 'rescisão'] };
    if (!ag || !ag.conta_contabil_id) return 0;
    const meses = [...new Set(alvo.map(r => r.data_pagamento.slice(0, 7)))], comps = new Set();
    meses.forEach(m => { const y = +m.slice(0, 4), mm = +m.slice(5, 7); comps.add(m); comps.add(mm === 1 ? (y - 1) + '-12' : y + '-' + String(mm - 1).padStart(2, '0')); });
    const rows = (await todosPorId(() => _supaClient.from('folha_liquidos').select('id,tipo,competencia,nome,cpf,valor').eq('empresa_eid', EID()).in('competencia', [...comps]))).data || [];
    const usadas = new Set(); let feitas = 0;
    for (const r of alvo) {
      const h = normN(r.historico_bancario), tipo = /RESCISAO/.test(h) ? 'rescisao' : /FERIAS/.test(h) ? 'ferias' : /ADIANT/.test(h) ? 'adiantamento' : 'salario', v = Math.round(Number(r.valor_saida) * 100);
      const cand = rows.filter(x => !usadas.has(x.id) && x.tipo === tipo && Math.round(Number(x.valor) * 100) === v && normN(x.nome).split(' ').some(t => t.length >= 4 && h.indexOf(t) >= 0));
      if (cand.length !== 1) continue;                                  // ambíguo ou sem par: não inventa
      const f = cand[0], [num, rot] = MAPA[tipo], cc = contaDe(num); if (!cc) continue;
      const hist = 'Pagamento ref. ' + rot + ' ' + f.competencia.slice(5) + '-' + f.competencia.slice(0, 4) + ' - ' + f.nome, cpf = String(f.cpf || '').replace(/\D/g, '') || null;
      const base = { empresa_eid: EID(), data: r.data_pagamento, valor: Number(r.valor_saida), historico: hist, lancamento_extrato_id: r.id, origem_match: 'regra', cliente_fornecedor_nome: f.nome, cnpj_cpf: cpf };
      const rpc = await _supaClient.rpc('criar_lancamento_partida_dobrada', { linhas: [Object.assign({}, base, { classificacao: ag.plano_contas.classificacao, conta_contabil_id: ag.conta_contabil_id, tipo: 'C' }), Object.assign({}, base, { classificacao: cc.classificacao, conta_contabil_id: cc.id, tipo: 'D' })] });
      if (rpc.error) { console.warn('Folha pelo Fluxo:', rpc.error.message); continue; }
      await _supaClient.from('lancamentos_extrato').update({ status_conciliacao: 'conciliado' }).eq('id', r.id).eq('status_conciliacao', 'pendente');
      usadas.add(f.id); feitas++;
    }
    return feitas;
  }
  // botão próprio: a classificação da folha pelo Fluxo não mexe em saldo, então vale também para dias já conciliados (🔒), que o calendário do "Trazer pagamentos" não deixa escolher
  root._flClassificarFolha = async function () {
    if (!ativo()) return;
    const conta = contaAtual(), p = periodo();
    toast('Classificando a folha pelo Fluxo…', 'info');
    try { const n = await classificarFolhaDoFluxo(conta, p, null); toast(n ? 'Folha: ' + n + ' pagamento(s) de rescisão/férias/adiantamento/salário classificados pelo relatório da folha ✓' : 'Nenhuma linha do Fluxo da folha para classificar neste período (já classificadas, sem par único no relatório ou fora do tipo).', n ? 'ok' : 'info'); } catch (e) { toast('Erro: ' + e.message, 'err'); }
    renderLancctbRegistroContabil();
  };
  // O botão que já existe — Processar FOPAG — passa a classificar também a folha que vem pelo Fluxo (rescisão, férias, adiantamento, salário de UMA pessoa), na Fast Lube. Não tem botão extra.
  (function () {
    const orig = root._lancctbProcessarFopag; if (typeof orig !== 'function' || orig.__flWrap) return;
    const w = async function () {
      const r = await orig.apply(this, arguments);
      try { if (ativo()) { const n = await classificarFolhaDoFluxo(contaAtual(), periodo(), null); if (n) { toast('Folha pelo Fluxo: ' + n + ' pagamento(s) de rescisão/férias/adiantamento/salário classificados pelo relatório da folha ✓', 'ok'); try { renderLancctbRegistroContabil(); } catch (e) {} } } } catch (e) { console.warn('Folha pelo Fluxo:', e); }
      return r;
    };
    w.__flWrap = true; root._lancctbProcessarFopag = w;
  })();
  async function conciliarPagamentos(conta, p, ref, novas, simular, diasSel) {
    const sh = (d, n) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
    const noPerImp = d => (!p.de || d >= p.de) && (!p.ate || d <= p.ate) && (!diasSel || diasSel.has(d));
    // IMPEDIDOS valem sozinhos (pedido do usuário 18/11/2026): linha do Fluxo ainda PENDENTE que casa com uma regra de ⛔ Impedidos vai direto para a tela de Impedidos (ignorada), sem esperar o usuário apertar Impedir de novo. Só de out/2026 em diante e só de dias selecionados; classificada não é mexida.
    if (!simular) {
      try {
        const alvoImp = [];
        for (const r of lerImp()) {
          if (!partesDe(r).length || r.desde) continue;
          const ini = [r.inicio ? r.inicio + '-01' : '', DESDE_ALT() || ''].sort().pop();
          (await idsDaRegra(partesDe(r), 'pendente', ini)).forEach(x => alvoImp.push(x.id)); // vale para TODOS os dias pendentes do Fluxo, não só os dias selecionados (09/12/2026)
        }
        if (alvoImp.length) await marcarIgnorado([...new Set(alvoImp)], true);
      } catch (e) { console.warn('Impedidos automáticos:', e); }
    }
    // 1) refaz do zero o que este botão já gerou e ainda está pendente (o já classificado fica e o dia correspondente não é mexido)
    const ant = await todosPorId(() => _supaClient.from('lancamentos_extrato').select('id,data_pagamento,status_conciliacao,fonte,hash_dedup,valor_saida,valor_entrada').eq('empresa_eid', EID()).eq('conta_bancaria_id', conta).in('fonte', ['extrato_compl', 'conciliacao']));
    const noPer = x => (!p.de || x.data_pagamento >= p.de) && (!p.ate || x.data_pagamento <= p.ate) && (!diasSel || diasSel.has(x.data_pagamento));
    const apagar = (ant.data || []).filter(x => noPer(x) && x.status_conciliacao === 'pendente').map(x => x.id);
    for (let i = 0; !simular && i < apagar.length; i += 200) {
      const lote = apagar.slice(i, i + 200);
      for (const t of ['comprovantes_bancarios', 'comprovantes_recebimento', 'comprovantes_salarios', 'notas_fiscais_parcelas']) await _supaClient.from(t).update({ lancamento_extrato_id: null, status_conciliacao: 'pendente' }).in('lancamento_extrato_id', lote);
      await _supaClient.from('aplicacoes_financeiras_movimentos').update({ lancamento_extrato_id: null }).in('lancamento_extrato_id', lote);
      const d = await _supaClient.from('lancamentos_extrato').delete().in('id', lote); if (d.error) { toast('Erro ao refazer as linhas anteriores: ' + d.error.message, 'err'); return null; }
    }
    // dia FECHADO = já tem linha trazida e CLASSIFICADA (não se mexe). Linha que você IGNOROU não fecha o dia: ela só impede que o mesmo item seja trazido de novo.
    const diasFechados = new Set((ant.data || []).filter(x => noPer(x) && (x.status_conciliacao === 'conciliado' || x.status_conciliacao === 'parcial')).map(x => x.data_pagamento));
    // O que já está no Registro e NÃO será refeito (classificado, ou fora dos dias escolhidos): conta como presente e não é trazido de novo — mas o dia continua sendo processado (novas diferenças são tratadas).
    const apagarSet = new Set(apagar), presentes = (ant.data || []).filter(x => !apagarSet.has(x.id) && x.status_conciliacao !== 'ignorado');
    const trazidas = new Set(presentes.map(x => String(x.hash_dedup || '').split('#')[0])), presenteDia = {}; // 'flc123#c456' = pedaço (por pessoa) da linha 123 do extrato
    presentes.forEach(x => { presenteDia[x.data_pagamento] = (presenteDia[x.data_pagamento] || 0) + cents(x.valor_saida) - cents(x.valor_entrada); });
    const rejeitadas = new Set((ant.data || []).filter(x => x.status_conciliacao === 'ignorado').map(x => String(x.hash_dedup || '').split('#')[0]));
    // 2) Fluxo (Registro) por dia, e saídas do extrato por dia
    const fxr = await todosPorId(() => {
      let q = _supaClient.from('lancamentos_extrato').select('id,data_pagamento,valor_saida,historico_bancario,status_conciliacao').eq('empresa_eid', EID()).eq('conta_bancaria_id', conta).eq('fonte', 'fluxo').gt('valor_saida', 0).not('status_conciliacao', 'in', '(ignorado,reabsorvido,referencia)');
      const de0 = p.de ? sh(p.de, -3) : '', ate0 = p.ate ? sh(p.ate, 3) : '';
      if (de0) q = q.gte('data_pagamento', de0); if (ate0) q = q.lte('data_pagamento', ate0);
      return q;
    });
    const fx = fxr.data || [];
    const fluxoDia = {}; fx.forEach(f => { (fluxoDia[f.data_pagamento] = fluxoDia[f.data_pagamento] || []).push({ id: f.id, c: cents(f.valor_saida), usado: false, h: String(f.historico_bancario || ''), cls: f.status_conciliacao === 'conciliado' || f.status_conciliacao === 'parcial', nome: String(f.historico_bancario || '').split(' | ')[0].slice(0, 60) }); });
    // ICMS PARTILHADO: o valor certo é o da aba ICMS (guia). A mesma NF pode ter MAIS DE UMA linha na aba (ex.: Partilhado + ST, comum em Alagoas) e pode ser paga em duas guias:
    // cada linha do Fluxo casa com UMA linha da aba (a de valor mais próximo, até R$ 1,00) e cada linha da aba é usada uma só vez. Sem par claro, o valor não é mexido.
    const ajustesIcms = [], icmsOk = new Set();
    if (typeof _lancctbIcmsLer === 'function') {
      const cacheIcms = {}, lerIcms = m => { if (!(m in cacheIcms)) { try { cacheIcms[m] = _lancctbIcmsLer(EID(), m) || []; } catch (e) { cacheIcms[m] = []; } } return cacheIcms[m]; };
      const porNf = {}, itens = [];
      Object.keys(fluxoDia).filter(d => (!p.de || d >= p.de) && (!p.ate || d <= p.ate) && (!diasSel || diasSel.has(d))).forEach(d => fluxoDia[d].forEach(x => {
        if (x.cls || !/PARTILHAD/i.test(x.h)) return; const m = x.h.match(/N[úu]mero\s+(\d+)/); if (!m) return;
        const mes = d.slice(0, 7), ant = new Date(d.slice(0, 4), +d.slice(5, 7) - 2, 1), mesAnt = ant.getFullYear() + '-' + String(ant.getMonth() + 1).padStart(2, '0');
        if (!porNf[m[1]]) { porNf[m[1]] = []; [mes, mesAnt].forEach(k => lerIcms(k).forEach(z => { if (String(z.doc).replace(/\D/g, '') === m[1] && !porNf[m[1]].some(y => y.id === z.id)) porNf[m[1]].push({ id: z.id, tipo: z.tipo, uf: String(z.uf || '').toUpperCase(), v: cents(z.valor), usada: false }); })); }
        itens.push({ x, d, nf: m[1], uf: (x.h.match(/PARTILHAD[^|\/]*\/([A-Z]{2})\b/) || [])[1] || '' });
      }));
      const casa = (it, exato) => { const L = (porNf[it.nf] || []).filter(r => !r.usada && r.v && !(it.uf && r.uf && r.uf !== it.uf));   /* trava por estado: a linha da aba ICMS precisa ser da mesma UF do Fluxo */ let best = null; L.forEach(r => { const dif = Math.abs(r.v - it.x.c); if (exato ? dif === 0 : dif <= 100) if (!best || dif < best.dif) best = { r, dif }; }); return best; };
      itens.forEach(it => { const b = casa(it, true); if (b) { b.r.usada = true; it.fim = b.r; icmsOk.add(it.x.id); } });                // 1º: quem já tem o valor exato de uma linha da aba
      // O extrato manda: se o banco mostra uma saída de valor EXATAMENTE igual ao da linha do Fluxo naquele dia, o valor do Fluxo está certo e NÃO sobe para o da aba ICMS (pedido 11/11/2026: DUA SEFAZ ES 12,04 virou 12,18)
      const extExato = {}; ref.filter(r => Number(r.valor_saida) > 0 && !trazidas.has('flc' + r.id)).forEach(r => { const k = r.data_pagamento + '|' + cents(r.valor_saida); extExato[k] = (extExato[k] || 0) + 1; });
      itens.forEach(it => { if (it.fim) return; const kx = it.d + '|' + it.x.c; if (extExato[kx] > 0) { extExato[kx]--; return; } const b = casa(it, false); if (!b) return; b.r.usada = true; it.fim = b.r; icmsOk.add(it.x.id); if (b.r.v > it.x.c) { /* só sobe quando a aba ICMS é MAIOR; pago a mais = juros de mora (Processar Tributos separa na conta padrão) */ ajustesIcms.push({ id: it.x.id, dia: it.d, de: it.x.c, para: b.r.v, nome: it.x.nome, nf: it.nf, tipo: b.r.tipo, linhas: (porNf[it.nf] || []).length }); it.x.c = b.r.v; } });
    }
    const extDia = {};
    ref.filter(r => Number(r.valor_saida) > 0).forEach(r => { const ja = trazidas.has('flc' + r.id); (extDia[r.data_pagamento] = extDia[r.data_pagamento] || []).push({ r, c: cents(r.valor_saida), cat: catExtrato(r.historico_bancario), explicada: ja, via: ja ? 'já trazida' : '' }); });
    const dias = Object.keys(extDia).sort();
    const livres = d => (fluxoDia[d] || []).filter(x => !x.usado);
    const casavel = l => l.cat === 'sispag' || l.cat === 'outros';
    // passada A: mesmo dia, mesmo valor
    root.__flEtapa = 'casando por valor igual, dia a dia'; await new Promise(r => setTimeout(r, 0));
    dias.forEach(d => extDia[d].slice().sort((a, b) => b.c - a.c).forEach(l => { if (!casavel(l) && l.cat !== 'banco' && !(l.cat === 'aplic' && cfg().fluxoLancamento)) return; /* Rufato: o Fluxo já traz a aplicação (ex.: 'CDB FACIL BRADESCO / APLICACAO CDB') — mesma data e valor = mesma saída, não traz de novo */ /* imposto/tarifa do banco também casa quando o valor é IGUAL ao de uma linha do Fluxo no mesmo dia (ex.: 'Contr Imp' = pagamento de importação já lançado no Fluxo) */ const f = livres(d).find(x => x.c === l.c); if (f) { f.usado = true; l.explicada = true; l.via = 'mesmo valor'; } }));
    // passada G — GNRE/ICMS PARTILHADO POR ESTADO, EM SOMA (pedido do usuário 18/11/2026): vários estados (Maranhão, Piauí...) juntam várias notas numa guia só, com juros; o valor de cada nota NÃO é mexido.
    // 1º) pagamento cujo convênio diz o estado (MT, MS, TO, AC): bate com a SOMA do Fluxo daquele estado no dia. 2º) pagamento sem estado ("ON LINE"): descobre por eliminação entre os estados que sobraram — só vale se existir UMA única distribuição que feche.
    // A diferença (juros/desconto) fica no fechamento do dia (Conciliação explicada); nada é gravado aqui, só marca o que já está coberto. Só dias ≥ out/2026, não fechados.
    const gnreEstados = [], gnreAjustes = [];
    try {
      const UFV = ' AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO ';
      const ufFx = h => { const m = String(h || '').toUpperCase().match(/\/([A-Z]{2}) - /); if (m && UFV.indexOf(' ' + m[1] + ' ') >= 0) return m[1]; return typeof _lancctbUfDoTexto === 'function' ? _lancctbUfDoTexto(h) : ''; };
      const ufPg = h => typeof _lancctbUfDoTexto === 'function' ? _lancctbUfDoTexto(h) : '';
      const tolDe = sf => Math.max(150, Math.round(sf * 0.04));
      dias.filter(d => !diasFechados.has(d) && (!DESDE_ALT() || d >= DESDE_ALT())).forEach(d => {
        const P = extDia[d].filter(l => !l.explicada && casavel(l) && /GNRE|DUA |SEFAZ/i.test(l.r.historico_bancario || ''));
        const F = livres(d).filter(x => /GNRE|PARTILHAD/i.test(x.h || '')); if (!P.length || !F.length) return;
        const grp = {}; F.forEach(x => { const u = ufFx(x.h); if (u) (grp[u] = grp[u] || []).push(x); });
        const soma = a => a.reduce((t, x) => t + x.c, 0), feitos = new Set();
        const fecha = (u, pags) => { const sf = soma(grp[u]), sp = soma(pags); pags.forEach(l => { l.explicada = true; l.via = 'GNRE ' + u + ' (soma do estado)'; }); grp[u].forEach(x => { x.usado = true; }); feitos.add(u); gnreEstados.push({ dia: d, uf: u, pags: pags.map(l => l.c), fluxo: grp[u].length, fluxoSoma: sf, dif: sp - sf }); };
        // 1º: pagamentos que dizem o estado
        const porUf = {}; P.forEach(l => { const u = ufPg(l.r.historico_bancario); if (u) (porUf[u] = porUf[u] || []).push(l); });
        Object.keys(porUf).forEach(u => { if (!grp[u]) return;
          // mesma quantidade de pagamentos e de notas do estado: casa NOTA A NOTA na ordem do valor (pedido do usuário 18/11/2026: 4,91↔4,80, 16,06↔15,72, 20,84↔20,40 do ES). O pago é igual ou maior (juros); o valor da nota sobe para o pago e o Processar Tributos separa a diferença em Juros.
          const pgs = porUf[u].slice().sort((a, b) => a.c - b.c), fls = grp[u].slice().sort((a, b) => a.c - b.c);
          if (pgs.length === fls.length && pgs.every((l, i) => { const dd = l.c - fls[i].c; return dd >= 0 && dd <= Math.max(100, Math.round(fls[i].c * 0.1)); })) {
            pgs.forEach((l, i) => { l.explicada = true; l.via = 'GNRE ' + u + ' (nota a nota)'; fls[i].usado = true; if (l.c !== fls[i].c) gnreAjustes.push({ x: fls[i], d, para: l.c }); });
            feitos.add(u); gnreEstados.push({ dia: d, uf: u, pags: pgs.map(l => l.c), fluxo: fls.length, fluxoSoma: soma(fls), dif: soma(pgs) - soma(fls) }); return;
          }
          const sp = soma(porUf[u]), sf = soma(grp[u]); if (Math.abs(sp - sf) <= tolDe(sf)) fecha(u, porUf[u]); });
        // 2º: pagamentos sem estado × estados que sobraram
        const U = P.filter(l => !l.explicada && !ufPg(l.r.historico_bancario)).sort((a, b) => b.c - a.c), G = Object.keys(grp).filter(u => !feitos.has(u));
        if (!U.length || !G.length || U.length > 14 || G.length > 14) return;
        const alvo = G.map(u => soma(grp[u])), tol = alvo.map(tolDe), acc = G.map(() => 0), qtd = G.map(() => 0), atual = [], sols = []; let nos = 0;
        const rec = i => {
          if (sols.length > 400 || ++nos > 300000) return;
          if (i === U.length) { for (let g = 0; g < G.length; g++) if (qtd[g] && Math.abs(acc[g] - alvo[g]) > tol[g]) return; let cost = 0; for (let g = 0; g < G.length; g++) if (qtd[g]) cost += Math.abs(acc[g] - alvo[g]); sols.push({ a: atual.slice(), cost }); return; }
          for (let g = 0; g < G.length; g++) { if (acc[g] + U[i].c > alvo[g] + tol[g]) continue; acc[g] += U[i].c; qtd[g]++; atual[i] = g; rec(i + 1); acc[g] -= U[i].c; qtd[g]--; }
        };
        rec(0);
        if (!sols.length || sols.length > 400 || nos > 300000) return; sols.sort((x, y) => x.cost - y.cost); if (sols.length > 1 && !(sols[1].cost - sols[0].cost >= 30 && sols[1].cost >= sols[0].cost * 1.5)) return;   /* só vale a distribuição que fecha claramente melhor que qualquer outra */
        G.forEach((u, g) => { const pags = U.filter((l, i) => sols[0].a[i] === g); if (pags.length) fecha(u, pags); });
      });
    } catch (e) { console.warn('Passada G (GNRE por estado):', e); }
    // passada A2 (tributos): o cliente erra centavos (até R$ 1,00) em IPTU/ICMS/IRPJ/CSLL/PIS/COFINS/FGTS...: a saída do extrato casa com a linha do Fluxo de imposto de valor MUITO próximo.
    // O pagador que já teve esse ajuste fica na memória (fl_tol_pagadores_163) e passa a valer mesmo sem a palavra do imposto no nome.
    const TRIB = /IPTU|PREFEITURA|ICMS|IRPJ|CSLL|\bPIS\b|COFINS|FGTS|\bGPS\b|DARF|GNRE|\bINSS\b|\bISS\b|IMPOSTO|TRIBUT|\bDAS\b|\bGP\d/i;
    const chavePag = h => String(h || '').split(' | ')[0].toUpperCase().replace(/[0-9]+/g, '').replace(/[^A-Z ]/g, ' ').replace(/\s+/g, ' ').trim();
    let tolMem = {}; try { tolMem = S.g('fl_tol_pagadores_' + EID()) || {}; } catch (e) {}
    const ajustesCent = [];
    gnreAjustes.forEach(a => ajustesCent.push({ id: a.x.id, dia: a.d, de: a.x.c, para: a.para, nome: a.x.nome, chave: chavePag(a.x.h), h: a.x.h }));   // passada G (nota a nota): o valor sobe para o pago; a diferença é juros
    root.__flEtapa = 'casando somas de várias linhas'; await new Promise(r => setTimeout(r, 0));
    dias.forEach(d => extDia[d].filter(l => !l.explicada && casavel(l)).sort((a, b) => b.c - a.c).forEach(l => {
      let melhor = null;
      livres(d).forEach(x => { if (x.cls) return; const dif = Math.abs(x.c - l.c); if (dif === 0 || dif > 100) return; if (typeof _lancctbUfConflita === 'function' && _lancctbUfConflita(l.r.historico_bancario, x.h)) return; /* trava por estado: GNRE de um estado não ajusta centavos de outro */ if (!(TRIB.test(x.h) || tolMem[chavePag(x.h)])) return; if (!melhor || dif < melhor.dif) melhor = { x, dif }; });
      if (melhor) { melhor.x.usado = true; l.explicada = true; l.via = 'tributo (centavos)'; if (!icmsOk.has(melhor.x.id)) ajustesCent.push({ id: melhor.x.id, dia: d, de: melhor.x.c, para: l.c, nome: melhor.x.nome, chave: chavePag(melhor.x.h), h: melhor.x.h }); }
    }));
    // passada A3 (15/12/2026, pedido do dono): o cliente DIGITA o valor errado no Fluxo (ex.: SPAL 210,08, mas o extrato/comprovante pagou 214,53). Em vez de lançar uma "Conciliação" de diferença,
    // corrige o valor da linha do Fluxo para o que o banco pagou. Só quando é nítido: mesmo dia, o NOME do favorecido aparece nos dois lados, é a ÚNICA linha livre do Fluxo com esse nome e o ÚNICO pagamento
    // sem explicação com esse nome no extrato, e NÃO há limite de diferença (gente inverte dígitos: 1.052,30 virou 1.025,30; dono 15/12/2026). Vale também no automático. Fica no log "Valores alterados" (de → para) e dá para desfazer por lá.
    const PALAVRA_COMUM = /^(SISPAG|BOLETO|PAGO|PAGAMENTO|PIX|TED|DOC|LTDA|EIRELI|COMERCIO|COMERCIAL|INDUSTRIA|INDUSTRIAL|IND|BRASILEIRA|BRASIL|SERVICOS|PRESTACAO|FORNECEDOR|FORNECEDORES|CONTA|BANCO|ITAU|UNIBANCO|EMPRESA|SEGUROS|COMPANHIA|GERAIS|DEBITO|CREDITO|TRIBUTOS|IMPOSTO|FOLHA|SALARIOS|SALARIO|NOTA|NF|DUPLICATA|DUPLICATAS|PARCELA|NUMERO|DOC|CNPJ|CPF|APLIC|APLICACAO)$/;
    const toksNome = t => new Set(String(t || '').toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Z ]/g, ' ').split(/\s+/).filter(w => w.length >= 4 && !PALAVRA_COMUM.test(w)));
    const compartilha = (A, B) => [...A].some(w => B.has(w));
    dias.forEach(d => {
      const pend = extDia[d].filter(l => !l.explicada && casavel(l));
      pend.forEach(l => {
        if (l.explicada) return; const tl = toksNome(l.r.historico_bancario); if (!tl.size) return;
        const cand = livres(d).filter(x => x.c !== l.c && compartilha(tl, toksNome(x.nome)));   // inclui linha já classificada: nesse caso o lançamento é desfeito (estornado) e a linha volta a pendente com o valor certo; o Processar Pagamentos classifica de novo
        if (cand.length !== 1) return; const x = cand[0];
        if (pend.filter(o => o !== l && !o.explicada && compartilha(toksNome(o.r.historico_bancario), toksNome(x.nome))).length) return;   // mais de um pagamento do mesmo favorecido no dia: ambíguo, fica para o dono
        if (livres(d).some(o => o !== x && o.c === l.c)) return;   // existe outra linha do Fluxo com o valor exato: não é erro de digitação
        x.usado = true; l.explicada = true; l.via = 'valor do Fluxo corrigido pelo extrato';
        ajustesCent.push({ id: x.id, dia: d, de: x.c, para: l.c, nome: x.nome, chave: chavePag(x.h), h: x.h, nomeUnico: true, desclassificar: !!x.cls });
        x.c = l.c;   // o fechamento do dia (logo abaixo) já enxerga o valor corrigido: não lança Conciliação de diferença
      });
    });
    // passada B: mesmo dia, a saída do extrato = SOMA exata de linhas do Fluxo (qualquer tipo, menos aplicação/tarifa)
    dias.forEach(d => extDia[d].filter(l => !l.explicada && casavel(l)).sort((a, b) => b.c - a.c).forEach(l => {
      const it = livres(d); if (!it.length) return; const sel = exatoSubset(it, l.c); if (sel) { sel.forEach(k => { it[k].usado = true; }); l.explicada = true; l.via = 'soma de ' + sel.length; }
    }));
    // passada B2 (inverso): UMA linha do Fluxo = SOMA exata de várias saídas Sispag do extrato do mesmo dia (ex.: folha pagos um a um no extrato e lançados juntos no Fluxo)
    const gruposDia = {}, composicoes = [];
    dias.forEach(d => livres(d).sort((a, b) => b.c - a.c).forEach(f => {
      const cand = extDia[d].filter(l => !l.explicada && l.cat === 'sispag'); if (cand.length < 2) return;
      const sel = exatoSubset(cand, f.c); if (!sel || sel.length < 2) return;
      sel.forEach(k => { cand[k].explicada = true; cand[k].via = 'soma p/ 1 do Fluxo'; }); f.usado = true;
      (gruposDia[d] = gruposDia[d] || []).push({ v: f.c, n: f.nome, qtd: sel.length });
      // folha/adiantamento (A01-SALARIOS) = soma EXATA de vários Sispag Salários: vira pagamento composto (1 crédito do banco com o valor cheio + 1 débito por Sispag)
      if (/A01-SALARIO|FOLHA|ADIANTAMENTO/i.test(f.h || '')) composicoes.push({ id: f.id, dia: d, total: f.c, nome: f.nome, partes: sel.map(k => ({ c: cand[k].c, h: String(cand[k].r.historico_bancario || 'Sispag Salários') })) });
    }));
    // passada C: dia próximo (±3): valor igual, depois soma de linhas de UM mesmo dia
    let outroDia = 0;
    root.__flEtapa = 'procurando pagamentos de dias vizinhos'; await new Promise(r => setTimeout(r, 0));
    dias.forEach(d => extDia[d].filter(l => !l.explicada && casavel(l)).forEach(l => { for (const dd of [-1, 1, -2, 2, -3, 3]) { const f = livres(sh(d, dd)).find(x => x.c === l.c); if (f) { f.usado = true; l.explicada = true; l.via = 'dia ' + (dd > 0 ? '+' : '') + dd; if (Math.abs(dd) <= 3) { l.fx = f; l.fxDia = sh(d, dd); } outroDia++; return; } } }));   // até 3 dias (Karater 14/12/2026: fluxo no sábado 07, banco pagou na segunda 09)
    dias.forEach(d => extDia[d].filter(l => !l.explicada && casavel(l)).forEach(l => { for (const dd of [-1, 1, -2, 2, -3, 3]) { const it = livres(sh(d, dd)); if (!it.length) continue; const sel = exatoSubset(it, l.c); if (sel) { sel.forEach(k => { it[k].usado = true; }); l.explicada = true; l.via = 'soma dia ' + dd; outroDia++; return; } } }));
    // passada D (pedido do usuário 17/11/2026, Fast Lube BB 22/09: GNRE de R$ 13,42 — o banco pagou no dia 22 e o Fluxo lançou no dia 23, e o botão trouxe a linha do extrato no dia 22, ficando repetida):
    // quando o MESMO valor exato está no Fluxo 1 a 3 dias antes/depois (fim de semana/feriado) e aquele outro dia NÃO precisa dele (a linha ficou sem par lá), a data da linha do Fluxo passa para o dia do banco — em vez de trazer uma linha repetida.
    // Só linha do Fluxo ainda NÃO classificada, só em dia que está entre os escolhidos e não conciliado; fica registrado em 📅 Datas alteradas. Se não puder mexer, cai no comportamento de antes (traz do extrato).
    const movidas = [];
    for (const d of dias) for (const l of extDia[d]) {
      if (!l.fx || !l.explicada || !/^dia [+-][1-3]$/.test(l.via || '')) continue;
      const f = l.fx, d0 = l.fxDia;
      if (f.cls || diasFechados.has(d0) || (diasSel && !diasSel.has(d0)) || (p.de && d0 < p.de) || (p.ate && d0 > p.ate) || (DESDE_ALT() && (d0 < DESDE_ALT() || d < DESDE_ALT()))) continue;
      if (!simular) { const u = await _supaClient.from('lancamentos_extrato').update({ data_pagamento: d }).eq('id', f.id).eq('fonte', 'fluxo').eq('status_conciliacao', 'pendente').select('id'); if (u.error || !(u.data || []).length) continue; }
      fluxoDia[d0] = (fluxoDia[d0] || []).filter(x => x !== f); (fluxoDia[d] = fluxoDia[d] || []).push(f);
      l.via = 'data do Fluxo corrigida'; movidas.push({ id: f.id, v: f.c, h: f.h, n: f.nome, de: d0, para: d });
    }
    if (!simular && movidas.length) { try { gravarLogData(movidas.map(m => ({ id: m.id, em: new Date().toISOString(), por: quemFez(), conta, fonte: 'fluxo', v: -m.v / 100, h: String(m.h || '').slice(0, 200), de: m.de, para: m.para, via: 'Trazer pagamentos: o banco pagou neste dia (valor exato)' }))); } catch (e) {} }
    // passada D2 (15/12/2026, pedido do dono — Super Troca 166, Sabesp R$ 163,96: o Fluxo lançou no dia 16, o banco pagou no dia 4): quando o extrato tem uma saída SEM explicação e existe, no MESMO MÊS e em OUTRO dia, uma linha
    // livre do Fluxo com o MESMO valor exato e o MESMO favorecido (palavra do nome em comum), sendo UMA só de cada lado, a data da linha do Fluxo passa para o dia do banco — em vez de trazer a linha do extrato e depois lançar
    // uma "Conciliação" de ajuste no dia do Fluxo. Se a linha do Fluxo já estava classificada, a classificação é desfeita antes (o Processar Pagamentos classifica de novo). Nunca mexe em dia conciliado/fechado. Fica em 📅 Datas alteradas.
    const movidasD2 = [];
    try {
      // "dia fechado" aqui = só o dia que já recebeu uma Conciliação (ajuste) classificada. Dia que apenas tem aplicação/tarifa classificada ainda aceita a correção de uma linha PENDENTE do Fluxo (teste real: Sabesp, Super Troca 11/2026)
      const diasComAjuste = new Set((ant.data || []).filter(x => x.fonte === 'conciliacao' && (x.status_conciliacao === 'conciliado' || x.status_conciliacao === 'parcial')).map(x => x.data_pagamento));
      const mesDe = s => String(s).slice(0, 7), diasFx = Object.keys(fluxoDia);
      for (const d of dias) {
        if (diasComAjuste.has(d) || (diasSel && !diasSel.has(d)) || (DESDE_ALT() && d < DESDE_ALT())) continue;
        for (const l of extDia[d].filter(z => !z.explicada && casavel(z))) {
          const tl = toksNome(l.r.historico_bancario); if (!tl.size) continue;
          const cands = []; diasFx.forEach(d2 => { if (d2 === d || mesDe(d2) !== mesDe(d) || diasComAjuste.has(d2) || (diasSel && !diasSel.has(d2)) || (p.de && d2 < p.de) || (p.ate && d2 > p.ate) || (DESDE_ALT() && d2 < DESDE_ALT())) return; livres(d2).forEach(x => { if (x.c === l.c && !icmsOk.has(x.id) && compartilha(tl, toksNome(x.nome))) cands.push({ x, d2 }); }); });
          if (cands.length !== 1) continue; const { x, d2 } = cands[0];
          // o pagamento também tem que ser único: outro pagamento sem explicação, de outro dia do mês, com o mesmo valor e favorecido, deixa em dúvida
          const outroPag = []; dias.forEach(dx => { if (dx === d || mesDe(dx) !== mesDe(d)) return; extDia[dx].forEach(z => { if (!z.explicada && casavel(z) && z.c === l.c && compartilha(toksNome(z.r.historico_bancario), toksNome(x.nome))) outroPag.push(z); }); });
          if (outroPag.length) continue;
          if (!simular) {
            if (x.cls && typeof _lancctbDesconciliarPorId === 'function') { try { await _lancctbDesconciliarPorId(x.id, true); } catch (e) { console.warn('desfazer classificação antes de corrigir a data', e); continue; } }
            const u = await _supaClient.from('lancamentos_extrato').update({ data_pagamento: d }).eq('id', x.id).eq('fonte', 'fluxo').eq('status_conciliacao', 'pendente').select('id'); if (u.error || !(u.data || []).length) continue;
          }
          fluxoDia[d2] = (fluxoDia[d2] || []).filter(k => k !== x); (fluxoDia[d] = fluxoDia[d] || []).push(x); x.usado = true; x.cls = false;
          l.explicada = true; l.via = 'data do Fluxo corrigida (favorecido único)'; movidasD2.push({ id: x.id, v: x.c, h: x.h, n: x.nome, de: d2, para: d });
        }
      }
    } catch (e) { console.warn('Passada D2 (data do Fluxo por favorecido único):', e); }
    if (!simular && movidasD2.length) { try { gravarLogData(movidasD2.map(m => ({ id: m.id, em: new Date().toISOString(), por: quemFez(), conta, fonte: 'fluxo', v: -m.v / 100, h: String(m.h || '').slice(0, 200), de: m.de, para: m.para, via: 'Trazer pagamentos: o extrato mostra este pagamento em outro dia do mês (mesmo valor e favorecido)' }))); } catch (e) {} }
    // passada E (pedidos do usuário 18/11/2026, Fast Lube Itaú × BB; vale por dia ou pelo mês inteiro): ANTES de justificar uma sobra do Fluxo, procura onde o pagamento realmente está no extrato:
    //  1º o mesmo dia no OUTRO banco; 2º dias vizinhos (±1, ±2, ±3) no PRÓPRIO banco; 3º dias vizinhos no OUTRO banco. Só vale se aquele dia/banco AINDA FAZ FALTA do valor exato (o extrato tem a saída e nenhuma linha do Registro a cobre).
    // Mesmo banco = corrige a DATA da linha (só linha não classificada); outro banco = manda a linha para lá (classificada também; a conta do banco na classificação vai junto) e acerta a data se for outro dia.
    // Nunca mexe em dia conciliado/fechado, nem em mês anterior a out/2026. Tudo fica em 🏦 Bancos alterados / 📅 Datas alteradas.
    const trocas = [];
    try {
      const bancos = ctIds(), outras = bancos.filter(o => String(o) !== String(conta));
      const cand = [];
      Object.keys(fluxoDia).filter(d => (!p.de || d >= p.de) && (!p.ate || d <= p.ate) && (!diasSel || diasSel.has(d)) && !diasFechados.has(d) && (!DESDE_ALT() || d >= DESDE_ALT())).forEach(d => livres(d).forEach(x => { if (!icmsOk.has(x.id)) cand.push({ x, d }); }));
      if (cand.length) {
        const dmin = cand.reduce((a2, k) => (k.d < a2 ? k.d : a2), cand[0].d), dmax = cand.reduce((a2, k) => (k.d > a2 ? k.d : a2), cand[0].d), cap = {};
        for (const o of bancos) {
          const r = await todosPorId(() => _supaClient.from('lancamentos_extrato').select('id,data_pagamento,valor_saida,fonte,status_conciliacao').eq('empresa_eid', EID()).eq('conta_bancaria_id', o).gt('valor_saida', 0).gte('data_pagamento', sh(dmin, -3)).lte('data_pagamento', sh(dmax, 3)));
          (r.data || []).forEach(z => {
            if (String(o) === String(conta) && (!diasSel || diasSel.has(z.data_pagamento))) return;   // dias que este botão está processando já foram tratados nas passadas acima
            const k = o + '|' + z.data_pagamento + '|' + cents(z.valor_saida);
            if (z.status_conciliacao === 'referencia') cap[k] = (cap[k] || 0) + 1; else if (['fluxo', 'extrato_compl'].includes(z.fonte) && !['ignorado', 'reabsorvido'].includes(z.status_conciliacao)) cap[k] = (cap[k] || 0) - 1;
          });
        }
        const ordemDias = [-1, 1, -2, 2, -3, 3], opcoes = d => [].concat(outras.map(o => [o, d]), ordemDias.map(k => [conta, sh(d, k)]), ...outras.map(o => ordemDias.map(k => [o, sh(d, k)])));
        const planos = [];
        cand.sort((a2, b2) => b2.x.c - a2.x.c).forEach(({ x, d }) => {
          for (const [bk, dia] of opcoes(d)) {
            if (DESDE_ALT() && dia < DESDE_ALT()) continue;
            if (String(bk) === String(conta) && x.cls) continue;                       // trocar só a data de linha já classificada mexeria na contabilização: não
            const k = bk + '|' + dia + '|' + x.c; if ((cap[k] || 0) <= 0) continue;
            cap[k]--; planos.push({ x, d, bk, dia }); return;
          }
        });
        for (const { x, d, bk, dia } of planos) {
          const mesmoBanco = String(bk) === String(conta), linha = { id: x.id, conta_bancaria_id: conta, data_pagamento: d, valor_saida: x.c / 100, valor_entrada: 0, historico_bancario: x.h };
          if (!simular) {
            if (await diaFechadoNoBanco(bk, dia)) continue;
            if (mesmoBanco) {
              const u = await _supaClient.from('lancamentos_extrato').update({ data_pagamento: dia }).eq('id', x.id).eq('fonte', 'fluxo').eq('status_conciliacao', 'pendente').select('id'); if (u.error || !(u.data || []).length) continue;
              try { gravarLogData([{ id: x.id, em: new Date().toISOString(), por: quemFez(), conta, fonte: 'fluxo', v: -x.c / 100, h: String(x.h || '').slice(0, 200), de: d, para: dia, via: 'Trazer pagamentos: o extrato mostra este pagamento em outro dia (valor exato)' }]); } catch (e) {}
            } else {
              const f = await trocarBancoLinhas([linha], bk, 'automático (Trazer pagamentos: o extrato do outro banco mostra esta saída)', dia !== d ? dia : ''); if (!f.length) continue;
            }
          }
          x.usado = true; trocas.push({ id: x.id, v: x.c, n: x.nome, h: x.h, dia: d, diaNovo: dia, de: conta, para: bk });
        }
      }
    } catch (e) { console.warn('Passada E (banco/dia vizinho):', e); }
    // 3) o que sobra
    const rel = { linhasAdicionadas: 0, conciliacoes: [], excessos: [], explicadas: 0, outroDia, dias: dias.length, fechados: [...diasFechados].length, detalhe: [] };
    dias.forEach(d => {
      const ls = extDia[d];
      const ent = { dia: d, total: ls.length, cobertas: 0, add: [], conc: null, excesso: [], grupos: gruposDia[d] || [], movidas: movidas.filter(m => m.para === d), trocas: trocas.filter(t => t.dia === d) }; rel.detalhe.push(ent);
      const sobra = ls.filter(l => !l.explicada), diretas = sobra.filter(l => !casavel(l)), pend = sobra.filter(l => casavel(l)), R = livres(d);
      const adiciona = l => { if (rejeitadas.has('flc' + l.r.id)) { ent.ignoradas = (ent.ignoradas || 0) + 1; ent.ignV = (ent.ignV || 0) + l.c; return; } novas.push({ r: l.r, fonte: 'extrato_compl', pref: 'flc' }); rel.linhasAdicionadas++; ent.add.push({ v: l.c, h: String(l.r.historico_bancario || '') }); };
      diretas.forEach(adiciona);                                  // aplicações, tarifas, IOF, impostos do banco: só existem no extrato
      const Lp = pend.reduce((a, l) => a + l.c, 0), Rs = R.reduce((a, l) => a + l.c, 0);
      if (pend.length && !R.length) pend.forEach(adiciona);       // sobra do extrato e nada sobrando no Fluxo: só está no extrato
      else if (pend.length && R.length) {
        const dif = Lp - Rs;
        const grupoOk = () => { pend.forEach(l => { l.explicada = true; l.via = 'grupo'; }); };
        if (dif === 0) { grupoOk(); R.forEach(x => { x.usado = true; }); }          // o que sobrou dos dois lados fecha exatamente
        else if (dif < 0) {
          const selR = exatoSubset(R, Lp);                                           // existe um subconjunto do Fluxo que fecha com TODO o extrato pendente?
          if (selR) {
            grupoOk(); const us = new Set(selR); R.forEach((x, i) => { if (us.has(i)) x.usado = true; });
            const R2 = R.filter((x, i) => !us.has(i));
            if (R2.length) { rel.excessos.push({ dia: d, dif: -R2.reduce((a, x) => a + x.c, 0), ls: 0, rs: R2.reduce((a, x) => a + x.c, 0), fluxo: R2.length }); ent.excesso = R2.map(x => ({ v: x.c, n: x.nome })); }
          } else { rel.excessos.push({ dia: d, dif, ls: Lp, rs: Rs, fluxo: R.length }); ent.excesso = R.map(x => ({ v: x.c, n: x.nome })); ent.sobraSispag = Lp; }
        } else {
          const selP = exatoSubset(pend, Rs);                                        // existe um subconjunto do extrato pendente que fecha com TODO o Fluxo sem par?
          if (selP) { R.forEach(x => { x.usado = true; }); const us = new Set(selP); pend.forEach((l, i) => { if (us.has(i)) { l.explicada = true; l.via = 'grupo'; } else adiciona(l); }); }
          else {
            const hist = nomeCat(pend) + ' (extrato: ' + listaValores(pend.map(l => l.c), 60) + '; soma do Fluxo de Caixa: ' + listaValores(R.map(x => x.c), 60) + '; diferença ' + fmt(dif / 100) + ')';
            if (rejeitadas.has('flkk' + d + '|' + dif)) ent.ignoradas = (ent.ignoradas || 0) + 1;
            else {
              novas.push({ r: { id: 'k' + d + '|' + dif, data_pagamento: d, valor_saida: dif / 100, valor_entrada: 0, historico_bancario: hist, documento: null, informacao: null }, fonte: 'conciliacao', pref: 'flk' }); rel.linhasAdicionadas++;
              rel.conciliacoes.push({ dia: d, dif, ls: Lp, rs: Rs, hist }); ent.conc = { dif, ls: Lp, rs: Rs, hist, sisp: pend.map(l => ({ v: l.c, h: String(l.r.historico_bancario || '') })), fluxo: R.map(x => ({ v: x.c, n: x.nome })) };
            }
          }
        }
      } else if (!pend.length && R.length) { rel.excessos.push({ dia: d, dif: -Rs, ls: 0, rs: Rs, fluxo: R.length }); ent.excesso = R.map(x => ({ v: x.c, n: x.nome })); }
      ent.cobertas = ls.filter(l => l.explicada).length; rel.explicadas += ent.cobertas;
      ent.outroDia = ls.filter(l => /^(dia|soma dia)/.test(l.via || '')).map(l => ({ v: l.c, h: String(l.r.historico_bancario || ''), via: l.via }));
    });
    // FECHAMENTO DO DIA: o que o extrato pagou no dia × o que o Registro terá (Fluxo + linhas trazidas). Qualquer diferença vira UMA linha de Conciliação (saída se faltou, entrada se sobrou), explicada no histórico — o saldo do dia passa a bater.
    dias.forEach(d => {
      const ent = rel.detalhe.find(x => x.dia === d); if (!ent) return;
      const A = extDia[d].reduce((a, l) => a + l.c, 0), regF = (fluxoDia[d] || []).reduce((a, x) => a + x.c, 0);
      const regN = novas.filter(n => n.r.data_pagamento === d && (n.fonte === 'extrato_compl' || n.fonte === 'conciliacao')).reduce((a, n) => a + cents(n.r.valor_saida) - cents(n.r.valor_entrada), 0);
      const dif = A - regF - regN - (presenteDia[d] || 0) - (ent.ignV || 0); if (!dif) return;
      // diferença = EXATAMENTE pagamentos do extrato que o Fluxo só tinha em OUTRO dia: traz esses pagamentos do extrato como eles são (histórico do próprio Sispag), sem 'Conciliação' nem explicação
      if (dif > 0) {
        const cand = extDia[d].filter(l => /^(dia|soma dia|soma de|soma p\/ 1|grupo)/.test(l.via || '')), selX = cand.length ? exatoSubset(cand, dif) : null;
        if (selX) { selX.forEach(k => { const l = cand[k]; if (rejeitadas.has('flc' + l.r.id)) { ent.ignoradas = (ent.ignoradas || 0) + 1; return; } novas.push({ r: l.r, fonte: 'extrato_compl', pref: 'flc' }); rel.linhasAdicionadas++; ent.add.push({ v: l.c, h: String(l.r.historico_bancario || '') }); l.via = 'trazida (valor exato)'; }); return; }
        // (13/11/2026, Fast Lube 17/08: Sispag Tributos 85.342,80 + 165,00 + 631,08 viraram uma "Conciliação" de 86.057,40) A diferença = pagamentos do extrato que o Fluxo só tinha em OUTRO dia MENOS linhas do Fluxo DESTE dia
        // que não têm pagamento igual no extrato (as "sobras"). Quando essa conta fecha EXATA, traz cada pagamento do extrato como ele é (valor exato, histórico do Sispag) e as sobras do Fluxo viram uma Conciliação de ENTRADA só do valor delas, explicada.
        const sobrasDia = livres(d), somaSobras = sobrasDia.reduce((a2, x) => a2 + x.c, 0);
        const sel2 = (cand.length && sobrasDia.length && sobrasDia.length <= 12 && !rejeitadas.has('flkk' + d + '|' + (-somaSobras))) ? exatoSubset(cand, dif + somaSobras) : null;
        if (sel2) {
          sel2.forEach(k => { const l = cand[k]; if (rejeitadas.has('flc' + l.r.id)) { ent.ignoradas = (ent.ignoradas || 0) + 1; return; } novas.push({ r: l.r, fonte: 'extrato_compl', pref: 'flc' }); rel.linhasAdicionadas++; ent.add.push({ v: l.c, h: String(l.r.historico_bancario || '') }); l.via = 'trazida (valor exato)'; });
          const hS = 'Conciliação do dia ' + brData(d) + ': o Fluxo lançou neste dia, sem pagamento igual no extrato: ' + sobrasDia.slice(0, 30).map(x => x.nome + ' ' + fmt(x.c / 100)).join(' + ') + (sobrasDia.length > 30 ? ' + … (+' + (sobrasDia.length - 30) + ')' : '') + '. Os pagamentos de ' + listaValores(sel2.map(k => cand[k].c), 60) + ' estão no extrato deste dia (o Fluxo tinha em outro dia) e foram trazidos como eles são.';
          novas.push({ r: { id: 'k' + d + '|' + (-somaSobras), data_pagamento: d, valor_saida: 0, valor_entrada: somaSobras / 100, historico_bancario: hS, documento: null, informacao: null }, fonte: 'conciliacao', pref: 'flk' }); rel.linhasAdicionadas++;
          rel.conciliacoes.push({ dia: d, dif: -somaSobras, ls: A, rs: regF + regN, hist: hS }); ent.conc = { dif: -somaSobras, ls: A, rs: regF + regN, hist: hS, sisp: [], fluxo: sobrasDia.map(x => ({ v: x.c, n: x.nome })) }; ent.excesso = [];
          sobrasDia.forEach(x => { rel.marcasDif = rel.marcasDif || {}; rel.marcasDif[x.id] = d; });
          return;
        }
      }
      if (rejeitadas.has('flkk' + d + '|' + dif)) { ent.ignoradas = (ent.ignoradas || 0) + 1; return; }
      const outros = (ent.outroDia || []), sobras = livres(d);
      const hist = 'Conciliação do dia ' + brData(d) + ': o extrato pagou R$ ' + fmt(A / 100) + ' e o Registro tinha R$ ' + fmt((regF + regN) / 100) + ' (diferença ' + fmt(Math.abs(dif) / 100) + ').'
        + (outros.length ? ' Pagos neste dia no extrato, mas lançados no Fluxo em outro dia: ' + listaValores(outros.map(o => cents(o.v / 100)), 60) + '.' : '')
        + (sobras.length ? ' Lançados no Fluxo sem pagamento igual no extrato deste dia: ' + sobras.slice(0, 30).map(x => x.nome + ' ' + fmt(x.c / 100)).join(' + ') + (sobras.length > 30 ? ' + … (+' + (sobras.length - 30) + ')' : '') + '.' : '');
      novas.push({ r: { id: 'k' + d + '|' + dif, data_pagamento: d, valor_saida: dif > 0 ? dif / 100 : 0, valor_entrada: dif < 0 ? -dif / 100 : 0, historico_bancario: hist, documento: null, informacao: null }, fonte: 'conciliacao', pref: 'flk' }); rel.linhasAdicionadas++;
      rel.conciliacoes.push({ dia: d, dif, ls: A, rs: regF + regN, hist }); ent.conc = { dif, ls: A, rs: regF + regN, hist, sisp: [], fluxo: sobras.map(x => ({ v: x.c, n: x.nome })) };
      ent.excesso = [];
      sobras.forEach(x => { rel.marcasDif = rel.marcasDif || {}; rel.marcasDif[x.id] = d; });   // linhas do Fluxo sem par que entraram na explicação da Conciliação: ficam marcadas na coluna DIF.
    });
    // dias SEM nenhuma saída no extrato mas com Fluxo sem par (inclui datas antigas, de meses sem extrato): o saldo não bate com Fluxo a mais, então entra uma Conciliação (ENTRADA) do total, explicada
    {
      const outros = {};
      if (p.de) {
        const ant = (await todosPorId(() => _supaClient.from('lancamentos_extrato').select('id,data_pagamento,valor_saida,historico_bancario').eq('empresa_eid', EID()).eq('conta_bancaria_id', conta).eq('fonte', 'fluxo').gt('valor_saida', 0).not('status_conciliacao', 'in', '(ignorado,reabsorvido,referencia)').lt('data_pagamento', sh(p.de, -3)))).data || [];
        ant.forEach(f => { (outros[f.data_pagamento] = outros[f.data_pagamento] || []).push({ id: f.id, c: cents(f.valor_saida), nome: String(f.historico_bancario || '').split(' | ')[0].slice(0, 60) }); });
        Object.keys(fluxoDia).filter(d => d < p.de).forEach(d => { const L = livres(d); if (L.length) outros[d] = (outros[d] || []).concat(L); });
      }
      Object.keys(fluxoDia).filter(d => (!p.de || d >= p.de) && (!p.ate || d <= p.ate) && (!diasSel || diasSel.has(d))).forEach(d => { const L = livres(d); if (L.length) outros[d] = L; });
      // SÓ os dias do período escolhido (pedido do usuário 13/11/2026: "trouxe pagamentos do dia 4 e mexeu no dia 3 / no mês anterior — não deve"): antes esta etapa também gerava Conciliação em dias ANTERIORES ao período (e de meses anteriores) que tinham Fluxo sem par.
      const cand = Object.keys(outros).filter(d => !extDia[d] && !diasFechados.has(d) && (!p.de || d >= p.de) && (!p.ate || d <= p.ate)).sort(), comExt = new Set();
      for (let k = 0; k < cand.length; k += 100) { const r = await _supaClient.from('lancamentos_extrato').select('data_pagamento').eq('empresa_eid', EID()).eq('conta_bancaria_id', conta).eq('status_conciliacao', 'referencia').gt('valor_saida', 0).in('data_pagamento', cand.slice(k, k + 100)); (r.data || []).forEach(x => comExt.add(x.data_pagamento)); }
      cand.forEach(d => {
        const R = outros[d], Rs = R.reduce((a, x) => a + x.c, 0); if (!Rs) return;
        if (comExt.has(d)) { rel.excessos.push({ dia: d, dif: -Rs, ls: 0, rs: Rs, fluxo: R.length }); rel.detalhe.push({ dia: d, total: 0, cobertas: 0, add: [], conc: null, excesso: R.map(x => ({ v: x.c, n: x.nome })) }); return; }
        if (rejeitadas.has('flkk' + d + '|' + (-Rs))) return;
        const hist = 'Conciliação do dia ' + brData(d) + ': não há pagamento no extrato neste dia, mas o Fluxo lançou R$ ' + fmt(Rs / 100) + ': ' + R.slice(0, 6).map(x => x.nome + ' ' + fmt(x.c / 100)).join(' + ') + (R.length > 6 ? ' + …(' + R.length + ' lançamentos)' : '') + '.';
        novas.push({ r: { id: 'k' + d + '|' + (-Rs), data_pagamento: d, valor_saida: 0, valor_entrada: Rs / 100, historico_bancario: hist, documento: null, informacao: null }, fonte: 'conciliacao', pref: 'flk' }); rel.linhasAdicionadas++;
        rel.conciliacoes.push({ dia: d, dif: -Rs, ls: 0, rs: Rs, hist }); rel.marcasDif = rel.marcasDif || {}; R.forEach(x => { rel.marcasDif[x.id] = d; }); dias.push(d);
        rel.detalhe.push({ dia: d, total: 0, cobertas: 0, add: [], conc: { dif: -Rs, ls: 0, rs: Rs, hist, sisp: [], fluxo: R.map(x => ({ v: x.c, n: x.nome })) }, excesso: [] });
      });
    }
    if (!simular) {
      try { const dset = new Set(dias), antM = S.g('fl_dif_marcas_' + EID()) || {}, novoM = {}; Object.keys(antM).forEach(k => { if (!dset.has(antM[k])) novoM[k] = antM[k]; }); Object.assign(novoM, rel.marcasDif || {}); S.s('fl_dif_marcas_' + EID(), novoM); } catch (e) {}
    }
    rel.composicoes = composicoes;
    if (!simular && composicoes.length) {
      let nOk = 0;
      for (const cp of composicoes) {
        try {
          const { data: x } = await _supaClient.from('lancamentos_extrato').select('id,historico_bancario,composicao_tributo,status_conciliacao').eq('id', cp.id).maybeSingle();
          if (!x || x.status_conciliacao !== 'pendente' || (x.composicao_tributo || []).length) continue;
          // amarra cada Sispag ao COMPROVANTE do mesmo dia e valor (ainda não usado): traz quem foi pago (nome/CPF) para o Processar FOPAG identificar salário/diferença/adiantamento
          const cps = ((await _supaClient.from('comprovantes_bancarios').select('id,valor_pago,cliente_fornecedor_nome,cnpj_cpf,status_conciliacao,lancamento_extrato_id').eq('empresa_eid', EID()).eq('data_pagamento', cp.dia)).data) || [];
          const livresC = cps.filter(c => c.status_conciliacao === 'pendente' && !c.lancamento_extrato_id), usadosC = new Set();
          const base = cp.partes.map(pt => { const c = livresC.find(k => !usadosC.has(k.id) && Math.round(Number(k.valor_pago) * 100) === pt.c); if (c) usadosC.add(c.id); return { valor: pt.c / 100, nome: c ? c.cliente_fornecedor_nome : null, cpf: c ? c.cnpj_cpf : null, comprovante_id: c ? c.id : null, h: pt.h }; });
          const hs = await histPartesFolha(cp.dia, base);
          const itens = await aplicarContasFolha(cp.dia, base.map((b, i) => ({ codigo: null, denominacao: hs[i].historico, valor: b.valor, resumo: hs[i].historico, competencia: hs[i].competencia, gatilho: hs[i].historico, historico: hs[i].historico, origem: 'folha', tipo_folha: hs[i].tipo, comprovante_id: b.comprovante_id, nome: hs[i].nome || b.nome, cpf: hs[i].cpf || b.cpf })));
          const marca = '[PAGAMENTO COMPOSTO: ' + cp.nome + ' = ' + cp.partes.length + ' Sispag Salários] ';
          const u = await _supaClient.from('lancamentos_extrato').update({ historico_bancario: marca + String(x.historico_bancario || ''), origem_importacao: 'tributo_composicao', composicao_tributo: itens }).eq('id', cp.id).eq('status_conciliacao', 'pendente');
          if (!u.error) { nOk++; try { if (typeof _lancctbPagCompostoPostarSePronto === 'function') await _lancctbPagCompostoPostarSePronto(cp.id); } catch (e) {} }
        } catch (e) { console.warn('Composição da folha:', e); }
      }
      rel.composicoesAplicadas = nOk;
    }
    rel.ajustesIcms = ajustesIcms;
    if (!simular && ajustesIcms.length && !root.__flAuto) { // no automático nunca ajusta valor: fica pendente para o dono
      const logI = [];
      for (const a of ajustesIcms) { const r = await _supaClient.from('lancamentos_extrato').update({ valor_saida: a.para / 100 }).eq('id', a.id).eq('fonte', 'fluxo').eq('status_conciliacao', 'pendente'); if (!r.error) logI.push({ id: a.id, em: new Date().toISOString(), por: quemFez(), dia: a.dia, nome: a.nome, de: a.de / 100, para: a.para / 100, via: 'ICMS Partilhado: valor confirmado na aba ICMS (NF ' + a.nf + (a.linhas > 1 ? ', ' + a.linhas + ' linhas na aba: ' + a.tipo : '') + ')' }); }
      gravarLogValor(logI);
    }
    rel.gnreEstados = gnreEstados;
    rel.ajustesCent = ajustesCent;
    if (!simular && ajustesCent.some(a => !root.__flAuto || a.nomeUnico)) { // no automático só vale o ajuste "nome único no dia" (pedido do dono 15/12/2026); o de centavos de tributo continua só no manual
      const log = []; let ok = 0;
      for (const a of ajustesCent.filter(a => !root.__flAuto || a.nomeUnico)) {
        if (a.desclassificar && typeof _lancctbDesconciliarPorId === 'function') { try { await _lancctbDesconciliarPorId(a.id, true); } catch (e) { console.warn('desfazer classificação antes de corrigir o valor', e); continue; } }
        const r = await _supaClient.from('lancamentos_extrato').update({ valor_saida: a.para / 100 }).eq('id', a.id).eq('fonte', 'fluxo').in('status_conciliacao', ['pendente']);
        if (!r.error) { ok++; log.push({ id: a.id, em: new Date().toISOString(), por: quemFez(), dia: a.dia, nome: a.nome, de: a.de / 100, para: a.para / 100, via: a.nomeUnico ? 'valor do Fluxo corrigido pelo extrato (favorecido único no dia)' : 'tributo: ajuste de centavos pelo extrato' }); if (!a.nomeUnico) tolMem[a.chave] = (tolMem[a.chave] || 0) + 1; }
      }
      try { S.s('fl_tol_pagadores_' + EID(), tolMem); } catch (e) {}
      gravarLogValor(log); rel.ajustesAplicados = ok;
    }
    return rel;
  }
  const LOGVALOR = () => 'fl_valores_alterados_' + EID();
  const gravarLogValor = es => { if (!es.length) return; try { S.s(LOGVALOR(), es.concat(S.g(LOGVALOR()) || []).slice(0, 3000)); } catch (e) {} };
  // dias cujo saldo de fechamento (Registro × extrato) já bate E que já receberam linhas do extrato (conciliados: não se reprocessa)
  async function todosDiasConciliados(conta) {
    const { data: ag } = await agSaldo(conta, 'saldo_inicial');
    const ref = await carregarRef(conta, { de: '', ate: '' }), reg = await carregarRegistro(conta, '', '');
    const mv = l => { const m = {}; l.forEach(x => { m[x.data_pagamento] = (m[x.data_pagamento] || 0) + cents(x.valor_entrada) - cents(x.valor_saida); }); return m; };
    const mr = mv(ref), mg = mv(reg), proc = new Set(reg.filter(l => ['extrato_receb', 'extrato_compl', 'conciliacao'].includes(l.fonte)).map(l => l.data_pagamento));
    let sr = cents((ag && ag.saldo_inicial) || 0), sg = sr; const out = new Set();
    [...new Set([...Object.keys(mr), ...Object.keys(mg)])].sort().forEach(d => { sr += mr[d] || 0; sg += mg[d] || 0; if (sr === sg && proc.has(d)) out.add(d); });
    out.mov = new Set(Object.keys(mr)); // dias que têm movimento no extrato
    return out;
  }
  // dias do período em que o saldo do Registro NÃO bate com o extrato oficial (empresa aberta). null = não há extrato oficial no período para conferir.
  root._flDiasSemBater = async function (conta, de, ate) {
    if (desde() && ate < desde()) return [];
    const { data: ag, error: eAg } = await agSaldo(conta, 'saldo_inicial');
    if (eAg) falhouLeitura(eAg);
    const ref = await carregarRef(conta, { de: '', ate }), reg = await carregarRegistro(conta, '', ate);
    const mv = l => { const m = {}; l.forEach(x => { m[x.data_pagamento] = (m[x.data_pagamento] || 0) + cents(x.valor_entrada) - cents(x.valor_saida); }); return m; };
    const mr = mv(ref), mg = mv(reg); let sr = cents((ag && ag.saldo_inicial) || 0), sg = sr; const fora = [];
    if (!ref.some(x => x.data_pagamento >= de)) return reg.some(x => x.data_pagamento >= de) ? null : [];
    [...new Set([...Object.keys(mr), ...Object.keys(mg)])].sort().forEach(d => { sr += mr[d] || 0; sg += mg[d] || 0; if (d >= de && sr !== sg) fora.push(d); });
    return fora;
  };
  async function diasJaConciliados(conta, p) {
    const todos = await todosDiasConciliados(conta);
    return [...todos].filter(d => (!p.de || d >= p.de) && (!p.ate || d <= p.ate)).sort();
  }
  // calendário do mês: clica em 2 dias (início e fim); dias já conciliados ficam travados
  const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  function escolherPeriodo(rotulo, conta) {
    // processamento automático (10/12/2026): sem calendário — o período pedido inteiro; os dias já conciliados são pulados logo adiante
    if (root.__flAuto) { const a = root.__flAuto, dias = []; for (let d = new Date(a.de + 'T12:00:00'); d.toISOString().slice(0, 10) <= a.ate; d.setDate(d.getDate() + 1)) dias.push(d.toISOString().slice(0, 10)); return Promise.resolve({ de: a.de, ate: a.ate, dias }); }
    return new Promise(resolve => {
      let el = document.getElementById('mFlCal');
      if (!el) { el = document.createElement('div'); el.className = 'mb'; el.id = 'mFlCal'; el.innerHTML = '<div class="modal" style="max-width:440px;width:96%"></div>'; document.body.appendChild(el); }
      const pad = n => String(n).padStart(2, '0'), iso = (a, m, d) => a + '-' + pad(m + 1) + '-' + pad(d);
      let base = _lancctbRegistroDataDe || (/^\d{4}-\d{2}$/.test(_lancctbRegistroMes || '') ? _lancctbRegistroMes + '-01' : '');
      if (!base) { try { base = S.fechAtual() + '-01'; } catch (e) { base = new Date().toISOString().slice(0, 8) + '01'; } }
      let ano = +base.slice(0, 4), mes = +base.slice(5, 7) - 1, bloq = new Set(), mov = null, feito = false;
      const sel = new Set(); let ancora = null; // sel = dias escolhidos; ancora = 1º clique à espera do 2º (intervalo)
      const fechar = r => { if (feito) return; feito = true; closeModal('mFlCal'); resolve(r); };
      const diasEntre = (a, b) => { const o = []; for (let d = new Date(a + 'T12:00:00'); d.toISOString().slice(0, 10) <= b; d.setDate(d.getDate() + 1)) o.push(d.toISOString().slice(0, 10)); return o; };
      const resumo = () => {
        if (!sel.size) return 'Clique no dia inicial e depois no final (ctrl+clique escolhe dias soltos). Clique num dia escolhido para tirá-lo.';
        const ds = [...sel].sort(), seguidos = diasEntre(ds[0], ds[ds.length - 1]).filter(x => !bloq.has(x)).length === ds.length;
        return seguidos ? 'De <b>' + brData(ds[0]) + '</b> até <b>' + brData(ds[ds.length - 1]) + '</b> (' + ds.length + ' dia(s))' : '<b>' + ds.length + '</b> dia(s) escolhido(s): ' + ds.slice(0, 12).map(x => x.slice(8) + '/' + x.slice(5, 7)).join(', ') + (ds.length > 12 ? ' …' : '');
      };
      const desenhar = () => {
        const ult = new Date(ano, mes + 1, 0).getDate(), ini1 = new Date(ano, mes, 1).getDay();
        let g = ''; ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].forEach(x => { g += '<div style="text-align:center;font-size:11px;color:var(--slate);padding:2px 0">' + x + '</div>'; });
        for (let i = 0; i < ini1; i++) g += '<div></div>';
        for (let d = 1; d <= ult; d++) {
          const k = iso(ano, mes, d), b = bloq.has(k), on = sel.has(k);
          const est = 'padding:9px 0;border-radius:6px;border:1px solid var(--border);font-size:13px;cursor:' + (b ? 'not-allowed' : 'pointer') + ';background:' + (on ? 'var(--teal)' : b ? 'rgba(148,163,184,.25)' : 'var(--white)') + ';color:' + (on ? '#fff' : b ? 'var(--slate)' : 'var(--ink)') + (b ? ';text-decoration:line-through' : '');
          g += '<button type="button" data-d="' + k + '" title="' + (b ? 'Dia já conciliado (o saldo do Registro já bate com o extrato)' : (on ? 'Clique para tirar este dia' : '')) + '" style="' + est + '">' + d + (b ? '🔒' : '') + '</button>';
        }
        el.firstChild.innerHTML = '<div class="mt" style="display:flex;justify-content:space-between;align-items:center"><span>📅 ' + E(rotulo) + ' do extrato — escolha os dias</span><button id="flCalX" style="background:none;border:none;font-size:18px;cursor:pointer;color:var(--slate)">✕</button></div>'
          + '<div style="display:flex;justify-content:space-between;align-items:center;margin:6px 0"><button class="btn bo bsm" id="flCalPrev">‹</button><b style="text-transform:capitalize">' + MESES[mes] + ' de ' + ano + '</b><button class="btn bo bsm" id="flCalNext">›</button></div>'
          + '<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px">' + g + '</div>'
          + '<div style="margin-top:10px;font-size:12.5px;color:var(--slate)" id="flCalTxt">' + resumo() + ' <span style="opacity:.8">· 🔒 = dia já conciliado</span></div>'
          + '<div class="ma"><button class="btn bo" id="flCalMes" title="Escolhe todos os dias do mês que ainda não estão conciliados (pula os 🔒). Depois você pode clicar em um dia para tirá-lo.">Mês inteiro</button><button class="btn bo" id="flCalLimpa">Limpar</button><button class="btn bp" id="flCalOk">Trazer</button><button class="btn bo" id="flCalCancel">Cancelar</button></div>';
        el.querySelector('#flCalX').onclick = el.querySelector('#flCalCancel').onclick = () => fechar(null);
        el.querySelector('#flCalPrev').onclick = () => { mes--; if (mes < 0) { mes = 11; ano--; } desenhar(); };
        el.querySelector('#flCalNext').onclick = () => { mes++; if (mes > 11) { mes = 0; ano++; } desenhar(); };
        el.querySelector('#flCalLimpa').onclick = () => { sel.clear(); ancora = null; desenhar(); };
        el.querySelector('#flCalMes').onclick = () => {
          sel.clear(); ancora = null;
          for (let d = 1; d <= ult; d++) { const k = iso(ano, mes, d); if (!bloq.has(k) && (!mov || mov.has(k))) sel.add(k); }
          if (!sel.size) toast('Neste mês todos os dias com movimento já estão conciliados.', 'info');
          desenhar();
        };
        el.querySelector('#flCalOk').onclick = () => { if (!sel.size) { toast('Escolha ao menos um dia (ou "Mês inteiro").', 'err'); return; } const ds = [...sel].sort(); fechar({ de: ds[0], ate: ds[ds.length - 1], dias: ds }); };
        el.querySelectorAll('button[data-d]').forEach(b => { b.onclick = ev => {
          const k = b.dataset.d; if (bloq.has(k)) { toast('Este dia já está conciliado (o saldo do Registro já bate com o extrato).', 'err'); return; }
          if (ev.ctrlKey || ev.metaKey) { if (sel.has(k)) sel.delete(k); else sel.add(k); ancora = null; }
          else if (ancora) { diasEntre(ancora < k ? ancora : k, ancora < k ? k : ancora).filter(x => !bloq.has(x)).forEach(x => sel.add(x)); ancora = null; }
          else if (sel.has(k)) sel.delete(k);
          else { sel.add(k); ancora = k; }
          desenhar();
        }; });
      };
      desenhar(); openModal('mFlCal');
      todosDiasConciliados(conta).then(set => { bloq = set; mov = set.mov || null; if (!feito) desenhar(); }).catch(() => {});
    });
  }
  // simulação (não grava nada): devolve o que o botão de pagamentos faria no período — usada para conferir o motor
  root._flSimularPagamentos = async function (de, ate) {
    const conta = contaAtual(), p = { de, ate }, ref = await carregarRef(conta, p), novas = [];
    const rel = await conciliarPagamentos(conta, p, ref, novas, true);
    return { rel, novas: novas.map(x => ({ fonte: x.fonte, v: x.r.valor_saida, h: String(x.r.historico_bancario || '').slice(0, 110) })) };
  };
  // ───────── Rufato: o Fluxo vem com entrada lançada como saída (e vice-versa). O extrato manda: inverte o sentido da linha do Fluxo SÓ quando
  // (a) ela não tem par no mesmo sentido (mesmo dia, mesmo valor) no extrato e (b) tem par no sentido oposto que também não tem par no Fluxo. Nunca mexe em linha classificada.
  async function corrigirSentido(conta, ref, silencioso) {
    const dias = [...new Set(ref.map(r => r.data_pagamento))]; if (!dias.length) return 0;
    const fx = [];
    for (let i = 0; i < dias.length; i += 100) {
      const r = await todosPorId(() => _supaClient.from('lancamentos_extrato').select('id,data_pagamento,valor_entrada,valor_saida,historico_bancario').eq('empresa_eid', EID()).eq('conta_bancaria_id', conta).eq('fonte', 'fluxo').eq('status_conciliacao', 'pendente').in('data_pagamento', dias.slice(i, i + 100)));
      fx.push(...(r.data || []));
    }
    const flips = [];
    dias.forEach(d => {
      const R = ref.filter(x => x.data_pagamento === d), F = fx.filter(x => x.data_pagamento === d);
      const refS = R.filter(x => Number(x.valor_saida) > 0).map(x => cents(x.valor_saida)), refE = R.filter(x => Number(x.valor_entrada) > 0).map(x => cents(x.valor_entrada));
      const tira = (arr, v) => { const k = arr.indexOf(v); if (k >= 0) { arr.splice(k, 1); return true; } return false; };
      const fS = F.filter(x => Number(x.valor_saida) > 0 && !(Number(x.valor_entrada) > 0)), fE = F.filter(x => Number(x.valor_entrada) > 0 && !(Number(x.valor_saida) > 0));
      const sobS = fS.filter(x => !tira(refS, cents(x.valor_saida))), sobE = fE.filter(x => !tira(refE, cents(x.valor_entrada)));
      sobS.forEach(x => { if (tira(refE, cents(x.valor_saida))) flips.push({ x, para: 'entrada' }); });
      sobE.forEach(x => { if (tira(refS, cents(x.valor_entrada))) flips.push({ x, para: 'saida' }); });
    });
    if (!flips.length) { if (!silencioso) toast('Nenhuma linha do Fluxo com entrada/saída trocada neste período.', 'info'); return 0; }
    const logV = [];
    for (const { x, para } of flips) {
      const v = Number(para === 'entrada' ? x.valor_saida : x.valor_entrada);
      const u = await _supaClient.from('lancamentos_extrato').update(para === 'entrada' ? { valor_entrada: v, valor_saida: 0 } : { valor_saida: v, valor_entrada: 0 }).eq('id', x.id).eq('status_conciliacao', 'pendente');
      if (u.error) { toast('Erro ao corrigir o sentido: ' + u.error.message, 'err'); break; }
      logV.push({ id: x.id, em: new Date().toISOString(), por: quemFez(), dia: x.data_pagamento, nome: String(x.historico_bancario || '').split(' | ')[0].slice(0, 60), de: para === 'entrada' ? -v : v, para: para === 'entrada' ? v : -v, via: 'sentido corrigido pelo extrato: o Fluxo tinha ' + (para === 'entrada' ? 'SAÍDA' : 'ENTRADA') + ', o extrato mostra ' + (para === 'entrada' ? 'ENTRADA' : 'SAÍDA') });
    }
    gravarLogValor(logV);
    toast(logV.length + ' linha(s) do Fluxo com entrada/saída trocada foram corrigidas pelo extrato (veja 💲 Valores alterados).', 'ok');
    return logV.length;
  }
  root._flCorrigirSentido = async function () {
    if (!ativo()) return;
    const conta = contaAtual(), p = periodo(), ref = await carregarRef(conta, p);
    if (!ref.length) { toast('Sem extrato bancário (aba Extrato Bancário) nesta conta/período para comparar.', 'err'); return; }
    await corrigirSentido(conta, ref, false); renderLancctbRegistroContabil();
  };
  // devolve o conjunto de ids de `itens` ({id,data,c}) que têm entrada correspondente (1 para 1) no Fluxo da conta: mesmo valor em centavos, mesmo dia primeiro, depois até 3 dias
  async function pareiaEntradasComFluxo(conta, itens) {
    const out = new Set(); out.diasFluxo = new Set(); out.pares = new Map(); if (!itens.length) return out;
    const fl = (await todosPorId(() => _supaClient.from('lancamentos_extrato').select('id,data_pagamento,valor_entrada').eq('empresa_eid', EID()).eq('conta_bancaria_id', conta).eq('fonte', 'fluxo').gt('valor_entrada', 0).not('status_conciliacao', 'in', '(ignorado,reabsorvido,referencia)'))).data || [];
    out.diasFluxo = new Set(fl.map(x => x.data_pagamento));
    const usado = new Set(), dd = (a, b) => Math.abs((new Date(a + 'T12:00:00') - new Date(b + 'T12:00:00')) / 864e5);
    const livres = f => fl.filter(x => !usado.has(x.id) && cents(x.valor_entrada) === f.c);
    for (const lim of [0, 3]) itens.forEach(it => { if (out.has(it.id)) return; const m = livres(it).filter(x => dd(x.data_pagamento, it.data) <= lim).sort((a, b) => dd(a.data_pagamento, it.data) - dd(b.data_pagamento, it.data))[0]; if (m) { usado.add(m.id); out.add(it.id); out.pares.set(it.id, { fid: m.id, fdata: m.data_pagamento }); } });
    // soma: o banco recebeu de uma vez o total de 2 ou mais linhas do Fluxo do mesmo dia (ex.: Karater, OXXO Câmbio + Martinelli = 46.768,30). Só cobre a entrada; não muda data.
    for (const lim of [0, 1, 2, 3]) itens.forEach(it => {
      if (out.has(it.id)) return;
      const cand = fl.filter(x => !usado.has(x.id) && dd(x.data_pagamento, it.data) <= lim && cents(x.valor_entrada) < it.c);
      if (cand.length < 2 || cand.length > 40) return;
      const sel = exatoSubset(cand.map(x => ({ c: cents(x.valor_entrada) })), it.c);
      if (sel && sel.length > 1) { sel.forEach(k => usado.add(cand[k].id)); out.add(it.id); }
    });
    return out;
  }
  // tira (ignora — nada é apagado) as entradas "Extrato · recebimento" ainda pendentes que o Fluxo já cobre
  root._flTirarDuplicadasEntrada = async function () {
    if (!ativo() || !(cfg().pareiaEntradas || cfg().fluxoLancamento)) return 0; const conta = contaAtual();
    const ex = (await todosPorId(() => _supaClient.from('lancamentos_extrato').select('id,data_pagamento,valor_entrada,historico_bancario').eq('empresa_eid', EID()).eq('conta_bancaria_id', conta).eq('fonte', 'extrato_receb').eq('status_conciliacao', 'pendente').gt('valor_entrada', 0))).data || [];
    const dup = await pareiaEntradasComFluxo(conta, ex.map(x => ({ id: x.id, data: x.data_pagamento, c: cents(x.valor_entrada) })));
    ex.forEach(x => { if (/LIQUIDACAO DE COBRANCA/i.test(String(x.historico_bancario || '')) && dup.diasFluxo.has(x.data_pagamento)) dup.add(x.id); });
    const ids = [...dup]; let n = 0;
    for (let i = 0; i < ids.length; i += 200) { const r = await _supaClient.from('lancamentos_extrato').update({ status_conciliacao: 'ignorado' }).in('id', ids.slice(i, i + 200)).eq('status_conciliacao', 'pendente').select('id'); if (r.error) { toast('Erro: ' + r.error.message, 'err'); break; } n += (r.data || []).length; }
    toast(n + ' entrada(s) duplicada(s) do extrato tirada(s) (o Fluxo já tem).', 'ok'); renderLancctbRegistroContabil(); return n;
  };
  // faixa de andamento (a mesma dos botões Processar): mostra o que está fazendo + segundos decorridos, e some ao terminar
  async function abrirLotePorComprovantes(rows) {
    const saidas = rows.filter(r => Number(r.valor_saida) > 0 && r.historico_bancario); if (!saidas.length) return rows;
    const dias = [...new Set(saidas.map(r => r.data_pagamento))];
    const cps = [];
    for (let i = 0; i < dias.length; i += 50) { const q = await _supaClient.from('comprovantes_bancarios').select('id,data_pagamento,valor_pago,cliente_fornecedor_nome,payment_reference,raw_text,conta_bancaria_id').eq('empresa_eid', EID()).in('data_pagamento', dias.slice(i, i + 50)).is('lancamento_extrato_id', null); if (q.data) cps.push(...q.data); }
    if (!cps.length) return rows;
    const ident = c => { const m = String(c.raw_text || '').match(/Identifica[çc][ãa]o no extrato:\s*([^\n]+)/i); return m ? norm(m[1]) : ''; };
    const usados = new Set(), out = [];
    for (const r of rows) {
      const h = norm(r.historico_bancario);
      const g = (Number(r.valor_saida) > 0 && h && String(r.data_pagamento) >= '2026-12-01') ? /* vale de 12/2026 em diante (novembro: o FOPAG já classificou) */ cps.filter(c => !usados.has(c.id) && c.data_pagamento === r.data_pagamento && (!c.conta_bancaria_id || Number(c.conta_bancaria_id) === Number(r.conta_bancaria_id)) && ident(c) === h) : [];
      if (g.length >= 2 && g.reduce((a, c) => a + cents(c.valor_pago), 0) === cents(r.valor_saida)) {
        g.forEach(c => { usados.add(c.id); out.push({ ...r, valor_saida: Number(c.valor_pago), historico_bancario: [r.historico_bancario, c.cliente_fornecedor_nome, String(c.payment_reference || '').toUpperCase()].filter(Boolean).join(' - '), informacao: c.cliente_fornecedor_nome || r.informacao, hash_dedup: r.hash_dedup + '#c' + c.id }); });
      } else out.push(r);
    }
    return out;
  }
  root._flAbrirLotePorComprovantes = abrirLotePorComprovantes;
  root._flTrazerExtrato = async function (modo) {
    // 15/12/2026: sem o Fluxo de Caixa do mês, nada do extrato entra no registro (o extrato só complementa o fluxo)
    try {
      const m = /^\d{4}-\d{2}$/.test(String(typeof _lancctbRegistroMes !== 'undefined' ? _lancctbRegistroMes : '')) ? String(_lancctbRegistroMes) : '';
      if (m && typeof _empRegistroPeloFluxo === 'function' && _empRegistroPeloFluxo(EID()) && (!(root._flDesdeRef(EID())) || m >= root._flDesdeRef(EID()).slice(0, 7))) {
        const [a2, n2] = m.split('-').map(Number), prox = n2 === 12 ? (a2 + 1) + '-01-01' : a2 + '-' + String(n2 + 1).padStart(2, '0') + '-01';
        const { count } = await _supaClient.from('fluxo_caixa_lancamentos').select('id', { count: 'exact', head: true }).eq('empresa_eid', EID()).gte('data', m + '-01').lt('data', prox);
        if (count === 0) { alert('Esta empresa registra pelo Fluxo de Caixa e ainda não tem o fluxo de ' + m.slice(5) + '/' + m.slice(0, 4) + ' no site.\n\nSuba primeiro o fluxo ("Subir Fluxo de Caixa"). Enquanto não houver fluxo, nada do extrato entra no registro.'); return; }
      }
    } catch (e) { console.warn('trava do fluxo (trazer do extrato)', e); }
    const el = () => document.getElementById('lancctbRegistroProcessarStatus'), t0 = Date.now(), nome = modo === 'pag' ? 'Trazendo pagamentos do extrato' : 'Trazendo recebimentos do extrato';
    root.__flEtapa = 'aguardando a escolha dos dias';
    const tick = () => { const e = el(); if (e && root.__flEtapa) e.textContent = nome + ': ' + root.__flEtapa + ' — ' + Math.round((Date.now() - t0) / 1000) + ' s'; };
    const tmr = setInterval(tick, 500);
    try { return await _flTrazerExtratoInterno(modo); }
    finally { clearInterval(tmr); root.__flEtapa = ''; const e = el(); if (e) e.textContent = ''; }
  };
  const _flTrazerExtratoInterno = async function (modo) {
    const comPagamentos = modo === 'pag', comRecebimentos = modo === 'receb';
    if (!ativo()) return;
    const conta = contaAtual();
    const escolha = await escolherPeriodo(comPagamentos ? 'Pagamentos' : 'Recebimentos', conta);
    if (!escolha) return;
    const p = { de: escolha.de, ate: escolha.ate }, diasSel = new Set(escolha.dias || []);
    // trava de segurança (o calendário já marca os dias conciliados; isto cobre qualquer escape)
    root.__flEtapa = 'conferindo os dias já conciliados';
    const bloq = (await diasJaConciliados(conta, p)).filter(d => diasSel.has(d));
    if (bloq.length) {
      // antes: UM dia conciliado cancelava tudo. Agora só esse(s) dia(s) são pulados e o resto é processado
      bloq.forEach(d => diasSel.delete(d));
      if (!diasSel.size) { if (root.__flAuto) return; janela('🔒 Dia(s) já conciliado(s)', '<div style="font-size:13px">O saldo do Registro destes dias já bate com o extrato bancário, então não reprocesso:</div><div style="margin:8px 0;font-weight:700">' + bloq.slice(0, 40).map(brData).join(' · ') + '</div>', 640); return; }
      toast('Pulei ' + bloq.length + ' dia(s) já conciliado(s) (' + bloq.slice(0, 6).map(brData).join(', ') + (bloq.length > 6 ? '…' : '') + ') e sigo com os outros ' + diasSel.size + ' dia(s).', 'info');
    }
    root.__flEtapa = 'lendo o extrato bancário';
    const ref = (await carregarRef(conta, p)).filter(r => diasSel.has(r.data_pagamento));
    if (!ref.length) { toast('Não há extrato bancário (aba Extrato Bancário) desta conta nos dias escolhidos. Suba o extrato lá primeiro.', 'err'); return; }
    // 23/12/2026 (dono, Adelpe nov/2026): "a base é sempre o Fluxo de Caixa; o extrato complementa" — antes de trazer, tira do Registro a linha do extrato que repete uma linha do Fluxo (mesmo dia/valor/sentido)
    try {
      root.__flEtapa = 'conferindo se o extrato repete linhas do Fluxo';
      const fp = await root._flFluxoPrevalece(p.de, p.ate, false, diasSel);
      if (fp.ignoradas) toast('A base é o Fluxo: ' + fp.ignoradas + ' linha(s) do extrato que repetiam linhas do Fluxo foram ignoradas (nada foi apagado; as que estavam classificadas voltaram a pendente no Fluxo, para classificar com a nota exata).', 'ok');
      else if (fp.adiado) toast('Atenção: ' + fp.pares.length + ' linhas do extrato repetem linhas do Fluxo (a base é o Fluxo). São muitas para a Automação ignorar sozinha — rode "Trazer recebimentos/pagamentos do extrato" à mão no Registro para confirmar.', 'err');
    } catch (e) { console.warn('Fluxo é a base:', e); }
    root.__flEtapa = 'comparando com o Fluxo (entrada/saída)';
    if (cfg().corrigeSentido) { try { await corrigirSentido(conta, ref, true); } catch (e) { console.warn('Corrigir sentido:', e); } }
    const novas = []; let nEnt = 0, nSai = 0, explicadas = 0, explicadasOutroDia = 0;
    if (comRecebimentos) {
      const entR = ref.filter(r => Number(r.valor_entrada) > 0 && !(Number(r.valor_saida) > 0));
      // Rufato (Registro pelo Fluxo): entrada que o Fluxo já tem (mesmo valor, até 3 dias) NÃO é trazida de novo — antes duplicava transferências entre contas e rendimentos
      const jaNoFluxo = (cfg().fluxoLancamento || cfg().pareiaEntradas) ? await pareiaEntradasComFluxo(conta, entR.map(r => ({ id: r.id, data: r.data_pagamento, c: cents(r.valor_entrada) }))) : new Set();
      // 'LIQUIDACAO DE COBRANCA' no extrato é o TOTAL do dia dos boletos; o Fluxo traz cada boleto. Se o Fluxo tem entradas no dia, o total já está coberto (trazer dobrava o recebimento)
      const cobrCoberta = r => (cfg().fluxoLancamento || cfg().pareiaEntradas) && /LIQUIDACAO DE COBRANCA/i.test(String(r.historico_bancario || '')) && jaNoFluxo.diasFluxo && jaNoFluxo.diasFluxo.has(r.data_pagamento);
      // Nasa Truck (pedido 24/11/2026): entrada que o Fluxo lançou em OUTRO dia (1 a 3 dias) — a data da linha do Fluxo passa para o dia que o banco mostra (só linha ainda pendente, em dia não conciliado); fica em 📅 Datas alteradas.
      if (cfg().pareiaEntradas && jaNoFluxo.pares && jaNoFluxo.pares.size) {
        const movs = [];
        for (const r of entR) {
          const pr = jaNoFluxo.pares.get(r.id); if (!pr || pr.fdata === r.data_pagamento) continue;
          if (desde() && (pr.fdata < desde() || r.data_pagamento < desde())) continue;
          if (await diaFechadoNoBanco(conta, pr.fdata) || await diaFechadoNoBanco(conta, r.data_pagamento)) continue;
          const u = await _supaClient.from('lancamentos_extrato').update({ data_pagamento: r.data_pagamento }).eq('id', pr.fid).eq('fonte', 'fluxo').eq('status_conciliacao', 'pendente').select('id,historico_bancario'); if (u.error || !(u.data || []).length) continue;
          try { await _supaClient.from('fluxo_caixa_lancamentos').update({ data: r.data_pagamento }).eq('lancamento_extrato_id', pr.fid); } catch (e) {}
          movs.push({ id: pr.fid, em: new Date().toISOString(), por: quemFez(), conta, fonte: 'fluxo', v: Number(r.valor_entrada), h: String((u.data[0] || {}).historico_bancario || '').slice(0, 200), de: pr.fdata, para: r.data_pagamento, via: 'Trazer recebimentos: o banco recebeu neste dia (valor exato)' });
        }
        if (movs.length) { try { gravarLogData(movs); } catch (e) {} toast(movs.length + ' recebimento(s) do Fluxo tiveram a data corrigida para o dia do banco (veja 📅 Datas alteradas).', 'ok'); }
      }
      entR.forEach(r => { if (jaNoFluxo.has(r.id) || cobrCoberta(r)) { explicadas++; return; } novas.push({ r, fonte: 'extrato_receb', pref: 'flr' }); nEnt++; });
    }
    let relatorio = null;
    if (comPagamentos) {
      root.__flEtapa = 'conciliando os pagamentos com o Fluxo';
      relatorio = await conciliarPagamentos(conta, p, ref, novas, false, diasSel);
      if (!relatorio) return;
      nSai = relatorio.linhasAdicionadas;
      root.__flEtapa = 'classificando a folha';
      try { const nf = await classificarFolhaDoFluxo(conta, p, diasSel); if (nf) toast('Folha: ' + nf + ' pagamento(s) de rescisão/férias/adiantamento/salário classificados pelo relatório da folha.', 'ok'); } catch (e) { console.warn('Folha pelo Fluxo:', e); }
    }
    if (!novas.length) { registrarRel(comPagamentos, conta, p, 0, relatorio, 0); toast('Nada a trazer: o Registro já cobre este período. Veja o relatório em 📑 Relatórios.', 'info'); renderLancctbRegistroContabil(); return; }
    root.__flEtapa = 'gravando ' + novas.length + ' linha(s) no Registro';
    let rows = novas.map(({ r, fonte, pref }) => ({ empresa_eid: EID(), conta_bancaria_id: Number(conta), data_pagamento: r.data_pagamento, valor_saida: r.valor_saida || 0, valor_entrada: r.valor_entrada || 0, historico_bancario: r.historico_bancario || null, documento: r.documento || null, informacao: r.informacao || null, origem_importacao: 'excel', hash_dedup: pref + r.id, fonte }));
    // Pedido 08/12/2026: pagamento em lote (ex.: "SISPAG SALARIOS") cujos comprovantes do mesmo dia somam EXATAMENTE o valor → abre uma linha por pessoa
    try { rows = await abrirLotePorComprovantes(rows); } catch (e) { console.warn('Abrir lote por comprovantes:', e); }
    for (let i = 0; i < rows.length; i += 300) {
      const up = await _supaClient.from('lancamentos_extrato').upsert(rows.slice(i, i + 300), { onConflict: 'conta_bancaria_id,hash_dedup', ignoreDuplicates: true });
      if (up.error) { toast('Erro ao trazer do extrato: ' + up.error.message, 'err'); return; }
    }
    toast(comPagamentos ? 'Trazidos do extrato: ' + nSai + ' pagamento(s) que o Fluxo não cobre. Linhas já trazidas antes não duplicam.' : 'Trazidos do extrato: ' + nEnt + ' recebimento(s). Linhas já trazidas antes não duplicam.', 'ok');
    registrarRel(comPagamentos, conta, p, comPagamentos ? nSai : nEnt, relatorio, novas.reduce((a, x) => a + Number(x.r.valor_entrada || 0) + Number(x.r.valor_saida || 0), 0));
    if (comRecebimentos && (cfg().pareiaEntradas || cfg().fluxoLancamento)) { try { await root._flTirarDuplicadasEntrada(); } catch (e) { console.warn('duplicadas de entrada:', e); } }
    renderLancctbRegistroContabil();
  };
  // ───────── relatórios guardados ─────────
  const RELKEY = () => 'fl_relatorios_' + EID();
  const lerRel = () => { try { return S.g(RELKEY()) || []; } catch (e) { return []; } };
  const nomeBanco = c => { const ag = (_lancctbRegistroAgenciasCache || []).find(a => String(a.id) === String(c)); return ag ? (_lancctbNomeBancoExibicao(ag.banco_nome) + (ag.conta_corrente ? ' Cc ' + ag.conta_corrente : '')) : 'conta ' + c; };
  function registrarRel(pag, conta, p, trouxe, r, valorTotal) {
    try {
      const l = lerRel();
      l.unshift({ id: Date.now(), em: new Date().toISOString(), tipo: pag ? 'Pagamentos' : 'Recebimentos', conta, banco: nomeBanco(conta), de: p.de, ate: p.ate, trouxe, valor: valorTotal || 0, rel: r ? { dias: r.dias, explicadas: r.explicadas, outroDia: r.outroDia, linhasAdicionadas: r.linhasAdicionadas, fechados: r.fechados, detalhe: r.detalhe } : null });
      S.s(RELKEY(), l.slice(0, 120));
    } catch (e) { console.warn('Relatório não guardado:', e); }
  }
  function htmlRel(x) {
    const r = x.rel, v$ = c => 'R$ ' + fmt(c / 100), li = t => '<div style="margin:2px 0 2px 14px">• ' + t + '</div>';
    if (!r) return '<div style="font-size:13px">Trouxe <b>' + x.trouxe + '</b> recebimento(s) do extrato para o Registro' + (x.valor ? ', somando <b>R$ ' + fmt(x.valor) + '</b>' : '') + '.</div>';
    const det = r.detalhe || [];
    let h = '<div style="font-size:13px;margin-bottom:8px">' + (r.linhasAdicionadas ? 'Trouxe <b>' + r.linhasAdicionadas + '</b> linha(s) do extrato para o Registro' : 'Não precisei trazer nada do extrato') + '. Nenhuma linha do Fluxo de Caixa foi tirada' + (det.some(x => x.movidas && x.movidas.length) ? ' (só a data de ' + det.reduce((a, x) => a + ((x.movidas || []).length), 0) + ' linha(s) foi corrigida, veja abaixo).' : ' ou alterada.') + '</div>';
    if (r.gnreEstados && r.gnreEstados.length) h += '<div style="font-size:12.5px;margin:6px 0;padding:6px 8px;border:1px solid var(--border);border-radius:6px"><b>GNRE por estado (soma)</b> — notas do mesmo estado pagas juntas; o valor de cada nota não foi mexido, a diferença (juros/desconto) fica na Conciliação do dia:' + r.gnreEstados.map(a => li(brData(a.dia) + ' · ' + E(a.uf) + ': ' + a.fluxo + ' nota(s) no Fluxo = ' + v$(a.fluxoSoma / 100) + ' · pago no extrato ' + v$(a.pags.reduce((t, x) => t + x, 0) / 100) + ' (diferença ' + v$(a.dif / 100) + ')')).join('') + '</div>';
    if (r.ajustesCent && r.ajustesCent.length) h += '<div style="font-size:12.5px;margin:6px 0;padding:6px 8px;border:1px solid var(--border);border-radius:6px"><b>Tributos com diferença de centavos</b> (' + (r.ajustesAplicados != null ? 'valor corrigido pelo extrato' : 'simulação') + '):' + r.ajustesCent.map(a => li(brData(a.dia) + ' · ' + E(a.nome) + ': Fluxo ' + v$(a.de) + ' → extrato ' + v$(a.para))).join('') + '</div>';
    if (!det.length) return h + '<div style="font-size:12.5px;color:var(--slate)">Não havia saída no extrato neste período.</div>';
    det.forEach(d => {
      const alerta = d.excesso && d.excesso.length, temAdd = d.add && d.add.length || d.conc || (d.movidas && d.movidas.length) || (d.trocas && d.trocas.length);
      const chip = alerta ? '<span style="color:#b45309;font-weight:700">⚠ precisa da sua atenção</span>' : (temAdd ? '<span style="color:var(--teal);font-weight:700">➕ trouxe linhas do extrato</span>' : '<span style="color:var(--teal);font-weight:700">✔ nada a trazer</span>');
      h += '<div style="border:1px solid var(--border);border-radius:8px;padding:8px 10px;margin-bottom:8px"><div style="font-weight:700;margin-bottom:4px">Dia ' + brData(d.dia) + ' — ' + chip + '</div><div style="font-size:12.5px;line-height:1.45">';
      if (d.total) h += 'O extrato tem <b>' + d.total + '</b> saída(s) neste dia. <b>' + d.cobertas + '</b> já estavam no Fluxo de Caixa (por isso não trouxe de novo, para não contar duas vezes).<br>';
      if (d.grupos && d.grupos.length) h += 'Alguns pagamentos do Fluxo aparecem no extrato <b>divididos em várias saídas Sispag</b> (a soma fecha exatamente), por isso não trouxe de novo:' + d.grupos.map(g => li(v$(g.v) + (g.n ? ' — ' + E(g.n) : '') + ' = ' + g.qtd + ' saídas do extrato')).join('') + '<br>';
      if (d.add && d.add.length) h += 'Estas saídas estavam <b>só no extrato</b> (o Fluxo não tem), então trouxe para o Registro:' + d.add.map(a => li(v$(a.v) + ' — ' + E(a.h))).join('') ;
      if (d.outroDia && d.outroDia.length) h += '<div style="margin-top:4px">Estas saídas do extrato só bateram com pagamentos do Fluxo de <b>outro dia</b> (até 3 dias de diferença):' + d.outroDia.map(o => li(v$(o.v) + ' — ' + E(o.h) + ' (' + E(o.via) + ')')).join('') + '</div>';
      if (d.trocas && d.trocas.length) h += '<div style="margin-top:4px">O Fluxo tinha estas saídas aqui, mas o extrato mostra o pagamento (valor exato) em <b>outro banco</b> ou em <b>outro dia</b> que ainda faz falta dele. Em vez de justificar com uma Conciliação, <b>mandei a linha para o banco/dia certo</b> (fica em 🏦 Bancos alterados / 📅 Datas alteradas):' + d.trocas.map(o => li(v$(o.v) + ' — ' + E(o.n || o.h) + ' (' + (String(o.de) !== String(o.para) ? E(NOMES[String(o.de)] || o.de) + ' → <b>' + E(NOMES[String(o.para)] || o.para) + '</b>' : 'mesmo banco') + (o.diaNovo && o.diaNovo !== o.dia ? ', dia ' + brData(o.dia) + ' → <b>' + brData(o.diaNovo) + '</b>' : '') + ')')).join('') + '</div>';
      if (d.movidas && d.movidas.length) h += '<div style="margin-top:4px">O banco pagou estas saídas <b>neste dia</b> e o Fluxo tinha o mesmo valor exato em <b>outro dia</b> (1 dia de diferença) que não precisava dele. Em vez de trazer uma linha repetida, <b>corrigi a data da linha do Fluxo</b> para o dia do banco (fica em 📅 Datas alteradas):' + d.movidas.map(o => li(v$(o.v) + ' — ' + E(o.n || o.h) + ' (de ' + brData(o.de) + ' para ' + brData(o.para) + ')')).join('') + '</div>';
      if (d.ignoradas) h += '<div style="margin-top:4px;color:var(--slate)">Você tinha ignorado ' + d.ignoradas + ' linha(s) do extrato deste dia — não trouxe de novo.</div>';
      if (d.conc) h += '<div style="margin-top:4px">As saídas do extrato neste dia (' + v$(d.conc.ls) + ') não fecharam exatamente com o que o Registro tem (' + v$(d.conc.rs) + '). Para o saldo do dia bater, incluí <b>uma linha de Conciliação de ' + v$(Math.abs(d.conc.dif)) + (d.conc.dif < 0 ? ' como ENTRADA (o Fluxo tinha saída a mais)' : ' como saída') + '</b> (a diferença). O histórico dela explica o motivo.</div>';
      if (alerta) h += '<div style="margin-top:4px;color:#b45309"><b>O Fluxo tem pagamento(s) neste dia que NÃO aparece(m) no extrato do banco</b> (total ' + v$(d.excesso.reduce((a, e) => a + e.v, 0)) + '):' + d.excesso.slice(0, 12).map(e => li(v$(e.v) + (e.n ? ' — ' + E(e.n) : ''))).join('') + (d.excesso.length > 12 ? li('… e mais ' + (d.excesso.length - 12)) : '') + '<span style="color:var(--slate)">Pode ter sido pago em outro dia ou por outro banco. Se NÃO saiu deste banco, clique em 🚫 nessa linha (ela sai do saldo) — ou em ✏️ para mudar a data — e traga os pagamentos de novo.</span></div>';
      h += '</div></div>';
    });
    return h;
  }
  root._flTeste = { exatoSubset, htmlRel };
  root._flAbrirRelatorios = function () {
    const el = document.getElementById('lancctbConteudoAba'); if (!el) return;
    const lista = lerRel(), dt = d => { try { return new Date(d).toLocaleString('pt-BR'); } catch (e) { return ''; } };
    el.innerHTML = '<div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:12px"><button class="btn bo bsm" onclick="renderLancctbRegistroContabil()">← Voltar ao Registro Contábil</button><div style="font-size:1.15rem;font-weight:700">📑 Relatórios gerados — Fast Lube</div></div>'
      + '<div style="font-size:12px;color:var(--slate);margin-bottom:10px">Cada vez que você traz recebimentos ou pagamentos do extrato, o resultado fica guardado aqui (banco, período, o que foi trazido e os avisos).</div>'
      + (lista.length ? lista.map(x => '<div style="border:1px solid var(--border);border-radius:8px;padding:10px 12px;margin-bottom:10px;max-width:1100px"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:6px"><div><b>' + E(x.tipo) + ' — ' + E(x.banco) + ' — ' + brData(x.de) + (x.ate && x.ate !== x.de ? ' a ' + brData(x.ate) : '') + '</b></div><div style="font-size:11.5px;color:var(--slate)">gerado em ' + dt(x.em) + ' <button class="icon-btn" title="Apagar este relatório" onclick="_flApagarRel(' + x.id + ')">🗑</button></div></div>' + htmlRel(x) + '</div>').join('') : '<div style="color:var(--slate);padding:20px">Nenhum relatório ainda.</div>');
  };
  root._flApagarRel = function (id) { if (!confirm('Apagar este relatório?')) return; try { S.s(RELKEY(), lerRel().filter(x => x.id !== id)); } catch (e) {} root._flAbrirRelatorios(); };

  // ───────── bancos alterados: linha do Fluxo que o extrato mostra em OUTRO banco (pedido do usuário 18/11/2026, Fast Lube Itaú × BB: Pix de R$ 39,87 lançado no Itaú, pago pelo BB) ─────────
  const LOGBANCO = () => 'fl_bancos_alterados_' + EID();
  const lerLogBanco = () => { try { return S.g(LOGBANCO()) || []; } catch (e) { return []; } };
  const gravarLogBanco = es => { if (!es.length) return; try { S.s(LOGBANCO(), es.concat(lerLogBanco()).slice(0, 3000)); } catch (e) {} };
  // muda a linha do Fluxo (só pendente) para outro banco da empresa; devolve as que mudaram. O banco também é trocado no cadastro do Fluxo de Caixa.
  let MOTIVO_TROCA = '';
  async function diaFechadoNoBanco(conta, dia) {
    const r = await _supaClient.from('lancamentos_extrato').select('id').eq('empresa_eid', EID()).eq('conta_bancaria_id', Number(conta)).eq('data_pagamento', dia).in('fonte', ['extrato_compl', 'conciliacao']).in('status_conciliacao', ['conciliado', 'parcial']).limit(1);
    return !!(r.data && r.data.length);
  }
  async function trocarBancoLinhas(rows, para, via, novaData) {
    const feitas = []; MOTIVO_TROCA = '';
    const ag = ((await _supaClient.from('agencias_bancarias').select('id,conta_contabil_id').eq('empresa_eid', EID())).data) || [], ccDe = {}; ag.forEach(a => { ccDe[a.id] = a.conta_contabil_id; });
    const pcIds = [...new Set(Object.values(ccDe).filter(Boolean))], clas = {};
    if (pcIds.length) (((await _supaClient.from('plano_contas').select('id,classificacao').in('id', pcIds)).data) || []).forEach(c => { clas[c.id] = c.classificacao; });
    for (const r of rows) {
      if (DESDE_ALT() && String(r.data_pagamento) < DESDE_ALT()) { MOTIVO_TROCA = 'Meses anteriores a ' + brData(DESDE_ALT()) + ' não são mexidos (já fechados).'; continue; }
      const diaDest = novaData || r.data_pagamento;
      if (DESDE_ALT() && String(diaDest) < DESDE_ALT()) { MOTIVO_TROCA = 'Meses anteriores a ' + brData(DESDE_ALT()) + ' não são mexidos (já fechados).'; continue; }
      if (await diaFechadoNoBanco(r.conta_bancaria_id, r.data_pagamento) || await diaFechadoNoBanco(para, diaDest)) { MOTIVO_TROCA = 'O dia ' + brData(r.data_pagamento) + (diaDest !== r.data_pagamento ? ' ou ' + brData(diaDest) : '') + ' já está conciliado (fechado) em um dos dois bancos — o site não tira nem põe lançamento em dia conciliado.'; continue; }
      const u = await _supaClient.from('lancamentos_extrato').update(Object.assign({ conta_bancaria_id: Number(para) }, novaData ? { data_pagamento: novaData } : {})).eq('id', r.id).eq('fonte', 'fluxo').in('status_conciliacao', ['pendente', 'conciliado', 'parcial']).select('id');
      if (u.error || !(u.data || []).length) { MOTIVO_TROCA = MOTIVO_TROCA || 'A linha mudou de situação (ignorada/excluída) ou já existe uma igual no outro banco.'; continue; }
      try { await _supaClient.from('fluxo_caixa_lancamentos').update({ conta_bancaria_id: Number(para) }).eq('lancamento_extrato_id', r.id); } catch (e) {}
      // linha já classificada: a perna do banco (crédito na saída, débito na entrada) passa para a conta contábil do outro banco
      let cl = 0;
      const ccVelho = ccDe[Number(r.conta_bancaria_id)], ccNovo = ccDe[Number(para)];
      if (ccVelho && ccNovo && ccVelho !== ccNovo) { try { const up = await _supaClient.from('lancamentos_contabeis').update({ conta_contabil_id: ccNovo, classificacao: clas[ccNovo] || null }).eq('lancamento_extrato_id', r.id).eq('conta_contabil_id', ccVelho).select('id'); cl = (up.data || []).length; } catch (e) {} }
      feitas.push({ id: r.id, em: new Date().toISOString(), por: quemFez(), de: Number(r.conta_bancaria_id), para: Number(para), dia: diaDest, v: Number(r.valor_entrada) > 0 ? Number(r.valor_entrada) : -Number(r.valor_saida || 0), h: String(r.historico_bancario || '').slice(0, 200), via: via + (novaData && novaData !== r.data_pagamento ? ' · data ' + brData(r.data_pagamento) + ' → ' + brData(novaData) : '') + (cl ? ' · classificação ajustada (' + cl + ' perna)' : '') });
    }
    gravarLogBanco(feitas);
    return feitas;
  }
  root._flAlterarBanco = async function (id) {
    const { data: x } = await _supaClient.from('lancamentos_extrato').select('id,conta_bancaria_id,data_pagamento,valor_entrada,valor_saida,historico_bancario,fonte,status_conciliacao').eq('id', id).maybeSingle();
    if (!x) { toast('Linha não encontrada — atualize a tela.', 'err'); return; }
    if (x.fonte !== 'fluxo') { toast('Só linha do Fluxo de Caixa muda de banco (o extrato de cada banco é a referência dele).', 'err'); return; }
    if (!['pendente', 'conciliado', 'parcial'].includes(x.status_conciliacao)) { toast('Essa linha está ignorada/excluída: não dá para mudar de banco.', 'err'); return; }
    if (DESDE_ALT() && String(x.data_pagamento) < DESDE_ALT()) { toast('Meses anteriores a ' + brData(DESDE_ALT()) + ' já estão fechados: o site não mexe neles.', 'err'); return; }
    const outras = ctIds().filter(o => o !== Number(x.conta_bancaria_id));
    if (!outras.length) { toast('Não há outro banco cadastrado para esta empresa.', 'err'); return; }
    const v = Number(x.valor_entrada) > 0 ? Number(x.valor_entrada) : Number(x.valor_saida || 0);
    const corpo = '<div style="font-size:12.5px;margin-bottom:8px">Esta linha do Fluxo está no <b>' + E(NOMES[String(x.conta_bancaria_id)] || x.conta_bancaria_id) + '</b>. Mande para o banco que de fato pagou/recebeu (ela passa a contar no saldo e na conciliação dele; o dia e o valor ficam como estão). Se a linha já estiver classificada, a conta do banco na classificação é trocada junto.</div>'
      + '<div style="font-size:12px;margin-bottom:8px;padding:6px 8px;border:1px solid var(--border);border-radius:6px">' + brData(x.data_pagamento) + ' · R$ ' + fmt(v) + (Number(x.valor_entrada) > 0 ? ' (entrada)' : ' (saída)') + '<br>' + E(String(x.historico_bancario || '').slice(0, 220)) + '</div>'
      + '<label style="font-size:12px">Banco certo:</label><select id="flBcoNovo" style="' + ESTI + '">' + outras.map(o => '<option value="' + o + '">' + E(NOMES[String(o)] || o) + '</option>').join('') + '</select>'
      + '<div style="font-size:11.5px;color:var(--slate);margin-top:8px">Fica registrado em 🏦 Bancos alterados, de onde você pode voltar ao banco original.</div>';
    const el = dialogoForm('🏦 Alterar banco', corpo, async (box) => {
      const para = Number(box.querySelector('#flBcoNovo').value);
      const r = await trocarBancoLinhas([x], para, 'manual (botão Banco)');
      if (!r.length) { toast('Não mudei o banco. ' + (MOTIVO_TROCA || 'Atualize a tela e tente de novo.'), 'err'); return false; }
      toast('Linha enviada para o ' + (NOMES[String(para)] || para) + ' ✓', 'ok'); renderLancctbRegistroContabil();
    });
    const ok = el.querySelector('#flFormOk'); if (ok) ok.textContent = '🏦 Alterar banco';
  };
  root._flVoltarBanco = async function (id, de) {
    const { data: x } = await _supaClient.from('lancamentos_extrato').select('id,conta_bancaria_id,data_pagamento,valor_entrada,valor_saida,historico_bancario,fonte,status_conciliacao').eq('id', id).maybeSingle();
    if (!x || x.fonte !== 'fluxo' || !['pendente', 'conciliado', 'parcial'].includes(x.status_conciliacao)) { toast('Não dá para voltar: a linha foi ignorada/excluída ou não existe mais.', 'err'); return; }
    if (!confirm('Voltar esta linha para o ' + (NOMES[String(de)] || de) + '?')) return;
    const r = await trocarBancoLinhas([x], de, 'voltou ao banco original');
    if (!r.length) { toast('Não voltei o banco. ' + (MOTIVO_TROCA || ''), 'err'); return; }
    toast('Linha voltou para o ' + (NOMES[String(de)] || de) + ' ✓', 'ok'); root._flAbrirBancos();
  };
  root._flAbrirBancos = async function () {
    const el = document.getElementById('lancctbConteudoAba'); if (!el) return;
    const lista = lerLogBanco(), c = 'padding:5px 8px';
    el.innerHTML = '<div style="padding:20px;color:var(--slate)">Carregando os bancos alterados…</div>';
    const bm = await bancosDosValores(lista);
    el.innerHTML = '<div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:10px"><button class="btn bo bsm" onclick="renderLancctbRegistroContabil()">← Voltar ao Registro Contábil</button><div style="font-size:1.15rem;font-weight:700">🏦 Bancos alterados — ' + E(NOME()) + '</div></div>'
      + '<div style="font-size:12px;color:var(--slate);margin-bottom:10px;max-width:980px">Linhas do Fluxo que estavam em um banco, mas o <b>extrato de outro banco</b> mostra o pagamento (mesmo dia e valor exato). Em vez de justificar com uma Conciliação, a linha foi mandada para o banco certo — automaticamente (ao trazer pagamentos do extrato) ou por você (botão <b>Banco</b> na coluna Saldo). Dá para voltar ao banco original (se o dia não estiver conciliado). Vale de outubro/2026 em diante.</div>'
      + '<div style="overflow:auto;max-height:calc(100vh - 260px);border:1px solid var(--border);border-radius:6px"><table style="width:100%;border-collapse:collapse;font-size:12.5px"><thead style="position:sticky;top:0;background:var(--ink2);color:#fff"><tr><th style="' + c + ';text-align:left">Quando</th><th style="' + c + ';text-align:left">Quem</th><th style="' + c + ';text-align:left">Dia</th><th style="' + c + ';text-align:right">Valor</th><th style="' + c + ';text-align:left">Estava no</th><th style="' + c + ';text-align:left">Foi para o</th><th style="' + c + ';text-align:left">Como</th><th style="' + c + ';text-align:left">Histórico</th><th style="' + c + '"></th></tr></thead><tbody>'
      + (lista.length ? lista.map(x => '<tr style="border-bottom:1px solid var(--border)"><td style="' + c + ';white-space:nowrap">' + E(dtBr(x.em)) + '</td><td style="' + c + '">' + E(x.por || 'automático') + '</td><td style="' + c + ';white-space:nowrap">' + brData(x.dia) + '</td><td style="' + c + ';text-align:right;white-space:nowrap">R$ ' + fmt(x.v) + '</td><td style="' + c + '"><b>' + E(NOMES[String(x.de)] || x.de) + '</b></td><td style="' + c + '"><b>' + E(NOMES[String(x.para)] || x.para) + '</b></td><td style="' + c + ';font-size:11.5px">' + E(x.via || '') + '</td><td style="' + c + ';font-size:11.5px;line-height:1.35;max-width:420px">' + E(x.h || '') + '</td><td style="' + c + ';white-space:nowrap">' + (String(bm.get(x.id)) === String(x.para) ? '<button class="btn bo bsm" onclick="_flVoltarBanco(' + x.id + ',' + x.de + ')">↩ Voltar ao ' + E(NOMES[String(x.de)] || '') + '</button>' : '<span style="font-size:11px;color:var(--slate)">já voltou / mudou</span>') + '</td></tr>').join('') : '<tr><td colspan="9" style="padding:18px;color:var(--slate);text-align:center">Nenhuma linha mudou de banco ainda.</td></tr>')
      + '</tbody></table></div>';
  };
  // ───────── datas alteradas: registro das mudanças + detecção pela data de origem ─────────
  const LOGDATA = () => 'fl_datas_alteradas_' + EID();
  const lerLogData = () => { try { return S.g(LOGDATA()) || []; } catch (e) { return []; } };
  const gravarLogData = es => { if (!es.length) return; try { S.s(LOGDATA(), es.concat(lerLogData()).slice(0, 3000)); } catch (e) {} };
  const quemFez = () => { try { return (currentUser && (currentUser.nome || currentUser.name || currentUser.email)) || ''; } catch (e) { return ''; } };
  const entLog = (x, para, via) => ({ id: x.id, em: new Date().toISOString(), por: quemFez(), conta: x.conta_bancaria_id, fonte: x.fonte || '', v: Number(x.valor_entrada) > 0 ? Number(x.valor_entrada) : -Number(x.valor_saida || 0), h: String(x.historico_bancario || '').slice(0, 200), de: x.data_pagamento, para, via });
  root.__flDat = root.__flDat || { rows: [], f: { banco: '', via: '', texto: '' } };
  root._flAbrirDatas = async function () {
    const el = document.getElementById('lancctbConteudoAba'); if (!el) return;
    el.innerHTML = '<div style="padding:20px;color:var(--slate)">Procurando as datas alteradas…</div>';
    root.__flDat.rows = await carregarDatasAlteradas(); desenharDatas();
  };
  async function carregarDatasAlteradas() {
    const regs = (await todosPorId(() => _supaClient.from('lancamentos_extrato').select('id,conta_bancaria_id,data_pagamento,valor_entrada,valor_saida,historico_bancario,fonte,hash_dedup,status_conciliacao,updated_at').eq('empresa_eid', EID()).in('conta_bancaria_id', ctIds()).in('fonte', ['fluxo', 'extrato_receb', 'extrato_compl', 'ajuste_manual']))).data || [];
    const idsFx = [], idsRef = [];
    regs.forEach(r => { const h = r.hash_dedup || ''; if (h.indexOf('flx') === 0) idsFx.push(+h.slice(3)); else if (h.indexOf('flr') === 0 || h.indexOf('flc') === 0) idsRef.push(+h.slice(3)); });
    const dataFx = new Map(), dataRef = new Map();
    for (let i = 0; i < idsFx.length; i += 200) { const r = await _supaClient.from('fluxo_caixa_lancamentos').select('id,data').in('id', idsFx.slice(i, i + 200)); (r.data || []).forEach(x => dataFx.set(x.id, x.data)); }
    for (let i = 0; i < idsRef.length; i += 200) { const r = await _supaClient.from('lancamentos_extrato').select('id,data_pagamento').in('id', idsRef.slice(i, i + 200)); (r.data || []).forEach(x => dataRef.set(x.id, x.data_pagamento)); }
    const logPorLinha = new Map(); lerLogData().forEach(e => { if (!logPorLinha.has(e.id)) logPorLinha.set(e.id, e); });
    const lista = [];
    regs.forEach(r => {
      const h = r.hash_dedup || ''; let orig = null;
      if (h.indexOf('flx') === 0) orig = dataFx.get(+h.slice(3)); else if (h.indexOf('flr') === 0 || h.indexOf('flc') === 0) orig = dataRef.get(+h.slice(3));
      const l = logPorLinha.get(r.id);
      if (!orig && l) orig = l.de;                                  // ajuste manual: só pelo registro de alterações
      if (!orig || orig === r.data_pagamento) return;
      lista.push({ id: r.id, em: (l && l.em) || r.updated_at, por: (l && l.por) || '', via: (l && l.via) || 'detectada (data diferente da origem)', de: orig, para: r.data_pagamento, conta: r.conta_bancaria_id, fonte: r.fonte, v: Number(r.valor_entrada) > 0 ? Number(r.valor_entrada) : -Number(r.valor_saida || 0), h: String(r.historico_bancario || ''), status: r.status_conciliacao });
    });
    return lista.sort((a, b) => String(b.em || '').localeCompare(String(a.em || '')));
  }
  function datasFiltradas() {
    const f = root.__flDat.f, t = norm(f.texto);
    return root.__flDat.rows.filter(x => (!f.banco || String(x.conta) === f.banco) && (!f.via || (f.via === 'det' ? /^detectada/.test(x.via) : !/^detectada/.test(x.via))) && (!t || norm(x.h).indexOf(t) >= 0));
  }
  function desenharDatas() {
    const el = document.getElementById('lancctbConteudoAba'); if (!el) return;
    const g = root.__flDat, lista = datasFiltradas(), mostra = lista.slice(0, 400), f = g.f, dt = d => { try { return new Date(d).toLocaleString('pt-BR'); } catch (e) { return ''; } };
    const est = 'padding:4px 6px;font-size:12px;border:1px solid var(--border);border-radius:6px;background:var(--white);color:var(--ink)';
    el.innerHTML = '<div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:10px"><button class="btn bo bsm" onclick="renderLancctbRegistroContabil()">← Voltar ao Registro Contábil</button><div style="font-size:1.15rem;font-weight:700">📆 Lançamentos com data alterada — Fast Lube</div></div>'
      + '<div style="font-size:12px;color:var(--slate);margin-bottom:10px;max-width:1000px">Mostra as linhas do Registro cuja data é diferente da data de origem (a do Fluxo de Caixa ou a do extrato). Quando a alteração foi feita pelo site, aparece quem fez e como. Dá para <b>voltar à data original</b> (só linhas ainda não classificadas).</div>'
      + '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:8px"><select style="' + est + '" onchange="__flDat.f.banco=this.value;_flDatasRedesenhar()"><option value="">Todos os bancos</option>' + Object.keys(NOMES).map(k => '<option value="' + k + '"' + (f.banco === k ? ' selected' : '') + '>' + NOMES[k] + '</option>').join('') + '</select>'
      + '<select style="' + est + '" onchange="__flDat.f.via=this.value;_flDatasRedesenhar()"><option value="">Todas</option><option value="reg"' + (f.via === 'reg' ? ' selected' : '') + '>Feitas pelo site (com quem/quando)</option><option value="det"' + (f.via === 'det' ? ' selected' : '') + '>Detectadas pela data de origem</option></select>'
      + '<input style="' + est + ';width:240px" placeholder="🔎 texto do histórico" value="' + E(f.texto) + '" oninput="__flDat.f.texto=this.value;_flDatasRedesenhar(true)">'
      + '<button class="btn bo bsm" onclick="_flReverterDatas()" ' + (lista.some(x => x.status === 'pendente' || x.status === 'ignorado') ? '' : 'disabled') + ' title="Volta TODAS as linhas filtradas (ainda não classificadas) para a data original">↩ Voltar à data original (' + lista.filter(x => x.status === 'pendente' || x.status === 'ignorado').length + ')</button></div>'
      + '<div style="font-size:12px;color:var(--slate);margin-bottom:4px">' + lista.length + ' linha(s) com data alterada' + (lista.length > mostra.length ? ' — mostrando as primeiras ' + mostra.length : '') + '</div>'
      + '<div style="overflow:auto;max-height:calc(100vh - 360px);border:1px solid var(--border);border-radius:6px"><table style="width:100%;border-collapse:collapse;font-size:12.5px"><thead style="position:sticky;top:0;background:var(--ink2);color:#fff"><tr><th style="padding:6px 8px;text-align:left">Alterada em</th><th style="padding:6px 8px;text-align:left">Por</th><th style="padding:6px 8px;text-align:left">Banco</th><th style="padding:6px 8px;text-align:left">Origem</th><th style="padding:6px 8px;text-align:right">Valor</th><th style="padding:6px 8px;text-align:left">Histórico bancário</th><th style="padding:6px 8px;text-align:left;white-space:nowrap">Data original → Data atual</th><th style="padding:6px 8px;text-align:left">Como</th><th style="padding:6px 8px"></th></tr></thead><tbody>'
      + (mostra.length ? mostra.map(x => '<tr style="border-bottom:1px solid var(--border)"><td style="padding:5px 8px;white-space:nowrap;font-size:11.5px">' + dt(x.em) + '</td><td style="padding:5px 8px;font-size:11.5px">' + E(x.por || '—') + '</td><td style="padding:5px 8px;white-space:nowrap">' + E(BANCOS[String(x.conta)] || x.conta) + '</td><td style="padding:5px 8px;white-space:nowrap;font-size:11.5px">' + E(ORIGENS[x.fonte] || '—') + '</td><td style="padding:5px 8px;text-align:right;white-space:nowrap;color:' + (x.v >= 0 ? 'var(--teal)' : '#dc2626') + '">' + (x.v >= 0 ? '+' : '−') + ' R$ ' + fmt(Math.abs(x.v)) + '</td><td style="padding:5px 8px;font-size:11.5px;line-height:1.3;max-width:640px">' + E(x.h) + '</td><td style="padding:5px 8px;white-space:nowrap"><b>' + brData(x.de) + '</b> → <b>' + brData(x.para) + '</b></td><td style="padding:5px 8px;font-size:11.5px">' + E(x.via) + '</td><td style="padding:5px 8px">' + ((x.status === 'pendente' || x.status === 'ignorado') ? '<button class="btn bo bsm" title="Voltar esta linha à data original" onclick="_flReverterDatas(' + x.id + ')">↩</button>' : '<span title="Já classificada: desclassifique para mudar a data" style="font-size:11px;color:var(--slate)">classificada</span>') + '</td></tr>').join('') : '<tr><td colspan="9" style="padding:20px;text-align:center;color:var(--slate)">Nenhuma linha com data diferente da origem.</td></tr>')
      + '</tbody></table></div>';
  }
  root._flDatasRedesenhar = function (mantemFoco) {
    const a = document.activeElement, ph = a && a.getAttribute && a.getAttribute('placeholder'), pos = a && a.selectionStart; desenharDatas();
    if (mantemFoco && ph) { const n = [...document.querySelectorAll('#lancctbConteudoAba input')].find(i => i.getAttribute('placeholder') === ph); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) {} } }
  };
  root._flReverterDatas = async function (idUnico) {
    const alvo = (idUnico ? root.__flDat.rows.filter(x => x.id === idUnico) : datasFiltradas()).filter(x => x.status === 'pendente' || x.status === 'ignorado');
    if (!alvo.length) { toast('Nenhuma linha para reverter.', 'err'); return; }
    if (!confirm('Voltar ' + alvo.length + ' linha(s) para a data original?')) return;
    let feitas = 0; const logs = [];
    for (let i = 0; i < alvo.length; i += 20) {
      await Promise.all(alvo.slice(i, i + 20).map(async x => { const r = await _supaClient.from('lancamentos_extrato').update({ data_pagamento: x.de }).eq('id', x.id).in('status_conciliacao', ['pendente', 'ignorado']).select('id'); if (!r.error && (r.data || []).length) { feitas++; logs.push({ id: x.id, em: new Date().toISOString(), por: quemFez(), conta: x.conta, fonte: x.fonte, v: x.v, h: x.h.slice(0, 200), de: x.para, para: x.de, via: 'voltou à data original' }); } }));
    }
    gravarLogData(logs);
    toast(feitas + ' linha(s) voltaram à data original ✓', 'ok'); root._flAbrirDatas();
  };

  // ───────── página "Ignorados": resgatar linhas ignoradas (mesmo banco, outro banco, outra data) ─────────
  const BANCOS = NOMES;
  const ORIGENS = { fluxo: 'Fluxo de Caixa', extrato_receb: 'Extrato · recebimento', extrato_compl: 'Extrato · pagamento', conciliacao: 'Conciliação', ajuste_manual: 'Ajuste manual' };
  root.__flIgn = root.__flIgn || { rows: [], f: { banco: '', origem: '', texto: '', de: '', ate: '', valor: '' }, sel: new Set() };
  root._flAbrirIgnorados = async function () {
    const el = document.getElementById('lancctbConteudoAba'); if (!el) return;
    el.innerHTML = '<div style="padding:20px;color:var(--slate)">Carregando as linhas ignoradas…</div>';
    const r = await todosPorId(() => _supaClient.from('lancamentos_extrato').select('id,conta_bancaria_id,data_pagamento,valor_entrada,valor_saida,historico_bancario,fonte').eq('empresa_eid', EID()).in('conta_bancaria_id', ctIds()).eq('status_conciliacao', 'ignorado'));
    root.__flIgn.rows = (r.data || []).sort(porDataId); root.__flIgn.sel = new Set(); desenharIgnorados();
  };
  function ignFiltradas() {
    const f = root.__flIgn.f, t = norm(f.texto), v = f.valor ? num(f.valor) : 0;
    return root.__flIgn.rows.filter(x => (!f.banco || String(x.conta_bancaria_id) === f.banco) && (!f.origem || (x.fonte || '') === f.origem) && (!f.de || x.data_pagamento >= f.de) && (!f.ate || x.data_pagamento <= f.ate)
      && (!t || norm(x.historico_bancario).indexOf(t) >= 0) && (!v || Math.abs(Number(x.valor_saida || x.valor_entrada) - v) < 0.005));
  }
  function desenharIgnorados() {
    const el = document.getElementById('lancctbConteudoAba'); if (!el) return;
    const g = root.__flIgn, lista = ignFiltradas(), mostra = lista.slice(0, 400), f = g.f;
    const sel = x => 'style="padding:4px 6px;font-size:12px;border:1px solid var(--border);border-radius:6px;background:var(--white);color:var(--ink)"';
    const opB = '<option value="">Todos os bancos</option>' + Object.keys(BANCOS).map(k => '<option value="' + k + '"' + (f.banco === k ? ' selected' : '') + '>' + BANCOS[k] + '</option>').join('');
    const opO = '<option value="">Todas as origens</option>' + Object.keys(ORIGENS).map(k => '<option value="' + k + '"' + (f.origem === k ? ' selected' : '') + '>' + ORIGENS[k] + '</option>').join('');
    let h = '<div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:10px"><button class="btn bo bsm" onclick="renderLancctbRegistroContabil()">← Voltar ao Registro Contábil</button><div style="font-size:1.15rem;font-weight:700">🚫 Lançamentos ignorados — Fast Lube</div></div>'
      + '<div style="font-size:12px;color:var(--slate);margin-bottom:10px;max-width:980px">Aqui ficam as linhas que você ignorou (fora do saldo e do TXT). Se ela faltar em outro banco, ou em outra data, <b>resgate</b>: ela volta como pendente no banco e na data que você escolher.</div>'
      + '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:8px">'
      + '<select ' + sel() + ' onchange="__flIgn.f.banco=this.value;_flIgnRedesenhar()">' + opB + '</select><select ' + sel() + ' onchange="__flIgn.f.origem=this.value;_flIgnRedesenhar()">' + opO + '</select>'
      + '<input style="width:220px;padding:4px 6px;font-size:12px;border:1px solid var(--border);border-radius:6px;background:var(--white);color:var(--ink)" placeholder="🔎 texto do histórico" value="' + E(f.texto) + '" oninput="__flIgn.f.texto=this.value;_flIgnRedesenhar(true)"><input style="width:110px;padding:4px 6px;font-size:12px;border:1px solid var(--border);border-radius:6px;background:var(--white);color:var(--ink)" placeholder="valor" value="' + E(f.valor) + '" oninput="__flIgn.f.valor=this.value;_flIgnRedesenhar(true)">'
      + '<span style="font-size:11.5px;color:var(--slate)">de</span><input type="date" ' + sel() + ' value="' + E(f.de) + '" onchange="__flIgn.f.de=this.value;_flIgnRedesenhar()"><span style="font-size:11.5px;color:var(--slate)">até</span><input type="date" ' + sel() + ' value="' + E(f.ate) + '" onchange="__flIgn.f.ate=this.value;_flIgnRedesenhar()"></div>'
      + '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:8px 0;padding:8px 10px;border:1px solid var(--border);border-radius:8px;max-width:980px"><b style="font-size:12.5px">Resgatar selecionadas (' + g.sel.size + '):</b>'
      + '<select id="flIgnBanco" ' + sel() + '><option value="">no mesmo banco</option>' + Object.keys(NOMES).map(k => '<option value="' + k + '">para o ' + NOMES[k] + '</option>').join('') + '</select>'
      + '<span style="font-size:11.5px;color:var(--slate)">na data</span><input id="flIgnData" type="date" ' + sel() + ' title="Deixe em branco para manter a data da linha"><span style="font-size:11px;color:var(--slate)">(em branco = mantém a data)</span>'
      + '<button class="btn bp bsm" onclick="_flResgatar()" ' + (g.sel.size ? '' : 'disabled') + '>↩ Resgatar</button></div>'
      + '<div style="font-size:12px;color:var(--slate);margin-bottom:4px">' + lista.length + ' linha(s) ignorada(s)' + (lista.length > mostra.length ? ' — mostrando as primeiras ' + mostra.length + ' (refine o filtro)' : '') + '</div>'
      + '<div style="overflow:auto;max-height:calc(100vh - 380px);border:1px solid var(--border);border-radius:6px"><table style="width:100%;border-collapse:collapse;font-size:12.5px"><thead style="position:sticky;top:0;background:var(--ink2);color:#fff"><tr><th style="padding:6px 8px"><input type="checkbox" onchange="_flIgnSelTodos(this.checked)"></th><th style="padding:6px 8px;text-align:left">Banco</th><th style="padding:6px 8px;text-align:left">Data</th><th style="padding:6px 8px;text-align:left">Origem</th><th style="padding:6px 8px;text-align:right">Valor</th><th style="padding:6px 8px;text-align:left">Histórico bancário</th><th style="padding:6px 8px"></th></tr></thead><tbody>'
      + (mostra.length ? mostra.map(x => { const ent = Number(x.valor_entrada) > 0; return '<tr style="border-bottom:1px solid var(--border)"><td style="padding:5px 8px;text-align:center"><input type="checkbox" ' + (g.sel.has(x.id) ? 'checked' : '') + ' onchange="_flIgnSel(' + x.id + ',this.checked)"></td><td style="padding:5px 8px;white-space:nowrap">' + E(BANCOS[String(x.conta_bancaria_id)] || x.conta_bancaria_id) + '</td><td style="padding:5px 8px;white-space:nowrap">' + brData(x.data_pagamento) + '</td><td style="padding:5px 8px;white-space:nowrap;font-size:11.5px">' + E(ORIGENS[x.fonte] || '—') + '</td><td style="padding:5px 8px;text-align:right;white-space:nowrap;color:' + (ent ? 'var(--teal)' : '#dc2626') + '">' + (ent ? '+' : '−') + ' R$ ' + fmt(ent ? x.valor_entrada : x.valor_saida) + '</td><td style="padding:5px 8px;font-size:11.5px;line-height:1.3;max-width:760px">' + E(String(x.historico_bancario || '')) + '</td><td style="padding:5px 8px;text-align:center"><button class="btn bo bsm" title="Resgatar só esta linha, no mesmo banco e na mesma data" onclick="_flResgatar(' + x.id + ')">↩</button></td></tr>'; }).join('') : '<tr><td colspan="7" style="padding:20px;text-align:center;color:var(--slate)">Nenhuma linha ignorada com esses filtros.</td></tr>')
      + '</tbody></table></div>';
    el.innerHTML = h;
  }
  root._flIgnRedesenhar = function (mantemFoco) {
    const a = document.activeElement, id = a && a.getAttribute && a.getAttribute('placeholder'), pos = a && a.selectionStart; desenharIgnorados();
    if (mantemFoco && id) { const n = [...document.querySelectorAll('#lancctbConteudoAba input')].find(i => i.getAttribute('placeholder') === id); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) {} } }
  };
  root._flIgnSel = function (id, on) { const s0 = root.__flIgn.sel; if (on) s0.add(id); else s0.delete(id); const b = document.querySelector('#lancctbConteudoAba b'); desenharIgnorados(); };
  root._flIgnSelTodos = function (on) { const s0 = root.__flIgn.sel; ignFiltradas().slice(0, 400).forEach(x => { if (on) s0.add(x.id); else s0.delete(x.id); }); desenharIgnorados(); };
  root._flResgatar = async function (idUnico) {
    const g = root.__flIgn, ids = idUnico ? [idUnico] : [...g.sel]; if (!ids.length) { toast('Marque as linhas que quer resgatar.', 'err'); return; }
    const banco = (document.getElementById('flIgnBanco') || {}).value || '', data = (document.getElementById('flIgnData') || {}).value || '';
    const rot = (banco ? ' para o ' + BANCOS[banco] : ' no mesmo banco') + (data ? ', com a data ' + brData(data) : ', mantendo a data');
    if (DESDE_ALT() && (data && data < DESDE_ALT())) { toast('A data nova precisa ser de ' + brData(DESDE_ALT()) + ' em diante (meses anteriores estão fechados).', 'err'); return; }
    const mapa0 = new Map(g.rows.map(x => [x.id, x])), idsAntigos = ids.filter(i => DESDE_ALT() && mapa0.get(i) && String(mapa0.get(i).data_pagamento) < DESDE_ALT());
    if (idsAntigos.length) { ids.splice(0, ids.length, ...ids.filter(i => idsAntigos.indexOf(i) < 0)); if (!ids.length) { toast('As linhas marcadas são de meses anteriores a ' + brData(DESDE_ALT()) + ' (já fechados): o site não mexe nelas.', 'err'); return; } }
    if (!confirm('Resgatar ' + ids.length + ' linha(s)' + rot + '? Elas voltam como pendentes e entram no saldo.' + (idsAntigos.length ? '\n\n(' + idsAntigos.length + ' de meses anteriores a ' + brData(DESDE_ALT()) + ' ficam como estão.)' : ''))) return;
    let feitas = 0;
    for (let i = 0; i < ids.length; i += 200) {
      const lote = ids.slice(i, i + 200), up = { status_conciliacao: 'pendente' }; if (banco) up.conta_bancaria_id = Number(banco); if (data) up.data_pagamento = data;
      const r = await _supaClient.from('lancamentos_extrato').update(up).in('id', lote).eq('status_conciliacao', 'ignorado').select('id');
      if (r.error) { toast('Erro ao resgatar: ' + r.error.message, 'err'); return; }
      feitas += (r.data || []).length;
      if (data) { const mapa = new Map(g.rows.map(x => [x.id, x])); gravarLogData((r.data || []).map(row => mapa.get(row.id)).filter(a => a && a.data_pagamento !== data).map(a => entLog(a, data, 'resgate (🚫 Ignorados)'))); }
      if (banco) { await _supaClient.from('fluxo_caixa_lancamentos').update({ conta_bancaria_id: Number(banco) }).in('lancamento_extrato_id', lote); const mp = new Map(g.rows.map(x => [x.id, x])); gravarLogBanco((r.data || []).map(row => mp.get(row.id)).filter(a => a && String(a.conta_bancaria_id) !== String(banco)).map(a => ({ id: a.id, em: new Date().toISOString(), por: quemFez(), de: Number(a.conta_bancaria_id), para: Number(banco), dia: data || a.data_pagamento, v: Number(a.valor_entrada) > 0 ? Number(a.valor_entrada) : -Number(a.valor_saida || 0), h: String(a.historico_bancario || '').slice(0, 200), via: 'resgate (🚫 Ignorados)' }))); }
    }
    logIgnorados(ids, 'resgatou (página Ignorados)');
    toast(feitas + ' linha(s) resgatada(s)' + rot + ' ✓', 'ok');
    root.__flIgn.rows = root.__flIgn.rows.filter(x => ids.indexOf(x.id) < 0); root.__flIgn.sel = new Set(); desenharIgnorados();
  };

  // ───────── página "Valores alterados" + Excel para o cliente ─────────
  const dtBr = d => { try { return d ? new Date(d).toLocaleString('pt-BR') : ''; } catch (e) { return ''; } };
  const tipoValor = x => /^(tributo|ICMS)/i.test(x.via || '') ? 'Automático' : /^consolid/i.test(x.via || '') ? 'Consolidação' : 'Manual';
  // banco de cada linha alterada (o registro não guarda a conta: busca pelo id da linha)
  async function bancosDosValores(lista) {
    const ids = [...new Set(lista.map(x => x.id).filter(Boolean))], m = new Map();
    for (let i = 0; i < ids.length; i += 200) { const r = await _supaClient.from('lancamentos_extrato').select('id,conta_bancaria_id,historico_bancario').in('id', ids.slice(i, i + 200)); (r.data || []).forEach(x => { m.set(x.id, x.conta_bancaria_id); m.set('h' + x.id, x.historico_bancario); }); }
    return m;
  }
  const NOME_BANCO = NOMES;
  root._flAbrirValores = async function () {
    const el = document.getElementById('lancctbConteudoAba'); if (!el) return;
    const lista = (S.g('fl_valores_alterados_' + EID()) || []), c = 'padding:5px 8px';
    el.innerHTML = '<div style="padding:20px;color:var(--slate)">Carregando os valores alterados…</div>';
    const bm = await bancosDosValores(lista), bco = x => NOME_BANCO[String(x.conta || bm.get(x.id))] || '', hbc = x => String(bm.get('h' + x.id) || x.nome || '');
    el.innerHTML = '<div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:10px"><button class="btn bo bsm" onclick="renderLancctbRegistroContabil()">← Voltar ao Registro Contábil</button><div style="font-size:1.15rem;font-weight:700">💲 Valores alterados — Fast Lube</div><button class="btn bo bsm" onclick="_flExcelRelatorio(\'valores\')">📊 Gerar Excel</button></div>'
      + '<div style="font-size:12px;color:var(--slate);margin-bottom:10px;max-width:980px">Linhas do Fluxo cujo valor foi corrigido para bater com o extrato (✏️ ao lado do valor, ou ajuste automático de centavos em tributos). O valor original fica guardado aqui.</div>'
      + '<div style="overflow:auto;max-height:calc(100vh - 260px);border:1px solid var(--border);border-radius:6px"><table style="width:100%;border-collapse:collapse;font-size:12.5px"><thead style="position:sticky;top:0;background:var(--ink2);color:#fff"><tr><th style="' + c + ';text-align:left">Quando</th><th style="' + c + ';text-align:left">Quem</th><th style="' + c + ';text-align:left">Banco</th><th style="' + c + ';text-align:left">Dia</th><th style="' + c + ';text-align:left">Histórico bancário</th><th style="' + c + ';text-align:right">Valor no Fluxo</th><th style="' + c + ';text-align:right">Valor correto</th><th style="' + c + ';text-align:right">Diferença</th><th style="' + c + ';text-align:left">Tipo</th><th style="' + c + ';text-align:left">Como</th></tr></thead><tbody>'
      + (lista.length ? lista.map(x => '<tr style="border-bottom:1px solid var(--border)"><td style="' + c + ';white-space:nowrap">' + E(dtBr(x.em)) + '</td><td style="' + c + '">' + E(x.por || '') + '</td><td style="' + c + ';white-space:nowrap">' + E(bco(x)) + '</td><td style="' + c + ';white-space:nowrap">' + brData(x.dia) + '</td><td style="' + c + ';font-size:11.5px;line-height:1.3;max-width:620px">' + E(hbc(x)) + '</td><td style="' + c + ';text-align:right">R$ ' + fmt(x.de) + '</td><td style="' + c + ';text-align:right">R$ ' + fmt(x.para) + '</td><td style="' + c + ';text-align:right;color:' + (x.para - x.de < 0 ? '#dc2626' : 'var(--teal)') + '">' + fmt(x.para - x.de) + '</td><td style="' + c + ';font-weight:600;color:' + (tipoValor(x) === 'Automático' ? '#d97706' : 'var(--ink)') + '">' + tipoValor(x) + '</td><td style="' + c + ';font-size:11.5px">' + E(x.via || '') + '</td></tr>').join('') : '<tr><td colspan="10" style="padding:20px;text-align:center;color:var(--slate)">Nenhum valor foi alterado até agora.</td></tr>')
      + '</tbody></table></div>';
  };
  root._flExcelClienteBtnHtml = () => (ativo() ? '<button class="btn bo btn-excel-fl" onclick="_flExcelCliente()" title="Gera um Excel para o cliente, do MÊS que você escolher, com uma aba para cada tela: Ajustes e conciliações, Datas alteradas, Valores alterados, Bancos alterados, Ignorados, Excluídos, Impedidos e Fluxo × extrato por dia.">📊 Excel p/ cliente</button>' : '');
  root._flExcelCliente = function () {
    const m0 = (/^\d{4}-\d{2}$/.test(_lancctbRegistroMes || '') ? _lancctbRegistroMes : new Date().toISOString().slice(0, 7));
    const el = dialogoForm('📊 Excel p/ cliente — escolha o mês', '<div style="font-size:12.5px;margin-bottom:8px">O Excel traz <b>uma aba para cada tela</b> (ajustes e conciliações, datas alteradas, valores alterados, bancos alterados, ignorados, excluídos e impedidos) e o Fluxo × extrato por dia, <b>só do mês escolhido</b>.</div><label style="font-size:12px">Mês:</label> <input id="flExMes" type="month" min="2026-01" max="2026-12" value="' + E(m0) + '" style="' + ESTI + ';max-width:200px">', async (box) => {
      const mes = (box.querySelector('#flExMes').value || '').trim(); if (!/^\d{4}-\d{2}$/.test(mes)) { toast('Escolha o mês.', 'err'); return false; }
      await root._flExcelRelatorio('todos', mes);
    });
    const ok = el.querySelector('#flFormOk'); if (ok) ok.textContent = '📊 Gerar Excel';
  };
  root._flExcelRelatorio = async function (qual, mes) {
    if (typeof XLSX === 'undefined') { toast('Biblioteca de Excel não carregada.', 'err'); return; }
    toast('Montando o Excel…', 'info');
    const noMes = d => !mes || String(d || '').slice(0, 7) === mes;
    const B = NOMES, ROT = { fluxo: 'Fluxo de Caixa', extrato_receb: 'Extrato · recebimento', extrato_compl: 'Extrato · pagamento', conciliacao: 'Conciliação', ajuste_manual: 'Ajuste manual' };
    const dBr = d => d ? brData(d) : '';
    const wb = XLSX.utils.book_new(), add = (nome, cab, linhas, larg) => { const ws = XLSX.utils.aoa_to_sheet([cab].concat(linhas.length ? linhas : [['(nada a informar)']])); ws['!cols'] = (larg || cab.map(() => 18)).map(w => ({ wch: w })); XLSX.utils.book_append_sheet(wb, ws, nome); };
    const sel = 'id,conta_bancaria_id,data_pagamento,valor_entrada,valor_saida,historico_bancario,fonte,status_conciliacao';
    if (qual === 'todos' || qual === 'ajustes') {
      const r = (await todosPorId(() => _supaClient.from('lancamentos_extrato').select(sel).eq('empresa_eid', EID()).in('conta_bancaria_id', ctIds()).in('fonte', ['ajuste_manual', 'conciliacao']).neq('status_conciliacao', 'ignorado'))).data || [];
      add('Ajustes e conciliações', ['Banco', 'Data', 'Tipo', 'Entrada', 'Saída', 'Histórico'], r.filter(x => noMes(x.data_pagamento)).sort(porDataId).map(x => [B[String(x.conta_bancaria_id)] || x.conta_bancaria_id, dBr(x.data_pagamento), ROT[x.fonte] || x.fonte, Number(x.valor_entrada) || '', Number(x.valor_saida) || '', String(x.historico_bancario || '')]), [16, 12, 16, 14, 14, 110]);
    }
    if (qual === 'todos' || qual === 'datas') {
      const d = await carregarDatasAlteradas();
      add('Datas alteradas', ['Banco', 'Data original', 'Data nova', 'Valor', 'Lançamento', 'Quando', 'Quem', 'Como'], d.filter(x => noMes(x.para) || noMes(x.de)).map(x => [B[String(x.conta)] || x.conta, dBr(x.de), dBr(x.para), x.v, String(x.h || ''), dtBr(x.em), x.por || '', x.via || '']), [16, 14, 12, 14, 80, 18, 18, 30]);
    }
    if (qual === 'todos' || qual === 'valores') {
      const v = S.g('fl_valores_alterados_' + EID()) || [], bm = await bancosDosValores(v);
      add('Valores alterados', ['Banco', 'Dia', 'Histórico bancário', 'Valor no Fluxo', 'Valor correto', 'Diferença', 'Tipo', 'Quando', 'Quem', 'Como'], v.filter(x => noMes(x.dia)).map(x => [NOME_BANCO[String(x.conta || bm.get(x.id))] || '', dBr(x.dia), String(bm.get('h' + x.id) || x.nome || ''), x.de, x.para, Math.round((x.para - x.de) * 100) / 100, tipoValor(x), dtBr(x.em), x.por || '', x.via || '']), [16, 12, 120, 16, 16, 12, 14, 18, 18, 50]);
    }
    if (qual === 'todos' || qual === 'ignorados') {
      const r = (await todosPorId(() => _supaClient.from('lancamentos_extrato').select(sel).eq('empresa_eid', EID()).in('conta_bancaria_id', ctIds()).eq('status_conciliacao', 'ignorado'))).data || [];
      add('Ignorados', ['Banco', 'Data', 'Origem', 'Entrada', 'Saída', 'Histórico'], r.filter(x => noMes(x.data_pagamento)).sort(porDataId).map(x => [B[String(x.conta_bancaria_id)] || x.conta_bancaria_id, dBr(x.data_pagamento), ROT[x.fonte] || x.fonte, Number(x.valor_entrada) || '', Number(x.valor_saida) || '', String(x.historico_bancario || '')]), [16, 12, 22, 14, 14, 110]);
    }
    if (qual === 'todos' || qual === 'bancos') {
      add('Bancos alterados', ['Dia', 'Valor', 'Estava no', 'Foi para o', 'Histórico', 'Quando', 'Quem', 'Como'], lerLogBanco().filter(x => noMes(x.dia)).map(x => [dBr(x.dia), x.v, B[String(x.de)] || x.de, B[String(x.para)] || x.para, String(x.h || ''), dtBr(x.em), x.por || 'automático', x.via || '']), [12, 14, 16, 16, 90, 18, 18, 50]);
    }
    if (qual === 'todos' || qual === 'excluidos') {
      add('Excluídos', ['Banco', 'Data', 'Origem', 'Entrada', 'Saída', 'Histórico', 'Excluída em', 'Por', 'Como', 'Restaurada'], lerEx().filter(x => noMes(x.data)).map(x => [B[String(x.conta)] || x.conta, dBr(x.data), ROT[x.fonte] || x.fonte, Number(x.ve) || '', Number(x.vs) || '', String(x.h || ''), dtBr(x.em), x.por || '', x.via || '', x.restaurada ? 'sim' : '']), [16, 12, 22, 14, 14, 100, 18, 18, 40, 10]);
    }
    if (qual === 'todos' || qual === 'impedidos') {
      add('Impedidos', ['Partes do histórico impedidas', 'Vale desde', 'Criada em', 'Por', 'Liberada a partir de'], lerImp().filter(r => !mes || !r.inicio || r.inicio <= mes).map(r => [partesDe(r).join(' + '), r.inicio ? r.inicio.slice(5, 7) + '/' + r.inicio.slice(0, 4) : '', r.criada ? new Date(r.criada).toLocaleDateString('pt-BR') : '', r.por || '', r.desde ? r.desde.slice(5, 7) + '/' + r.desde.slice(0, 4) : '']), [80, 14, 14, 18, 20]);
    }
    if (qual === 'todos') {
      // Fluxo × extrato por dia, no mês filtrado na tela: onde o Fluxo do cliente não bate com o extrato
      const conta = contaAtual(), p = mes ? { de: mes + '-01', ate: mes + '-' + String(new Date(+mes.slice(0, 4), +mes.slice(5, 7), 0).getDate()).padStart(2, '0') } : { de: _lancctbRegistroDataDe || '', ate: _lancctbRegistroDataAte || '' };
      const ref = await carregarRef(conta, p), reg = await carregarRegistro(conta, p.de, p.ate);
      const dias = {}; const ac = (d, k, v) => { (dias[d] = dias[d] || { re: 0, rs: 0, ge: 0, gs: 0 })[k] += v; };
      ref.forEach(x => { ac(x.data_pagamento, 're', cents(x.valor_entrada)); ac(x.data_pagamento, 'rs', cents(x.valor_saida)); });
      reg.filter(x => x.fonte === 'fluxo').forEach(x => { ac(x.data_pagamento, 'ge', cents(x.valor_entrada)); ac(x.data_pagamento, 'gs', cents(x.valor_saida)); });
      add('Fluxo x extrato por dia', ['Banco', 'Dia', 'Entradas extrato', 'Entradas Fluxo', 'Diferença entradas', 'Saídas extrato', 'Saídas Fluxo', 'Diferença saídas'], Object.keys(dias).sort().map(d => { const x = dias[d]; return [nomeBanco(conta), dBr(d), x.re / 100, x.ge / 100, (x.re - x.ge) / 100, x.rs / 100, x.gs / 100, (x.rs - x.gs) / 100]; }), [16, 12, 18, 18, 18, 18, 18, 18]);
    }
    XLSX.writeFile(wb, NOME() + ' - ' + (qual === 'todos' ? 'ajustes para o cliente' : qual) + (mes ? ' - ' + mes : '') + ' - ' + new Date().toISOString().slice(0, 10) + '.xlsx');
    toast('Excel gerado ✓', 'ok');
  };


  // ───────── as 6 telas de acompanhamento (Ignorados, Excluídos, Impedidos, Valores alterados, Bancos alterados, Datas alteradas) ─────────
  // Pedido do usuário 18/11/2026: todas com FILTRO por coluna e botão de EXCEL. Entra por cima do que a tela já desenha (e de novo a cada redesenho), sem mexer no resto.
  const TELAS_FL = [['Ignorados', 'Ignorados'], ['Excluídos', 'Excluídos'], ['Impedidos', 'Impedidos'], ['Valores alterados', 'Valores alterados'], ['Bancos alterados', 'Bancos alterados'], ['Datas alteradas', 'Datas alteradas']];
  const FILT_FL = {};
  function melhorarTelaFL() {
    const aba = document.getElementById('lancctbConteudoAba'); if (!aba) return;
    const tit = [...aba.querySelectorAll('div')].find(d => /font-size:1\.15rem/.test(d.getAttribute('style') || '') && TELAS_FL.some(t => String(d.textContent || '').indexOf(t[0]) >= 0 && /—/.test(d.textContent || ''))); if (!tit) return;
    const tela = TELAS_FL.find(t => String(tit.textContent).indexOf(t[0]) >= 0)[1];
    const tbls = [...aba.querySelectorAll('table')].filter(t => !t.getAttribute('data-flf')); if (!tbls.length) return;
    const tbl = tbls.sort((a, b) => b.rows.length - a.rows.length)[0], thead = tbl.tHead; if (!thead || !thead.rows[0]) return;
    tbl.setAttribute('data-flf', tela);
    const cols = [...thead.rows[0].cells], est = 'width:100%;min-width:54px;padding:2px 4px;font-size:11px;border:1px solid var(--border);border-radius:4px;background:var(--white);color:var(--ink)';
    const fr = document.createElement('tr'); fr.setAttribute('data-flf-linha', '1');
    cols.forEach((th, i) => { const c = document.createElement('th'); c.style.cssText = 'padding:3px 4px;background:var(--ink2)'; if (String(th.textContent || '').trim()) { const inp = document.createElement('input'); inp.style.cssText = est; inp.placeholder = 'filtrar'; inp.value = (FILT_FL[tela] || [])[i] || ''; inp.oninput = () => { (FILT_FL[tela] = FILT_FL[tela] || [])[i] = inp.value; aplicarFiltroFL(tbl, tela); }; c.appendChild(inp); } fr.appendChild(c); });
    thead.appendChild(fr);
    const info = document.createElement('div'); info.id = 'flfConta'; info.style.cssText = 'font-size:12px;color:var(--slate);margin:4px 0'; tbl.parentElement.parentElement.insertBefore(info, tbl.parentElement);
    const barra = tit.parentElement; if (barra && !/Excel/i.test(barra.textContent || '')) { const b = document.createElement('button'); b.className = 'btn bo bsm btn-excel-fl'; b.innerHTML = '📊 Gerar Excel'; b.title = 'Gera o Excel do que está aparecendo (com os filtros aplicados)'; b.onclick = () => root._flExcelTela(); barra.appendChild(b); }
    aplicarFiltroFL(tbl, tela);
  }
  function aplicarFiltroFL(tbl, tela) {
    const fs = (FILT_FL[tela] || []).map(v => norm(v)); let tot = 0, ok = 0;
    [...tbl.tBodies].forEach(tb => [...tb.rows].forEach(tr => {
      if (tr.cells.length < 2) return; tot++;
      const bate = fs.every((f, i) => !f || (tr.cells[i] && norm(tr.cells[i].textContent).indexOf(f) >= 0));
      tr.style.display = bate ? '' : 'none'; if (bate) ok++;
    }));
    const info = document.getElementById('flfConta'); if (info) info.textContent = ok + ' de ' + tot + ' linha(s) na tela' + (fs.some(Boolean) ? ' (filtradas)' : '');
  }
  root._flExcelTela = function () {
    if (typeof XLSX === 'undefined') { toast('Biblioteca de Excel não carregada.', 'err'); return; }
    const tbl = document.querySelector('#lancctbConteudoAba table[data-flf]'); if (!tbl) { toast('Nada para exportar.', 'err'); return; }
    const tela = tbl.getAttribute('data-flf'), cab = [...tbl.tHead.rows[0].cells], idx = cab.map((c, i) => i).filter(i => String(cab[i].textContent || '').trim());
    const linhas = []; [...tbl.tBodies].forEach(tb => [...tb.rows].forEach(tr => { if (tr.style.display === 'none' || tr.cells.length < 2) return; linhas.push(idx.map(i => String((tr.cells[i] && tr.cells[i].textContent) || '').replace(/\s+/g, ' ').trim())); }));
    const ws = XLSX.utils.aoa_to_sheet([idx.map(i => String(cab[i].textContent).trim())].concat(linhas.length ? linhas : [['(nada a informar)']])); ws['!cols'] = idx.map(() => ({ wch: 22 }));
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, tela.slice(0, 31));
    XLSX.writeFile(wb, NOME() + ' - ' + tela + ' - ' + new Date().toISOString().slice(0, 10) + '.xlsx'); toast('Excel gerado ✓ (' + linhas.length + ' linha(s))', 'ok');
  };
  { let t0 = null; try { new MutationObserver(() => { clearTimeout(t0); t0 = setTimeout(() => { try { melhorarTelaFL(); } catch (e) {} }, 70); }).observe(document.body, { childList: true, subtree: true }); } catch (e) {} }

  // ───────── ajuste manual, editar data, excluir ajuste ─────────
  function dialogoForm(titulo, corpo, aoSalvar, comSemAprender) {
    let el = document.getElementById('mFlForm');
    if (!el) { el = document.createElement('div'); el.className = 'mb'; el.id = 'mFlForm'; el.innerHTML = '<div class="modal" style="width:96%;max-width:520px"></div>'; document.body.appendChild(el); }
    el.firstChild.innerHTML = '<div class="mt" style="display:flex;justify-content:space-between;align-items:center"><span>' + titulo + '</span><button id="flFormX" style="background:none;border:none;font-size:18px;cursor:pointer;color:var(--slate)">✕</button></div><div style="margin:8px 0">' + corpo + '</div><div class="ma"><button class="btn bp" id="flFormOk">' + (comSemAprender ? 'Salvar e aprender' : 'Salvar') + '</button>' + (comSemAprender ? '<button class="btn bo" id="flFormSemAp" title="Corrige só esta linha, sem guardar o pagador na memória (correção pontual)">Salvar sem aprender</button>' : '') + '<button class="btn bo" id="flFormCancel">Cancelar</button></div>';
    const fechar = () => closeModal('mFlForm');
    el.querySelector('#flFormX').onclick = el.querySelector('#flFormCancel').onclick = fechar;
    el.querySelector('#flFormOk').onclick = async () => { const r = await aoSalvar(el, true); if (r !== false) fechar(); };
    const sa = el.querySelector('#flFormSemAp'); if (sa) sa.onclick = async () => { const r = await aoSalvar(el, false); if (r !== false) fechar(); };
    openModal('mFlForm'); return el;
  }
  const num = t => { const x = parseFloat(String(t || '').replace(/\./g, '').replace(',', '.')); return isNaN(x) ? 0 : x; };
  const ESTI = 'width:100%;padding:6px 8px;border:1px solid var(--border);border-radius:6px;background:var(--white);color:var(--ink);font:inherit';
  const HIST_AJUSTE = 'Ajuste incluído para acerto do saldo diário';
  async function difDia(conta, dia) {
    const { data: ag } = await agSaldo(conta, 'saldo_inicial');
    const ref = await carregarRef(conta, { de: '', ate: dia }), reg = await carregarRegistro(conta, '', dia);
    const liq = l => l.reduce((a, x) => a + cents(x.valor_entrada) - cents(x.valor_saida), 0);
    return liq(ref) - liq(reg); // extrato − Registro ao fim do dia (centavos)
  }
  root._flNovoAjuste = async function () {
    if (!ativo()) return;
    const conta = contaAtual();
    const dia = _lancctbRegistroDataExata || ((_lancctbRegistroDataDe && _lancctbRegistroDataDe === _lancctbRegistroDataAte) ? _lancctbRegistroDataDe : '') || _lancctbRegistroDataDe || '';
    let sug = null; if (dia) { try { sug = await difDia(conta, dia); } catch (e) {} }
    const tipo0 = sug != null && sug > 0 ? 'entrada' : 'saida', val0 = sug ? fmt(Math.abs(sug) / 100) : '';
    dialogoForm('➕ Adicionar ajuste — ' + E(nomeBanco(conta)),
      '<div style="font-size:12px;color:var(--slate);margin-bottom:8px">A linha entra com origem <b>Ajuste manual</b> (em amarelo) e dá para editar ou excluir depois.' + (sug != null ? '<br>Diferença do dia ' + brData(dia) + ' (extrato − Registro): <b>R$ ' + fmt(sug / 100) + '</b> ' + (sug === 0 ? '(já bate)' : '(valor sugerido abaixo)') : '') + '</div>'
      + '<label style="font-size:12px">Data</label><input id="flAjData" type="date" value="' + E(dia) + '" style="' + ESTI + '">'
      + '<label style="font-size:12px;display:block;margin-top:8px">Tipo</label><select id="flAjTipo" style="' + ESTI + '"><option value="saida"' + (tipo0 === 'saida' ? ' selected' : '') + '>Saída (pagamento)</option><option value="entrada"' + (tipo0 === 'entrada' ? ' selected' : '') + '>Entrada (recebimento)</option></select>'
      + '<label style="font-size:12px;display:block;margin-top:8px">Valor (R$)</label><input id="flAjValor" value="' + E(val0) + '" placeholder="0,00" style="' + ESTI + '">'
      + '<label style="font-size:12px;display:block;margin-top:8px">Histórico bancário</label><textarea id="flAjHist" rows="2" style="' + ESTI + '">' + HIST_AJUSTE + '</textarea>',
      async el => {
        const d = el.querySelector('#flAjData').value, t = el.querySelector('#flAjTipo').value, v = num(el.querySelector('#flAjValor').value), h = el.querySelector('#flAjHist').value.trim() || HIST_AJUSTE;
        if (!d) { toast('Escolha a data.', 'err'); return false; }
        if (!(v > 0)) { toast('Informe o valor.', 'err'); return false; }
        const r = await _supaClient.from('lancamentos_extrato').insert({ empresa_eid: EID(), conta_bancaria_id: Number(conta), data_pagamento: d, valor_saida: t === 'saida' ? v : 0, valor_entrada: t === 'entrada' ? v : 0, historico_bancario: h, origem_importacao: 'manual', hash_dedup: 'flm' + Date.now() + Math.random().toString(36).slice(2, 7), fonte: 'ajuste_manual', status_conciliacao: 'pendente' });
        if (r.error) { toast('Erro ao incluir o ajuste: ' + r.error.message, 'err'); return false; }
        toast('Ajuste incluído ✓', 'ok'); renderLancctbRegistroContabil();
      });
  };
  root._flEditarLinha = async function (id) {
    const { data: x } = await _supaClient.from('lancamentos_extrato').select('id,conta_bancaria_id,data_pagamento,valor_entrada,valor_saida,historico_bancario,fonte,status_conciliacao').eq('id', id).maybeSingle(); if (!x) return;
    if (x.status_conciliacao === 'conciliado' || x.status_conciliacao === 'parcial') { toast('Esta linha já está classificada. Desclassifique antes de editar.', 'err'); return; }
    const aj = x.fonte === 'ajuste_manual', ent = Number(x.valor_entrada) > 0;
    dialogoForm('✏️ Editar linha' + (aj ? ' (ajuste manual)' : ''),
      '<label style="font-size:12px">Data</label><input id="flEdData" type="date" value="' + E(x.data_pagamento) + '" style="' + ESTI + '">'
      + (aj ? '<label style="font-size:12px;display:block;margin-top:8px">Tipo</label><select id="flEdTipo" style="' + ESTI + '"><option value="saida"' + (!ent ? ' selected' : '') + '>Saída</option><option value="entrada"' + (ent ? ' selected' : '') + '>Entrada</option></select><label style="font-size:12px;display:block;margin-top:8px">Valor (R$)</label><input id="flEdValor" value="' + fmt(ent ? x.valor_entrada : x.valor_saida) + '" style="' + ESTI + '"><label style="font-size:12px;display:block;margin-top:8px">Histórico bancário</label><textarea id="flEdHist" rows="2" style="' + ESTI + '">' + E(x.historico_bancario || '') + '</textarea>' : '<div style="font-size:12px;color:var(--slate);margin-top:8px">' + E(String(x.historico_bancario || '').slice(0, 160)) + '</div>'),
      async el => {
        const d = el.querySelector('#flEdData').value; if (!d) { toast('Escolha a data.', 'err'); return false; }
        const up = { data_pagamento: d };
        if (aj) { const t = el.querySelector('#flEdTipo').value, v = num(el.querySelector('#flEdValor').value); if (!(v > 0)) { toast('Informe o valor.', 'err'); return false; } up.valor_saida = t === 'saida' ? v : 0; up.valor_entrada = t === 'entrada' ? v : 0; up.historico_bancario = el.querySelector('#flEdHist').value.trim() || HIST_AJUSTE; }
        const r = await _supaClient.from('lancamentos_extrato').update(up).eq('id', id); if (r.error) { toast('Erro ao salvar: ' + r.error.message, 'err'); return false; }
        if (up.data_pagamento !== x.data_pagamento) gravarLogData([entLog(x, up.data_pagamento, 'edição da linha (✏️)')]);
        toast('Linha atualizada ✓', 'ok'); renderLancctbRegistroContabil();
      });
  };
  root._flEditarValor = async function (id) {
    const { data: x } = await _supaClient.from('lancamentos_extrato').select('id,conta_bancaria_id,data_pagamento,valor_entrada,valor_saida,historico_bancario,fonte,status_conciliacao').eq('id', id).maybeSingle(); if (!x) return;
    if (x.status_conciliacao === 'conciliado' || x.status_conciliacao === 'parcial') { toast('Esta linha já está classificada. Desclassifique antes de editar o valor.', 'err'); return; }
    const ent = Number(x.valor_entrada) > 0, atual = ent ? Number(x.valor_entrada) : Number(x.valor_saida);
    dialogoForm('✏️ Corrigir valor (linha do Fluxo)',
      '<div style="font-size:12px;color:var(--slate);margin-bottom:8px">' + E(String(x.historico_bancario || '').slice(0, 160)) + '<br>Dia ' + brData(x.data_pagamento) + ' · valor no Fluxo: <b>R$ ' + fmt(atual) + '</b><br>A correção fica registrada (valor original guardado) <br><b>Salvar e aprender</b>: o sistema lembra deste pagador. <b>Salvar sem aprender</b>: correção pontual, nada é guardado na memória.</div>'
      + '<label style="font-size:12px">Valor correto (R$)</label><input id="flEdVal" value="' + fmt(atual) + '" style="' + ESTI + '">',
      async (el, aprender) => {
        const v = num(el.querySelector('#flEdVal').value); if (!(v > 0)) { toast('Informe o valor.', 'err'); return false; }
        if (Math.round(v * 100) === Math.round(atual * 100)) return;
        const r = await _supaClient.from('lancamentos_extrato').update(ent ? { valor_entrada: v } : { valor_saida: v }).eq('id', id).in('status_conciliacao', ['pendente']);
        if (r.error) { toast('Erro ao salvar: ' + r.error.message, 'err'); return false; }
        gravarLogValor([{ id, em: new Date().toISOString(), por: quemFez(), dia: x.data_pagamento, nome: String(x.historico_bancario || '').split(' | ')[0].slice(0, 60), de: atual, para: v, via: aprender ? 'edição manual (✏️ do valor)' : 'edição manual (✏️ do valor) — pontual, sem aprender' }]);
        try { const m = S.g('fl_tol_pagadores_' + EID()) || {}, k = String(x.historico_bancario || '').split(' | ')[0].toUpperCase().replace(/[0-9]+/g, '').replace(/[^A-Z ]/g, ' ').replace(/\s+/g, ' ').trim(); if (aprender && k && Math.abs(v - atual) <= 1) { m[k] = (m[k] || 0) + 1; S.s('fl_tol_pagadores_' + EID(), m); } } catch (e) {}
        toast('Valor corrigido ✓ (original R$ ' + fmt(atual) + ' guardado no registro)', 'ok'); renderLancctbRegistroContabil();
      }, true);
  };
  root._flExcluirAjuste = async function (id) {
    if (!confirm('Excluir este ajuste manual?')) return;
    await snapshotExcluidos([id], 'ajuste');
    for (const t of ['comprovantes_bancarios', 'comprovantes_recebimento', 'comprovantes_salarios', 'notas_fiscais_parcelas']) await _supaClient.from(t).update({ lancamento_extrato_id: null, status_conciliacao: 'pendente' }).eq('lancamento_extrato_id', id);
    await _supaClient.from('lancamentos_contabeis').delete().eq('lancamento_extrato_id', id);
    const r = await _supaClient.from('lancamentos_extrato').delete().eq('id', id).eq('fonte', 'ajuste_manual');
    if (r.error) { toast('Erro ao excluir: ' + r.error.message, 'err'); return; }
    toast('Ajuste excluído.', 'ok'); renderLancctbRegistroContabil();
  };
  root._flAlterarDataFiltradas = function () {
    const ids = (root.__regIdsFiltrados || []).slice(); if (!ids.length) { toast('Nenhuma linha filtrada.', 'err'); return; }
    dialogoForm('📅 Alterar data das filtradas (' + ids.length + ')', '<div style="font-size:12px;color:var(--slate);margin-bottom:8px">A nova data vale para as ' + ids.length + ' linha(s) filtradas (todas as páginas). Vale também para as já classificadas (a data do lançamento contábil muda junto; a classificação é mantida).</div><label style="font-size:12px">Nova data</label><input id="flBulkData" type="date" style="' + ESTI + '">',
      async el => {
        const d = el.querySelector('#flBulkData').value; if (!d) { toast('Escolha a nova data.', 'err'); return false; }
        let feitas = 0; const logs = [];
        for (let i = 0; i < ids.length; i += 200) { const antes = new Map(((await _supaClient.from('lancamentos_extrato').select('id,conta_bancaria_id,data_pagamento,valor_entrada,valor_saida,historico_bancario,fonte').in('id', ids.slice(i, i + 200)).in('status_conciliacao', ['pendente', 'ignorado', 'conciliado'])).data || []).map(x => [x.id, x])); const r = await _supaClient.from('lancamentos_extrato').update({ data_pagamento: d }).in('id', ids.slice(i, i + 200)).in('status_conciliacao', ['pendente', 'ignorado', 'conciliado']).select('id'); (r.data || []).forEach(row => { const a = antes.get(row.id); if (a && a.data_pagamento !== d) logs.push(entLog(a, d, 'alteração em lote (📅)')); }); if (r.error) { toast('Erro: ' + r.error.message, 'err'); return false; } const ok = (r.data || []).map(x => x.id); if (ok.length) await _supaClient.from('lancamentos_contabeis').update({ data: d }).in('lancamento_extrato_id', ok); feitas += ok.length; }
        gravarLogData(logs);
        toast(feitas + ' linha(s) com a data alterada para ' + brData(d) + (feitas < ids.length ? ' · ' + (ids.length - feitas) + ' não puderam ser alteradas' : ''), 'ok'); renderLancctbRegistroContabil();
      });
  };

  // ── 3) conciliar saldo dia a dia ──
  root._flConciliarSaldo = async function () {
    if (!ativo()) return;
    const conta = contaAtual();
    const { data: ag } = await agSaldo(conta, 'saldo_inicial,banco_nome');
    const ini = Number((ag && ag.saldo_inicial) || 0), p = periodo();
    const ref = await carregarRef(conta, { de: '', ate: p.ate });
    const reg = await carregarRegistro(conta, '', p.ate);
    if (!ref.length) { toast('Sem extrato bancário (referência) nesta conta para comparar.', 'err'); return; }
    const dias = new Map(); // dia -> {ref, reg}
    const soma = (lista, chave) => { let s = ini; const mov = {}; lista.forEach(l => { mov[l.data_pagamento] = (mov[l.data_pagamento] || 0) + cents(l.valor_entrada) - cents(l.valor_saida); }); Object.keys(mov).sort().forEach(d => { s += mov[d]; (dias.get(d) || dias.set(d, {}).get(d))[chave + 'Mov'] = mov[d]; }); };
    const ordem = new Set([...ref.map(l => l.data_pagamento), ...reg.map(l => l.data_pagamento)]); const lista = [...ordem].sort();
    const movRef = {}, movReg = {};
    ref.forEach(l => { movRef[l.data_pagamento] = (movRef[l.data_pagamento] || 0) + cents(l.valor_entrada) - cents(l.valor_saida); });
    reg.forEach(l => { movReg[l.data_pagamento] = (movReg[l.data_pagamento] || 0) + cents(l.valor_entrada) - cents(l.valor_saida); });
    let sR = cents(ini), sG = cents(ini); const linhas = []; let difs = 0;
    lista.forEach(d => { sR += movRef[d] || 0; sG += movReg[d] || 0; const dif = sG - sR; if (dif !== 0) difs++; if ((p.de ? d >= p.de : true)) linhas.push({ d, sR, sG, dif, mr: movRef[d] || 0, mg: movReg[d] || 0 }); });
    const fin = lista.length ? { sR, sG, dif: sG - sR } : { sR: cents(ini), sG: cents(ini), dif: 0 };
    const cor = v => v === 0 ? 'var(--teal)' : '#dc2626';
    let h = '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:10px;font-size:13px"><span>Saldo inicial: <b>R$ ' + fmt(ini) + '</b></span><span>Saldo final do EXTRATO: <b>R$ ' + fmt(fin.sR / 100) + '</b></span><span>Saldo final do REGISTRO: <b>R$ ' + fmt(fin.sG / 100) + '</b></span><span style="color:' + cor(fin.dif) + ';font-weight:700">Diferença: R$ ' + fmt(fin.dif / 100) + (fin.dif === 0 ? ' ✔ bateu' : '') + '</span></div>';
    const so = linhas.filter(x => x.dif !== 0);
    h += '<div style="font-size:12px;color:var(--slate);margin-bottom:6px">' + (so.length ? so.length + ' dia(s) com diferença (mostrando só esses). Positivo = Registro tem a MAIS que o extrato.' : 'Todos os dias do período batem.') + '</div>';
    if (so.length) h += '<table style="width:100%;border-collapse:collapse;font-size:12.5px"><thead><tr style="background:var(--ink2);color:#fff"><th style="padding:6px 8px;text-align:left">Dia</th><th style="padding:6px 8px;text-align:right">Mov. extrato</th><th style="padding:6px 8px;text-align:right">Mov. registro</th><th style="padding:6px 8px;text-align:right">Saldo extrato</th><th style="padding:6px 8px;text-align:right">Saldo registro</th><th style="padding:6px 8px;text-align:right">Diferença</th></tr></thead><tbody>'
      + so.slice(0, 400).map(x => '<tr style="border-bottom:1px solid var(--border)"><td style="padding:5px 8px">' + brData(x.d) + '</td><td style="padding:5px 8px;text-align:right">' + fmt(x.mr / 100) + '</td><td style="padding:5px 8px;text-align:right">' + fmt(x.mg / 100) + '</td><td style="padding:5px 8px;text-align:right">' + fmt(x.sR / 100) + '</td><td style="padding:5px 8px;text-align:right">' + fmt(x.sG / 100) + '</td><td style="padding:5px 8px;text-align:right;color:' + cor(x.dif) + ';font-weight:600">' + fmt(x.dif / 100) + '</td></tr>').join('') + '</tbody></table>';
    janela('⚖ Conciliação de saldo — ' + E((ag && ag.banco_nome) || ''), h, 980);
  };

  // ── 4) coluna Saldo (corrente) ──
  async function injetarSaldo() {
    if (!ativo()) return;
    const tbl = document.querySelector('#lancctbRegistroScrollWrap table'); if (!tbl || tbl.dataset.flSaldo === '1') return;
    tbl.dataset.flSaldo = '1';
    const conta = contaAtual();
    const { data: ag } = await agSaldo(conta, 'saldo_inicial');
    const ROT = { fluxo: 'Fluxo de Caixa', extrato_receb: 'Extrato · recebimento', extrato_compl: 'Extrato · pagamento', conciliacao: 'Conciliação', ajuste_manual: 'Ajuste manual' };
    // Só as ~50 linhas da página precisam de saldo/origem: o saldo corrido é somado no servidor (saldo_linhas_registro) — antes baixava o mês inteiro (até ~30 mil linhas) a cada abertura
    const rids = [...tbl.querySelectorAll('tbody tr')].map(tr => tr.dataset.rid).filter(Boolean).map(Number);
    let ign = new Set(), fontePorId = new Map(), mapa = new Map(), rapido = false;
    try {
      if (rids.length) {
        const [rp, info] = await Promise.all([
          _supaClient.rpc('saldo_linhas_registro', { p_eid: String(EID()), p_conta: Number(conta), p_desde: desde() || null, p_ids: rids }),
          _supaClient.from('lancamentos_extrato').select('id,fonte,status_conciliacao').in('id', rids)]);
        if (!rp.error && !info.error) {
          const base = cents((ag && ag.saldo_inicial) || 0);
          (rp.data || []).forEach(x => mapa.set(String(x.id), (base + Math.round(Number(x.saldo) * 100)) / 100));
          (info.data || []).forEach(x => { fontePorId.set(String(x.id), x.fonte); if (x.status_conciliacao === 'ignorado') ign.add(String(x.id)); });
          rapido = true;
        }
      } else rapido = true;
    } catch (e) { console.warn('Saldo rápido indisponível, usando o jeito completo:', e); }
    if (!rapido) {
      const reg = await carregarRegistro(conta, '', '');
      const igR = await todosPorId(() => _supaClient.from('lancamentos_extrato').select('id,fonte').eq('empresa_eid', EID()).eq('conta_bancaria_id', conta).eq('status_conciliacao', 'ignorado'));
      ign = new Set((igR.data || []).map(x => String(x.id)));
      reg.forEach(l => fontePorId.set(String(l.id), l.fonte)); (igR.data || []).forEach(l => fontePorId.set(String(l.id), l.fonte));
      let sc = cents((ag && ag.saldo_inicial) || 0);
      reg.forEach(l => { sc += cents(l.valor_entrada) - cents(l.valor_saida); mapa.set(String(l.id), sc / 100); });
    }
    if (!document.body.contains(tbl)) return;
    // Fast Lube não tem mais Fluxo de Caixa como item: tira a coluna "Fluxo de Caixa" do Registro
    { const h0 = tbl.querySelector('thead tr'), h1 = tbl.querySelector('thead tr:nth-child(2)'), cg0 = tbl.querySelector('colgroup');
      if (h0) { const idx = [...h0.children].findIndex(t => /^fluxo de caixa/i.test((t.textContent || '').trim()));
        if (idx >= 0) { const n = h0.children.length; h0.children[idx].remove(); if (h1 && h1.children.length === n) h1.children[idx].remove(); if (cg0 && cg0.children.length === n) cg0.children[idx].remove();
          tbl.querySelectorAll('tbody tr').forEach(tr => { if (tr.children.length === n) tr.children[idx].remove(); }); } } }
    { const cgD = tbl.querySelector('colgroup'); if (cgD && cgD.children[1]) cgD.children[1].style.width = '15ch'; const fd = tbl.querySelector('input[data-filtro="registro-data"]'); if (fd) { fd.style.minWidth = '118px'; fd.style.padding = '2px 3px'; } } // filtro de Data: abre mais (mostra a data inteira)
    const cg = tbl.querySelector('colgroup'); if (cg && cg.children[7]) { const c = document.createElement('col'); c.style.width = '19ch'; cg.insertBefore(c, cg.children[8]); }
    const heads = tbl.querySelectorAll('thead tr');
    if (heads[0] && heads[0].children[7]) { const th = document.createElement('th'); th.style.cssText = 'padding:8px 10px;min-width:150px;text-align:right;white-space:nowrap'; th.textContent = 'Saldo'; th.title = 'Saldo da conta após este lançamento (saldo inicial da conta + movimentos em ordem de data)'; heads[0].insertBefore(th, heads[0].children[8]); }
    if (heads[1] && heads[1].children[7]) { const th = document.createElement('th'); th.style.cssText = 'padding:4px 6px'; heads[1].insertBefore(th, heads[1].children[8]); }
    tbl.querySelectorAll('tbody tr').forEach(tr => {
      const cel = tr.children[7]; if (!cel) return;
      const td = document.createElement('td'); const rid = tr.dataset.rid;
      const v = rid ? mapa.get(String(rid)) : undefined;
      td.style.cssText = 'padding:7px 10px;text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap;color:' + (v != null && v < 0 ? '#dc2626' : 'var(--slate)');
      const eIgn = rid && ign.has(String(rid));
      const bt = 'padding:1px 7px;font-size:10.5px;line-height:1.5;border:1px solid var(--border);border-radius:4px;background:transparent;cursor:pointer;white-space:nowrap';
      const ehAj = rid && fontePorId.get(String(rid)) === 'ajuste_manual';
      td.innerHTML = '<div>' + (v != null ? 'R$ ' + fmt(v) : (eIgn ? '<i style="font-size:11px">ignorada</i>' : '')) + '</div>'
        + (rid ? '<div style="display:flex;gap:4px;justify-content:flex-end;flex-wrap:wrap;margin-top:3px">'
          + '<button style="' + bt + ';color:var(--slate)" title="' + (eIgn ? 'Voltar a considerar esta linha (volta como pendente)' : 'Ignorar esta linha: fica apagada, fora do saldo e do TXT') + '" onclick="event.stopPropagation();_flIgnorarLinha(' + rid + ',' + (eIgn ? 'false' : 'true') + ')">' + (eIgn ? 'Voltar' : 'Ignorar') + '</button>'
          + (fontePorId.get(String(rid)) === 'fluxo' ? '<button style="' + bt + ';padding:1px 5px;color:var(--ink);border-color:#eab308;background:rgba(250,204,21,.30);font-weight:600" title="Impedir para sempre: escolha uma parte do histórico; toda linha do Fluxo com esse texto fica ignorada (riscada, fora do saldo e do TXT) até você clicar em Permitir na lista ⛔ Impedidos" onclick="event.stopPropagation();_flImpedirLinha(' + rid + ')">Impedir</button>' : '')
          + (fontePorId.get(String(rid)) === 'fluxo' ? '<button style="' + bt + ';color:#1d4ed8;border-color:#1d4ed8" title="Alterar banco: manda esta linha do Fluxo para o outro banco da empresa (se o extrato do outro banco é que mostra o pagamento). Fica registrado em 🏦 Bancos alterados" onclick="event.stopPropagation();_flAlterarBanco(' + rid + ')">Banco</button>' : '')
          + '<button style="' + bt + ';color:#dc2626;border-color:#dc2626" title="' + (ehAj ? 'Excluir este ajuste' : 'Excluir esta linha do Registro (pede confirmação)') + '" onclick="event.stopPropagation();' + (ehAj ? '_flExcluirAjuste(' : '_flExcluirLinha(') + rid + ')">Excluir</button></div>' : '');
      { const dc = tr.children[1]; if (rid && dc && !dc.querySelector('.fl-ed')) dc.insertAdjacentHTML('beforeend', ' <button class="icon-btn fl-ed" style="padding:0 3px;float:right" title="Editar a data desta linha' + (fontePorId.get(String(rid)) === 'ajuste_manual' ? ' (e valor/histórico do ajuste)' : '') + '" onclick="event.stopPropagation();_flEditarLinha(' + rid + ')">✏️</button>'); } // lápis ao lado da data
      if (rid && fontePorId.get(String(rid)) === 'ajuste_manual') { tr.style.setProperty('background', 'rgba(250,204,21,.30)', 'important'); [...tr.children].forEach(c => { c.style.background = 'transparent'; }); tr.title = 'Ajuste manual (incluído para acerto do saldo diário)'; }
      if (eIgn) { tr.style.opacity = '.42'; tr.style.textDecoration = 'line-through'; tr.title = 'Linha ignorada: fora do saldo e do TXT'; }
      tr.insertBefore(td, tr.children[8]);
    });
    // coluna ORIGEM (logo depois do PF/PJ, antes do Valor): de onde veio a linha
    const cg2 = tbl.querySelector('colgroup'); if (cg2 && cg2.children[6]) { const c = document.createElement('col'); c.style.width = '17ch'; cg2.insertBefore(c, cg2.children[7]); }
    if (heads[0] && heads[0].children[6]) { const th = document.createElement('th'); th.style.cssText = 'padding:8px 8px;text-align:left;white-space:nowrap'; th.textContent = 'Origem'; th.title = 'De onde veio esta linha: Fluxo de Caixa, ou extrato bancário (recebimento / pagamento trazido pelos botões)'; heads[0].insertBefore(th, heads[0].children[7]); }
    if (heads[1] && heads[1].children[6]) { const th = document.createElement('th'); th.style.cssText = 'padding:4px 6px';
      const op = [['', 'Todas'], ['fluxo', 'Fluxo de Caixa'], ['extrato_receb', 'Extrato · recebimento'], ['extrato_compl', 'Extrato · pagamento'], ['conciliacao', 'Conciliação'], ['ajuste_manual', 'Ajuste manual']];
      th.innerHTML = '<select class="si" data-filtro="registro-origem" style="width:100%;font-size:11px" onchange="__flFiltroOrigem=this.value;_lancctbRegistroPagina=0;renderLancctbRegistroContabil()">' + op.map(o => '<option value="' + o[0] + '"' + (root.__flFiltroOrigem === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select>';
      heads[1].insertBefore(th, heads[1].children[7]); }
    tbl.querySelectorAll('tbody tr').forEach(tr => {
      const cel = tr.children[6]; if (!cel) return;
      const td = document.createElement('td'); const rid = tr.dataset.rid, f = rid ? fontePorId.get(String(rid)) : null;
      td.style.cssText = 'padding:7px 8px;font-size:11.5px;white-space:nowrap;color:' + (f === 'fluxo' ? 'var(--teal)' : 'var(--slate)');
      td.textContent = f ? (ROT[f] || f) : '';
      tr.insertBefore(td, tr.children[7]);
      const cv = tr.children[8]; // lapisinho minúsculo ao lado do VALOR, só nas linhas que vieram do Fluxo
      if (rid && f === 'fluxo' && cv && !cv.querySelector('.fl-edv')) cv.insertAdjacentHTML('beforeend', ' <span class="fl-edv" style="cursor:pointer;font-size:9px;opacity:.65;margin-left:2px" title="Corrigir o valor desta linha do Fluxo (ex.: centavos de imposto)" onclick="event.stopPropagation();_flEditarValor(' + rid + ')">✏️</span>');
    });
    // coluna DIF. (logo depois da Origem): marca as linhas que são/trazem uma diferença — Conciliação, Ajuste manual, Valor corrigido — e dá para filtrar
    { const cg3 = tbl.querySelector('colgroup'); if (cg3 && cg3.children[7]) { const c = document.createElement('col'); c.style.width = '11ch'; cg3.insertBefore(c, cg3.children[8]); }
      if (heads[0] && heads[0].children[7]) { const th = document.createElement('th'); th.style.cssText = 'padding:8px 8px;text-align:left;white-space:nowrap'; th.textContent = 'DIF.'; th.title = 'Diferença: Conciliação do dia, Ajuste manual ou Valor corrigido (Fluxo ≠ extrato)'; heads[0].insertBefore(th, heads[0].children[8]); }
      if (heads[1] && heads[1].children[7]) { const th = document.createElement('th'); th.style.cssText = 'padding:4px 6px';
        const op = [['', 'Todas'], ['dif', 'Com diferença'], ['conc', 'Conciliação'], ['ajuste', 'Ajuste manual'], ['valor', 'Valor corrigido']];
        th.innerHTML = '<select class="si" data-filtro="registro-dif" style="width:100%;font-size:11px" onchange="__flFiltroDif=this.value;_lancctbRegistroPagina=0;renderLancctbRegistroContabil()">' + op.map(o => '<option value="' + o[0] + '"' + (root.__flFiltroDif === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select>';
        heads[1].insertBefore(th, heads[1].children[8]); }
      const marcasDif = S.g('fl_dif_marcas_' + EID()) || {};
      const vAlt = new Map(); (S.g('fl_valores_alterados_' + EID()) || []).forEach(x => { if (x.id && !vAlt.has(String(x.id))) vAlt.set(String(x.id), x.para - x.de); });
      tbl.querySelectorAll('tbody tr').forEach(tr => {
        if (!tr.children[7]) return; const rid = tr.dataset.rid, f = rid ? fontePorId.get(String(rid)) : null, va = rid ? vAlt.get(String(rid)) : undefined;
        const td = document.createElement('td'); td.style.cssText = 'padding:7px 8px;font-size:11.5px;white-space:nowrap;font-weight:600';
        if (f === 'conciliacao') { td.textContent = '⚖ Conciliação'; td.style.color = '#d97706'; }
        else if (f === 'ajuste_manual') { td.textContent = '✎ Ajuste'; td.style.color = '#ca8a04'; }
        else if (rid && marcasDif[String(rid)]) { td.textContent = '⚖ na conciliação'; td.style.color = '#d97706'; td.title = 'Linha do Fluxo sem pagamento igual no extrato deste dia: entrou na explicação da Conciliação'; }
        else if (va !== undefined) { td.innerHTML = '💲 ' + (va > 0 ? '+' : '') + fmt(va) + '<div style="font-size:9px;font-weight:400;opacity:.8;line-height:1">Ajustado</div>'; td.style.color = '#0ea5e9'; td.title = 'Valor corrigido: diferença em relação ao valor original do Fluxo'; }
        tr.insertBefore(td, tr.children[8]);
      }); }
    const w = parseInt(tbl.style.minWidth) || 0; if (w) tbl.style.minWidth = (w + 140 + 150 + 110 + 40) + 'px';
  }
  // ── saldo do DIA filtrado: Registro × extrato (banco) e a diferença, logo abaixo da barra de saldo ──
  let diaBusy = false, diaCache = { k: '', ts: 0, h: '' };
  async function injetarSaldoDia() {
    const slot = document.getElementById('lancctbSaldoRegSlot'); if (!slot) return;
    const dia = _lancctbRegistroDataExataAte || _lancctbRegistroDataExata || ((_lancctbRegistroDataDe && _lancctbRegistroDataDe === _lancctbRegistroDataAte) ? _lancctbRegistroDataDe : ''); // intervalo: saldo no fim do último dia
    let box = document.getElementById('flSaldoDia');
    if (!dia) { if (box) box.remove(); return; }
    const conta = contaAtual(), k = conta + '|' + dia;
    if (diaBusy) return;
    if (!(diaCache.k === k && Date.now() - diaCache.ts < 6000)) {
      diaBusy = true;
      try {
        const { data: ag } = await agSaldo(conta, 'saldo_inicial');
        const ref = await carregarRef(conta, { de: '', ate: dia }), reg = await carregarRegistro(conta, '', dia);
        const liq = l => l.reduce((a, x) => a + cents(x.valor_entrada) - cents(x.valor_saida), 0), ini = cents((ag && ag.saldo_inicial) || 0);
        const sR = ini + liq(ref), sG = ini + liq(reg), dif = sG - sR, cor = dif === 0 ? 'var(--teal)' : '#dc2626';
        const chip = (t, v, c) => '<span style="display:inline-block;margin-right:14px"><span style="font-size:11px;color:var(--slate)">' + t + '</span> <b style="color:' + (c || 'var(--ink)') + '">' + v + '</b></span>';
        diaCache = { k, ts: Date.now(), h: '<span style="font-size:12px;font-weight:700;margin-right:14px">📅 Saldo no fim de ' + brData(dia) + '</span>' + chip('Registro contábil', 'R$ ' + fmt(sG / 100)) + chip('Banco (extrato)', 'R$ ' + fmt(sR / 100)) + chip('Diferença', (dif === 0 ? 'bate ✓' : 'R$ ' + fmt(dif / 100) + (dif > 0 ? ' (Registro a MAIS)' : ' (Registro a MENOS)')), cor) };
      } finally { diaBusy = false; }
    }
    if (!box) { box = document.createElement('div'); box.id = 'flSaldoDia'; box.style.cssText = 'margin:6px 0;padding:6px 10px;border:1px solid var(--border);border-radius:8px;display:flex;flex-wrap:wrap;align-items:center;gap:2px'; slot.insertAdjacentElement('afterend', box); }
    if (box.innerHTML !== diaCache.h) box.innerHTML = diaCache.h;
  }
  // ── "Diferença" logo depois do Saldo final (pedido 09/12/2026): saldo final do Registro − saldo final do extrato no fim do mês, em caixinha amarela ──
  let difBusy = false, difCache = { k: '', ts: 0, h: '' };
  async function injetarDifFinal() {
    const slot = document.getElementById('lancctbSaldoRegSlot'); if (!slot || difBusy) return;
    const mes = (typeof _lancctbRegistroMes !== 'undefined' ? _lancctbRegistroMes : ''); const alvoDiv = slot.firstElementChild;
    if (!alvoDiv || !/^\d{4}-\d{2}$/.test(mes || '')) return;
    const conta = contaAtual(), ate = mes + '-' + String(new Date(+mes.slice(0, 4), +mes.slice(5), 0).getDate()).padStart(2, '0'), k = conta + '|' + ate;
    if (!(difCache.k === k && Date.now() - difCache.ts < 6000)) {
      difBusy = true;
      try {
        const { data: ag } = await agSaldo(conta, 'saldo_inicial');
        const ref = await carregarRef(conta, { de: '', ate }), reg = await carregarRegistro(conta, '', ate);
        const liq = l => l.reduce((a, x) => a + cents(x.valor_entrada) - cents(x.valor_saida), 0), ini = cents((ag && ag.saldo_inicial) || 0);
        const dif = (ini + liq(reg)) - (ini + liq(ref));
        difCache = { k, ts: Date.now(), h: '<span style="color:var(--slate)">Diferença (Registro − extrato):</span><span style="padding:5px 10px;border-radius:6px;background:#fde047;color:#422006;border:1px solid #eab308;font-weight:700;font-variant-numeric:tabular-nums" title="Saldo final do Registro Contábil (Fluxo + extrato) menos o saldo final do extrato bancário no fim do mês. Zero = bateu.">R$ ' + fmt(dif / 100) + '</span>' };
      } finally { difBusy = false; }
    }
    let el = document.getElementById('flDifFinal');
    if (!el || !alvoDiv.contains(el)) { if (el) el.remove(); el = document.createElement('span'); el.id = 'flDifFinal'; el.style.cssText = 'display:contents'; alvoDiv.appendChild(el); }
    if (el.innerHTML !== difCache.h) el.innerHTML = difCache.h;
  }
  let obs = null, tmr = null;
  (function () { const st = document.createElement('style'); st.textContent = 'body[data-fl="1"] #lancctbRegraBuscaFluxoWrap{display:none !important}'; document.head.appendChild(st); })();
  root._flPosRender = function () {
    const modeloAqui = eidAtual() === EID() && (EID() !== '156' || ativo()); // Peixoto: só no Itaú (Sicoob/Safra seguem pelo extrato, com a coluna Fluxo)
    try { document.body.dataset.fl = modeloAqui ? '1' : ''; } catch (e) {}
    try { if (modeloAqui) { const b = document.querySelector('.action-bar-sticky [data-etapa="fluxo"]'); if (b) b.style.display = 'none'; } } catch (e) {}
    if (!ativo()) { if (obs) obs.disconnect(); return; }
    const alvo = document.getElementById('lancctbConteudoAba'); if (!alvo) return;
    // a barra de saldo (saldo inicial / entradas / saídas / saldo final) às vezes era apagada por uma atualização da tela que chegava depois: se ficar vazia, preenche de novo
    const garantirBarraSaldo = () => { const slot = document.getElementById('lancctbSaldoRegSlot'); if (!slot || slot.innerHTML.trim() !== '') return; const agora = Date.now(); if (agora - (root.__flSaldoTs || 0) < 3000) return; root.__flSaldoTs = agora; _lancctbRegistroSaldoPreencher(0).catch(() => {}); };
    const rodar = () => { clearTimeout(tmr); tmr = setTimeout(() => { if (document.body.classList.contains('at-rodando')) return; /* 16/12/2026: com a Automação Total processando a empresa, a faixa de saldo não recalcula (lia o extrato e o registro inteiros no mesmo banco e fazia o motor estourar o tempo) */ injetarSaldo().catch(e => console.warn('Saldo (Fast Lube):', e)); injetarSaldoDia().catch(e => console.warn('Saldo do dia:', e)); injetarDifFinal().catch(e => console.warn('Diferença final:', e)); garantirBarraSaldo(); try { const bf = document.querySelector('.action-bar-sticky [data-etapa="fluxo"]'); if (bf) bf.style.display = 'none'; } catch (e) {} }, 250); };
    if (!obs) { obs = new MutationObserver(rodar); }
    obs.disconnect(); obs.observe(alvo, { childList: true, subtree: true });
    rodar();
  };

  // ── ignorar / voltar a considerar ──
  // registro de quem ignorou/resgatou o quê (auditoria: se uma linha voltar a ficar pendente, dá para saber quando e por quem)
  async function logIgnorados(ids, acao) {
    try {
      const rows = []; for (let i = 0; i < ids.length; i += 200) { const r = await _supaClient.from('lancamentos_extrato').select('id,conta_bancaria_id,data_pagamento,valor_entrada,valor_saida,historico_bancario').in('id', ids.slice(i, i + 200)); (r.data || []).forEach(x => rows.push(x)); }
      const em = new Date().toISOString(), por = quemFez();
      const novos = rows.map(x => ({ id: x.id, em, por, acao, conta: x.conta_bancaria_id, dia: x.data_pagamento, v: Number(x.valor_entrada) > 0 ? Number(x.valor_entrada) : -Number(x.valor_saida || 0), h: String(x.historico_bancario || '').slice(0, 90) }));
      S.s('fl_ignorados_log_' + EID(), novos.concat(S.g('fl_ignorados_log_' + EID()) || []).slice(0, 3000));
    } catch (e) {}
  }
  async function marcarIgnorado(ids, ignorar) {
    logIgnorados(ids, ignorar ? 'ignorou' : 'voltou a considerar');
    if (ignorar) {
      for (let i = 0; i < ids.length; i += 200) {
        const lote = ids.slice(i, i + 200);
        const { data: cls } = await _supaClient.from('lancamentos_extrato').select('id,valor_saida,status_conciliacao').in('id', lote).in('status_conciliacao', ['conciliado', 'parcial']);
        for (const x of (cls || [])) await _lancctbDesconciliarPorId(x.id, Number(x.valor_saida) > 0); // estorna a classificação (nunca apaga) e libera NF/comprovante
      }
    }
    for (let i = 0; i < ids.length; i += 200) {
      const lote = ids.slice(i, i + 200);
      const q = _supaClient.from('lancamentos_extrato').update({ status_conciliacao: ignorar ? 'ignorado' : 'pendente' }).in('id', lote);
      const r = await (ignorar ? q : q.eq('status_conciliacao', 'ignorado'));
      if (r.error) { toast('Erro: ' + r.error.message, 'err'); return false; }
    }
    return true;
  }
  root._flMarcarIgnorado = marcarIgnorado; // usado pela Automação Total (Ignorar Sempre)
  root._flIgnorarLinha = async function (id, ignorar) {
    if (!(await marcarIgnorado([id], ignorar))) return;
    toast(ignorar ? 'Linha ignorada: fora do saldo e do TXT. Rode "Trazer recebimentos e pagamentos do extrato" de novo se quiser que o extrato assuma o lugar dela.' : 'Linha voltou a ser considerada (pendente).', 'ok');
    renderLancctbRegistroContabil();
  };
  // ── "A base é sempre o Fluxo de Caixa; o extrato complementa" (pedido do dono 23/12/2026, Adelpe nov/2026) ──
  // Quando o extrato já estava no Registro e o Fluxo chegou depois, a mesma movimentação (mesmo dia, valor e sentido) ficou DUAS vezes: a linha do Fluxo e a "Extrato · pagamento/recebimento".
  // Regra do dono: "valor igual, você vai escolher o do extrato para não pegar o do fluxo? Não pode." — o Fluxo já traz o número da nota (amarra com mais exatidão). Fica a do FLUXO; a do extrato é
  // IGNORADA (se já estava classificada, a classificação é estornada e NF/comprovante liberados; nada é apagado e "↩ Desfazer ignorar" volta). Só mexe onde o Registro tem MAIS linhas do que o banco
  // no mesmo dia/valor/sentido (excesso sobre o extrato real): se o banco tem as duas, a do extrato é complemento de verdade e fica. simular=true só calcula (não grava).
  // Devolve { pares:[{f,e}], ignoradas, adiado }.  Na Automação, mais de 40 pares de uma vez NÃO são aplicados (aviso: revise antes), para nunca mexer em massa sem o dono ver.
  root._flFluxoPrevalece = async function (de, ate, simular, dias) {
    const vazio = { pares: [], ignoradas: 0, adiado: false };
    if (!ativo()) return vazio;
    const conta = contaAtual(), p = (de && ate) ? { de, ate } : periodo(); if (!conta || !p.de || !p.ate) return vazio;
    const ref = await carregarRef(conta, p);
    const chave = (d, ent, sai) => d + '|' + (Number(ent) > 0 && !(Number(sai) > 0) ? 'E' : 'S') + '|' + cents(Number(ent) > 0 ? ent : sai);
    const nRef = new Map(); ref.forEach(r => { const k = chave(r.data_pagamento, r.valor_entrada, r.valor_saida); nRef.set(k, (nRef.get(k) || 0) + 1); });
    const regQ = await todosPorId(() => _supaClient.from('lancamentos_extrato').select('id,data_pagamento,valor_entrada,valor_saida,fonte,status_conciliacao,observacao').eq('empresa_eid', EID()).eq('conta_bancaria_id', conta)
      .gte('data_pagamento', p.de).lte('data_pagamento', p.ate).not('status_conciliacao', 'in', '(ignorado,reabsorvido,referencia)'));
    if (regQ.error) falhouLeitura(regQ.error); // leitura incompleta nunca decide nada
    const reg = regQ.data || [];
    const grupos = new Map(); reg.forEach(x => { const k = chave(x.data_pagamento, x.valor_entrada, x.valor_saida); if (!grupos.has(k)) grupos.set(k, []); grupos.get(k).push(x); });
    const pares = [];
    grupos.forEach((ls, k) => {
      const F = ls.filter(x => x.fonte === 'fluxo'), E = ls.filter(x => x.fonte === 'extrato_receb' || x.fonte === 'extrato_compl');
      const excesso = ls.length - (nRef.get(k) || 0);
      if (!F.length || !E.length || excesso <= 0) return;
      if (dias && dias.size && !dias.has(ls[0].data_pagamento)) return;
      // ignora primeiro a do extrato ainda pendente (menos mexida) e só depois a já classificada
      const ordem = E.slice().sort((a, b) => (a.status_conciliacao === 'pendente' ? 0 : 1) - (b.status_conciliacao === 'pendente' ? 0 : 1) || a.id - b.id);
      ordem.slice(0, Math.min(excesso, E.length, F.length)).forEach((e, i) => pares.push({ f: F[i], e }));
    });
    if (simular || !pares.length) return { pares, ignoradas: 0, adiado: false };
    if (root.__flAuto && pares.length > 40) return { pares, ignoradas: 0, adiado: true };
    const ids = pares.map(x => x.e.id), lig = [];
    for (let i = 0; i < ids.length; i += 200) { const q = await _supaClient.from('fluxo_caixa_lancamentos').select('id,lancamento_extrato_id').in('lancamento_extrato_id', ids.slice(i, i + 200)); (q.data || []).forEach(x => lig.push(x)); }
    if (!(await marcarIgnorado(ids, true))) return { pares, ignoradas: 0, adiado: false };
    // o item do Fluxo que estava ligado à linha do extrato passa a ligar a linha do Fluxo (o "desclassificar" soltou o vínculo)
    for (const x of lig) { const par = pares.find(q => q.e.id === x.lancamento_extrato_id); if (par) { try { await _supaClient.from('fluxo_caixa_lancamentos').update({ lancamento_extrato_id: par.f.id, status_associado: 'associado', conta_bancaria_id: Number(conta) }).eq('id', x.id); } catch (e) { console.warn('religar item do Fluxo', e); } } }
    const hoje = new Date().toLocaleDateString('pt-BR');
    for (const par of pares) { try { await _supaClient.from('lancamentos_extrato').update({ observacao: ((par.e.observacao ? par.e.observacao + ' ' : '') + '[' + hoje + '] Ignorada: a base é o Fluxo de Caixa (linha #' + par.f.id + ', mesmo dia e valor). Nada foi apagado.').slice(0, 500) }).eq('id', par.e.id); } catch (e) {} }
    return { pares, ignoradas: ids.length, adiado: false };
  };
  // Pedido do usuário 18/11/2026: botão para ver SÓ as ignoradas (depois de Limpar filtros) e "Desfazer ignorar" das linhas marcadas (ao lado do Classificar/Desclassificar em lote).
  root._flBtnSoIgnoradas = () => (ativo() ? '<button class="btn bo" onclick="_flSoIgnoradas()" title="Mostra só as linhas ignoradas deste banco/mês (clique de novo para voltar a todas). Marque as que quiser e use ↩ Desfazer ignorar, ao lado do Classificar em lote.">' + (_lancctbRegistroStatus === 'ignorado' ? '👁 Mostrar todas' : '🚫 Só ignoradas') + '</button>' : '');
  root._flSoIgnoradas = function () { _lancctbRegistroStatus = _lancctbRegistroStatus === 'ignorado' ? '' : 'ignorado'; _lancctbRegistroPagina = 0; try { _lancctbRegistroSelecionados.clear(); } catch (e) {} renderLancctbRegistroContabil(); };
  root._flBtnDesfazerIgnorar = n => (ativo() ? '<button class="btn bo bsm" ' + (n ? '' : 'disabled') + ' onclick="_flDesfazerIgnorarSel()" title="Volta a considerar (pendente) as linhas IGNORADAS que estão marcadas. Dica: use 🚫 Só ignoradas, marque todas ou só algumas e clique aqui.">↩ Desfazer ignorar' + (n ? ' (' + n + ')' : '') + '</button>' : '');
  root._flDesfazerIgnorarSel = async function () {
    const marc = [..._lancctbRegistroSelecionados.keys()]; if (!marc.length) { toast('Marque as linhas ignoradas que quer desfazer.', 'err'); return; }
    let ign = [];
    for (let i = 0; i < marc.length; i += 200) { const r = await _supaClient.from('lancamentos_extrato').select('id,data_pagamento').in('id', marc.slice(i, i + 200)).eq('status_conciliacao', 'ignorado'); ign = ign.concat(r.data || []); }
    if (!ign.length) { toast('Nenhuma das linhas marcadas está ignorada.', 'err'); return; }
    const antigas = ign.filter(x => DESDE_ALT() && String(x.data_pagamento) < DESDE_ALT()), ok = ign.filter(x => !antigas.includes(x));
    if (!ok.length) { toast('As linhas marcadas são de meses anteriores a ' + brData(DESDE_ALT()) + ' (já fechados): o site não mexe nelas.', 'err'); return; }
    if (!confirm('Desfazer o ignorar de ' + ok.length + ' linha(s)? Elas voltam como pendentes e entram no saldo.' + (antigas.length ? '\n\n(' + antigas.length + ' de meses anteriores a ' + brData(DESDE_ALT()) + ' ficam como estão.)' : ''))) return;
    if (!(await marcarIgnorado(ok.map(x => x.id), false))) return;
    _lancctbRegistroSelecionados.clear();
    toast(ok.length + ' linha(s) voltaram a ser consideradas ✓', 'ok'); renderLancctbRegistroContabil();
  };
  root._flIgnorarFiltradas = async function () {
    const ids = (root.__regIdsFiltrados || []).slice(); if (!ids.length) { toast('Nenhuma linha filtrada.', 'err'); return; }
    if (!confirm('Ignorar as ' + ids.length + ' linha(s) filtradas? Elas ficam apagadas, fora do saldo e do TXT (dá para voltar uma a uma).')) return;
    if (!(await marcarIgnorado(ids, true))) return;
    toast(ids.length + ' linha(s) ignorada(s) ✓', 'ok'); renderLancctbRegistroContabil();
  };

  // ───────── IMPEDIR (pedido do usuário 13/11/2026) ─────────
  // Regra eterna "impedir": escolhe-se UMA OU MAIS PARTES do histórico de uma linha do Fluxo (ex.: fornecedor + conta "F17-DARFS SERV"). Toda linha do Fluxo que tenha TODAS as partes escolhidas no histórico — as de hoje e as das próximas
  // importações — fica IGNORADA para sempre: aparece no Registro riscada, fora do saldo e do TXT (é o mesmo "ignorado", só que automático). A lista fica em ⛔ Impedidos; lá o botão "Permitir" pergunta a partir de qual competência
  // a regra deixa de valer (as linhas dessa competência em diante voltam a pendente; as anteriores continuam ignoradas). Nada é apagado.
  const IMPK = () => 'fl_impedidos_' + EID();
  const partesDe = r => (Array.isArray(r && r.partes) && r.partes.length) ? r.partes : (r && r.texto ? [r.texto] : []);
  const rotuloRegra = r => partesDe(r).join('  +  ');
  const lerImp = () => { try { return S.g(IMPK()) || []; } catch (e) { return []; } };
  const gravarImp = l => { try { S.s(IMPK(), l); } catch (e) {} };
  const regraImpAtiva = (r, data) => !!(r && partesDe(r).length && (!r.inicio || String(data || '') >= r.inicio + '-01') && (!r.desde || String(data || '') < r.desde + '-01')); // NUNCA vale para meses anteriores ao início (pedido do usuário 13/11/2026: não mexer em lançamento do passado)
  const casaRegra = (r, histNorm) => partesDe(r).every(p => histNorm.indexOf(norm(p)) >= 0);
  root._flImpedidoPorRegra = (hist, data) => { if (!ativo()) return false; const h = norm(hist); return lerImp().some(r => regraImpAtiva(r, data) && casaRegra(r, h)); };
  const likeSeguro = t => String(t || '').replace(/[%_,()]/g, ' ').trim();
  async function idsDaRegra(partes, status, desdeData) {
    const ps = (Array.isArray(partes) ? partes : [partes]).filter(Boolean), maior = likeSeguro(ps.slice().sort((a, b) => b.length - a.length)[0]);
    if (maior.length < 3) return [];
    const r = await todosPorId(() => {
      let q = _supaClient.from('lancamentos_extrato').select('id,data_pagamento,historico_bancario').eq('empresa_eid', EID()).eq('fonte', 'fluxo').eq('status_conciliacao', status).ilike('historico_bancario', '%' + maior + '%');
      if (desdeData) q = q.gte('data_pagamento', desdeData);
      return q;
    });
    return (r.data || []).filter(x => { const h = norm(x.historico_bancario); return ps.every(p => h.indexOf(norm(p)) >= 0); });
  }
  const faixa = l => { const ds = l.map(x => x.data_pagamento).sort(); return ds.length ? brData(ds[0]) + (ds[ds.length - 1] !== ds[0] ? ' a ' + brData(ds[ds.length - 1]) : '') : ''; };
  root._flImpedirLinha = async function (id) {
    const { data: x } = await _supaClient.from('lancamentos_extrato').select('id,historico_bancario,fonte,data_pagamento').eq('id', id).maybeSingle();
    if (!x) { toast('Linha não encontrada — atualize a tela.', 'err'); return; }
    const mesLinha = String(x.data_pagamento || '').slice(0, 7);
    const segs = String(x.historico_bancario || '').split(' | ').map(s => s.trim()).filter(Boolean);
    const corpo = '<div style="font-size:12.5px;margin-bottom:8px">Marque <b>uma ou mais partes</b> do histórico (por exemplo, o fornecedor <b>e</b> a conta). A regra só vale para a linha do Fluxo que tiver <b>todas</b> as partes marcadas. Quem casar fica <b>ignorada para sempre</b>: aparece no Registro riscada, fora do saldo e do TXT, até você clicar em <b>Permitir</b> na lista ⛔ Impedidos.</div>'
      + segs.map((s, i) => '<label style="display:flex;gap:8px;align-items:flex-start;padding:5px 7px;border:1px solid var(--border);border-radius:6px;margin-bottom:4px;cursor:pointer"><input type="checkbox" class="flImpSeg" value="' + E(s) + '"> <span style="font-size:12.5px">' + E(s) + '</span></label>').join('')
      + '<div style="margin:8px 0 3px;font-size:12px;color:var(--slate)">Outro trecho (opcional — também entra como parte obrigatória):</div><input id="flImpTxt" style="' + ESTI + '" placeholder="digite se quiser acrescentar um trecho">'
      + '<div style="margin:10px 0 3px;font-size:12px"><b>Vale a partir da competência:</b> <input id="flImpMes" type="month" value="' + mesLinha + '" min="' + mesLinha + '" style="' + ESTI + ';max-width:170px;display:inline-block;width:auto"></div><div style="font-size:11.5px;color:var(--slate)">Meses anteriores a essa competência <b>nunca</b> são mexidos — só ela e as seguintes (e as próximas importações do Fluxo).</div>';
    const el = dialogoForm('⛔ Impedir — partes do histórico', corpo, async (box) => {
      const partes = [...box.querySelectorAll('.flImpSeg:checked')].map(c => c.value.trim()).filter(Boolean);
      const extra = (box.querySelector('#flImpTxt').value || '').trim(); if (extra) partes.push(extra);
      const inicio = (box.querySelector('#flImpMes').value || '').trim();
      if (!/^\d{4}-\d{2}$/.test(inicio) || inicio < mesLinha) { toast('Escolha a competência de início (não pode ser anterior ao mês desta linha: ' + mesLinha.slice(5, 7) + '/' + mesLinha.slice(0, 4) + ').', 'err'); return false; }
      if (!partes.length || partes.join('').length < 4) { toast('Marque ao menos uma parte (ou digite um trecho) com pelo menos 4 letras/números.', 'err'); return false; }
      const chave = ps => ps.map(norm).sort().join('\u0001');
      const alvo = await idsDaRegra(partes, 'pendente', inicio + '-01');
      const lista = lerImp(), antiga = lista.find(r => chave(partesDe(r)) === chave(partes));
      if (antiga && !antiga.desde) { toast('Essa combinação já está impedida' + (antiga.inicio ? ' desde ' + antiga.inicio.slice(5, 7) + '/' + antiga.inicio.slice(0, 4) : '') + ' (veja ⛔ Impedidos).', 'info'); return false; }
      if (!confirm('Impedir "' + partes.join('  +  ') + '"?\n\n' + alvo.length + ' linha(s) pendente(s) do Fluxo com ' + (partes.length > 1 ? 'TODAS essas partes' : 'esse texto') + (alvo.length ? ' (' + faixa(alvo) + ')' : '') + ' ficam ignoradas agora, e as próximas importações do Fluxo também. A regra vale a partir de ' + inicio.slice(5, 7) + '/' + inicio.slice(0, 4) + ' — meses anteriores NÃO são mexidos. Linhas já classificadas não são mexidas.\n\nDá para desfazer em ⛔ Impedidos > Permitir.')) return false;
      if (alvo.length && !(await marcarIgnorado(alvo.map(a => a.id), true))) return false;
      if (antiga) { antiga.desde = ''; antiga.inicio = inicio; antiga.reativada = new Date().toISOString(); } else lista.unshift({ id: Date.now(), partes, texto: partes.join(' + '), inicio, criada: new Date().toISOString(), por: quemFez(), desde: '' });
      gravarImp(lista);
      toast('Impedido: "' + partes.join(' + ') + '" — ' + alvo.length + ' linha(s) ignorada(s) agora; as próximas importações também.', 'ok'); renderLancctbRegistroContabil();
    });
    const ok = el.querySelector('#flFormOk'); if (ok) ok.textContent = '⛔ Impedir';
  };
  root._flAbrirImpedidos = async function () {
    const el = document.getElementById('lancctbConteudoAba'); if (!el) return;
    const lista = lerImp(), dt = d => { try { return new Date(d).toLocaleDateString('pt-BR'); } catch (e) { return ''; } };
    el.innerHTML = '<div style="padding:20px;color:var(--slate)">Carregando…</div>';
    const cont = {};
    for (const r of lista) { try { cont[r.id] = (await idsDaRegra(partesDe(r), 'ignorado', r.inicio ? r.inicio + '-01' : '')).length; } catch (e) { cont[r.id] = '?'; } }
    const est = 'padding:5px 8px;border-bottom:1px solid var(--border)';
    const chips = r => partesDe(r).map(p => '<span style="display:inline-block;margin:1px 3px 1px 0;padding:1px 7px;border-radius:10px;border:1px solid #eab308;background:rgba(250,204,21,.22)">' + E(p) + '</span>').join('<span style="color:var(--slate)"> + </span>');
    el.innerHTML = '<div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:10px"><button class="btn bo bsm" onclick="renderLancctbRegistroContabil()">← Voltar ao Registro Contábil</button><div style="font-size:1.15rem;font-weight:700">⛔ Impedidos — Fast Lube</div></div>'
      + '<div style="font-size:12px;color:var(--slate);margin-bottom:10px;max-width:1000px">Combinações de histórico que você mandou <b>nunca fazerem parte do saldo nem do TXT</b>. A linha do Fluxo que tiver <b>todas</b> as partes da regra entra sempre como ignorada (aparece riscada no Registro). Para voltar a considerar, clique em <b>Permitir</b>: o site pergunta a partir de qual competência.</div>'
      + '<div style="overflow:auto;border:1px solid var(--border);border-radius:6px"><table style="width:100%;border-collapse:collapse;font-size:12.5px"><thead style="background:var(--ink2);color:#fff"><tr><th style="padding:6px 8px;text-align:left">Partes do histórico impedidas</th><th style="padding:6px 8px;text-align:left">Criada</th><th style="padding:6px 8px;text-align:right">Linhas ignoradas por ela</th><th style="padding:6px 8px;text-align:left">Situação</th><th style="padding:6px 8px"></th></tr></thead><tbody>'
      + (lista.length ? lista.map(r => '<tr><td style="' + est + '">' + chips(r) + '</td><td style="' + est + ';white-space:nowrap">' + dt(r.criada) + (r.por ? ' · ' + E(r.por) : '') + '</td><td style="' + est + ';text-align:right">' + cont[r.id] + '</td><td style="' + est + '">' + (r.desde ? '<span style="color:var(--teal)">Liberada a partir de ' + r.desde.slice(5, 7) + '/' + r.desde.slice(0, 4) + '</span> <span style="color:var(--slate)">(impedida' + (r.inicio ? ' de ' + r.inicio.slice(5, 7) + '/' + r.inicio.slice(0, 4) : '') + ' até o mês anterior)</span>' : '<span style="color:#ca8a04;font-weight:700">⛔ Impedida' + (r.inicio ? ' a partir de ' + r.inicio.slice(5, 7) + '/' + r.inicio.slice(0, 4) : '') + '</span>') + '</td><td style="' + est + ';text-align:right">' + (r.desde ? '' : '<button class="btn bo bsm" onclick="_flPermitir(' + r.id + ')">Permitir…</button>') + '</td></tr>').join('') : '<tr><td colspan="5" style="padding:20px;text-align:center;color:var(--slate)">Nada impedido ainda. Use o botão "Impedir" ao lado de "Ignorar" em uma linha do Fluxo.</td></tr>')
      + '</tbody></table></div>';
  };
  root._flPermitir = function (rid) {
    const r = lerImp().find(x => x.id === rid); if (!r) return;
    const mes0 = (/^\d{4}-\d{2}$/.test(_lancctbRegistroMes || '') ? _lancctbRegistroMes : new Date().toISOString().slice(0, 7));
    const corpo = '<div style="font-size:12.5px;margin-bottom:8px">Permitir de novo <b>"' + E(rotuloRegra(r)) + '"</b>. A partir de qual competência (mês) as linhas com isso voltam a fazer parte do saldo e do TXT?<br><span style="color:var(--slate)">As linhas dessa competência em diante que estão ignoradas voltam a pendente. As anteriores continuam ignoradas.</span></div><input id="flPermMes" type="month" value="' + (r.inicio && mes0 < r.inicio ? r.inicio : mes0) + '"' + (r.inicio ? ' min="' + r.inicio + '"' : '') + ' style="' + ESTI + ';max-width:200px">';
    const el = dialogoForm('Permitir — a partir de qual competência?', corpo, async (box) => {
      const mes = box.querySelector('#flPermMes').value; if (!/^\d{4}-\d{2}$/.test(mes) || (r.inicio && mes < r.inicio)) { toast('Escolha a competência' + (r.inicio ? ' (a regra começou em ' + r.inicio.slice(5, 7) + '/' + r.inicio.slice(0, 4) + ')' : '') + '.', 'err'); return false; }
      const alvo = await idsDaRegra(partesDe(r), 'ignorado', mes + '-01');
      if (!confirm('Permitir "' + rotuloRegra(r) + '" a partir de ' + mes.slice(5, 7) + '/' + mes.slice(0, 4) + '?\n\n' + alvo.length + ' linha(s) ignorada(s) com isso' + (alvo.length ? ' (' + faixa(alvo) + ')' : '') + ' voltam a pendente. As anteriores a essa competência continuam ignoradas.')) return false;
      if (alvo.length && !(await marcarIgnorado(alvo.map(a => a.id), false))) return false;
      const lista = lerImp(), x = lista.find(y => y.id === rid); if (x) { x.desde = mes; x.liberada = new Date().toISOString(); x.liberadaPor = quemFez(); }
      gravarImp(lista); toast('Permitido a partir de ' + mes.slice(5, 7) + '/' + mes.slice(0, 4) + ' — ' + alvo.length + ' linha(s) voltaram a pendente.', 'ok'); root._flAbrirImpedidos();
    });
    const ok = el.querySelector('#flFormOk'); if (ok) ok.textContent = 'Permitir';
  };

  // ───────── EXCLUÍDOS (pedido do usuário 13/11/2026) ─────────
  // "Excluir" apaga a linha do Registro de verdade. Daqui em diante, antes de apagar, o site guarda uma cópia da linha (e o vínculo com o Fluxo) neste registro: aparece na tela 🗑 Excluídos, com quem excluiu, quando e como,
  // e dá para RESTAURAR (volta como pendente). O que foi excluído ANTES desta data não está aqui.
  const EXK = () => 'fl_excluidos_' + EID();
  const lerEx = () => { try { return S.g(EXK()) || []; } catch (e) { return []; } };
  const gravarEx = l => { try { S.s(EXK(), l.slice(0, 4000)); } catch (e) { console.warn('Registro de excluídos não gravou:', e); } };
  async function snapshotExcluidos(ids, via) {
    try {
      ids = [...new Set(ids)]; if (!ids.length) return 0;
      const rows = (await _lancctbFetchPorIds(() => _supaClient.from('lancamentos_extrato').select('*').eq('empresa_eid', EID()), 'id', ids, () => false)).data || [];
      const lig = (await _lancctbFetchPorIds(() => _supaClient.from('fluxo_caixa_lancamentos').select('id,lancamento_extrato_id').eq('empresa_eid', EID()), 'lancamento_extrato_id', ids, () => false)).data || [];
      const fxPor = {}; lig.forEach(f => { (fxPor[f.lancamento_extrato_id] = fxPor[f.lancamento_extrato_id] || []).push(f.id); });
      const em = new Date().toISOString(), por = quemFez();
      const novos = rows.map(x => ({ eid: x.id, em, por, via, conta: x.conta_bancaria_id, data: x.data_pagamento, vs: x.valor_saida || 0, ve: x.valor_entrada || 0, h: x.historico_bancario || '', doc: x.documento || null, inf: x.informacao || null, origem: x.origem_importacao || 'excel', hash: x.hash_dedup || null, fonte: x.fonte || '', status: x.status_conciliacao || '', fluxo: fxPor[x.id] || [] }));
      gravarEx(novos.concat(lerEx()));
      return novos.length;
    } catch (e) { console.warn('Cópia das linhas excluídas:', e); return 0; }
  }
  root.__flEx = root.__flEx || { f: { banco: '', origem: '', texto: '', restauradas: false }, sel: new Set() };
  root._flAbrirExcluidos = function () {
    const el = document.getElementById('lancctbConteudoAba'); if (!el) return;
    const g = root.__flEx, lista = lerEx().filter(x => g.f.restauradas ? true : !x.restaurada);
    const t = norm(g.f.texto), filtradas = lista.filter(x => (!g.f.banco || String(x.conta) === g.f.banco) && (!g.f.origem || x.fonte === g.f.origem) && (!t || norm(x.h).indexOf(t) >= 0));
    const mostra = filtradas.slice(0, 400), dt = d => { try { return new Date(d).toLocaleString('pt-BR'); } catch (e) { return ''; } };
    const est = 'padding:4px 6px;font-size:12px;border:1px solid var(--border);border-radius:6px;background:var(--white);color:var(--ink)';
    const nomeBancoL = c => (typeof BANCOS !== 'undefined' && BANCOS[String(c)]) || nomeBanco(c);
    el.innerHTML = '<div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:10px"><button class="btn bo bsm" onclick="renderLancctbRegistroContabil()">← Voltar ao Registro Contábil</button><div style="font-size:1.15rem;font-weight:700">🗑 Excluídos — Fast Lube</div></div>'
      + '<div style="font-size:12px;color:var(--slate);margin-bottom:10px;max-width:1000px">Linhas que você excluiu do Registro <b>a partir de agora</b> (o que foi excluído antes desta tela existir não aparece aqui). Cada linha guarda quem excluiu, quando e como. <b>Restaurar</b> traz a linha de volta como <b>pendente</b> (a classificação contábil é refeita). Linhas que vieram do Fluxo voltam também a ligar com a linha do Fluxo, se ela ainda existir.</div>'
      + '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:8px"><select style="' + est + '" onchange="__flEx.f.banco=this.value;_flAbrirExcluidos()"><option value="">Todos os bancos</option>' + Object.keys(NOMES).map(k => '<option value="' + k + '"' + (g.f.banco === k ? ' selected' : '') + '>' + NOMES[k] + '</option>').join('') + '</select>'
      + '<select style="' + est + '" onchange="__flEx.f.origem=this.value;_flAbrirExcluidos()"><option value="">Todas as origens</option>' + Object.keys(ORIGENS).map(k => '<option value="' + k + '"' + (g.f.origem === k ? ' selected' : '') + '>' + ORIGENS[k] + '</option>').join('') + '</select>'
      + '<input id="flExTxt" style="' + est + ';width:240px" placeholder="🔎 texto do histórico" value="' + E(g.f.texto) + '" oninput="__flEx.f.texto=this.value;clearTimeout(window.__flExT);window.__flExT=setTimeout(()=>{_flAbrirExcluidos();const i=document.getElementById(\'flExTxt\');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}},350)">'
      + '<label style="font-size:12px;display:flex;align-items:center;gap:4px"><input type="checkbox" ' + (g.f.restauradas ? 'checked' : '') + ' onchange="__flEx.f.restauradas=this.checked;_flAbrirExcluidos()"> mostrar também as já restauradas</label>'
      + '<span style="font-size:12px">Restaurar no</span><select style="' + est + '" onchange="__flEx.rb=this.value"><option value="">mesmo banco</option>' + Object.keys(NOMES).map(k => '<option value="' + k + '"' + (g.rb === k ? ' selected' : '') + '>' + NOMES[k] + '</option>').join('') + '</select><span style="font-size:12px">na data</span><input type="date" style="' + est + '" value="' + E(g.rd || '') + '" onchange="__flEx.rd=this.value" title="Em branco = mantém a data original">'
      + '<button class="btn bp bsm" onclick="_flRestaurarExcluidos()" ' + (g.sel.size ? '' : 'disabled') + '>↩ Restaurar selecionadas (' + g.sel.size + ')</button></div>'
      + '<div style="font-size:12px;color:var(--slate);margin-bottom:4px">' + filtradas.length + ' linha(s)' + (filtradas.length > mostra.length ? ' — mostrando as primeiras ' + mostra.length : '') + '</div>'
      + '<div style="overflow:auto;max-height:calc(100vh - 360px);border:1px solid var(--border);border-radius:6px"><table style="width:100%;border-collapse:collapse;font-size:12.5px"><thead style="position:sticky;top:0;background:var(--ink2);color:#fff"><tr><th style="padding:6px 8px"></th><th style="padding:6px 8px;text-align:left">Excluída em</th><th style="padding:6px 8px;text-align:left">Por</th><th style="padding:6px 8px;text-align:left">Banco</th><th style="padding:6px 8px;text-align:left">Data</th><th style="padding:6px 8px;text-align:left">Origem</th><th style="padding:6px 8px;text-align:right">Valor</th><th style="padding:6px 8px;text-align:left">Histórico</th><th style="padding:6px 8px;text-align:left">Como</th><th style="padding:6px 8px"></th></tr></thead><tbody>'
      + (mostra.length ? mostra.map(x => { const v = x.ve > 0 ? x.ve : -x.vs, k = x.em + '|' + x.eid; return '<tr style="border-bottom:1px solid var(--border)' + (x.restaurada ? ';opacity:.5' : '') + '"><td style="padding:5px 8px">' + (x.restaurada ? '' : '<input type="checkbox" ' + (g.sel.has(k) ? 'checked' : '') + ' onchange="_flExSel(\'' + k + '\',this.checked)">') + '</td><td style="padding:5px 8px;white-space:nowrap;font-size:11.5px">' + dt(x.em) + '</td><td style="padding:5px 8px;font-size:11.5px">' + E(x.por || '—') + '</td><td style="padding:5px 8px;white-space:nowrap">' + E(nomeBancoL(x.conta)) + '</td><td style="padding:5px 8px;white-space:nowrap">' + brData(x.data) + '</td><td style="padding:5px 8px;white-space:nowrap;font-size:11.5px">' + E(ORIGENS[x.fonte] || '—') + '</td><td style="padding:5px 8px;text-align:right;white-space:nowrap;color:' + (v >= 0 ? 'var(--teal)' : '#dc2626') + '">' + (v >= 0 ? '+' : '−') + ' R$ ' + fmt(Math.abs(v)) + '</td><td style="padding:5px 8px;font-size:11.5px;line-height:1.3;max-width:560px">' + E(x.h) + '</td><td style="padding:5px 8px;font-size:11.5px">' + E({ linha: 'uma linha', filtradas: 'excluir filtradas', ajuste: 'ajuste manual' }[x.via] || x.via || '') + (x.status === 'conciliado' ? ' <span title="Estava classificada: a classificação contábil foi desfeita ao excluir" style="color:#b45309">(estava classificada)</span>' : '') + '</td><td style="padding:5px 8px;text-align:right">' + (x.restaurada ? '<span style="font-size:11px;color:var(--teal)">restaurada ' + dt(x.restaurada) + '</span>' : '<button class="btn bo bsm" onclick="_flRestaurarExcluidos(\'' + k + '\')">↩ Restaurar</button>') + '</td></tr>'; }).join('') : '<tr><td colspan="10" style="padding:20px;text-align:center;color:var(--slate)">Nada excluído registrado ainda. As linhas que você excluir a partir de agora aparecem aqui.</td></tr>')
      + '</tbody></table></div>';
  };
  root._flExSel = function (k, on) { const s0 = root.__flEx.sel; if (on) s0.add(k); else s0.delete(k); root._flAbrirExcluidos(); };
  root._flRestaurarExcluidos = async function (chaveUnica) {
    const g = root.__flEx, lista = lerEx(), chaves = chaveUnica ? [chaveUnica] : [...g.sel];
    const alvo = lista.filter(x => !x.restaurada && chaves.indexOf(x.em + '|' + x.eid) >= 0);
    if (!alvo.length) { toast('Escolha ao menos uma linha.', 'err'); return; }
    const bcoNovo = g.rb || '', dtNova = g.rd || '';
    if (DESDE_ALT() && dtNova && dtNova < DESDE_ALT()) { toast('A data nova precisa ser de ' + brData(DESDE_ALT()) + ' em diante (meses anteriores estão fechados).', 'err'); return; }
    const antigasEx = alvo.filter(x => DESDE_ALT() && String(x.data) < DESDE_ALT());
    if (antigasEx.length) { antigasEx.forEach(x => alvo.splice(alvo.indexOf(x), 1)); if (!alvo.length) { toast('As linhas escolhidas são de meses anteriores a ' + brData(DESDE_ALT()) + ' (já fechados): o site não mexe nelas.', 'err'); return; } }
    if (!confirm('Restaurar ' + alvo.length + ' linha(s) no Registro' + (bcoNovo ? ' no ' + (NOMES[bcoNovo] || bcoNovo) : '') + (dtNova ? ', na data ' + brData(dtNova) : '') + '? Elas voltam como PENDENTES (a classificação contábil precisa ser refeita).' + (antigasEx.length ? '\n\n(' + antigasEx.length + ' de meses anteriores a ' + brData(DESDE_ALT()) + ' ficam como estão.)' : ''))) return;
    let feitas = 0, jaExistia = 0, semFluxo = 0; const ex = getExcl(); let mudouEx = false;
    for (const x of alvo) {
      try {
        const contaF = bcoNovo ? Number(bcoNovo) : Number(x.conta), dataF = dtNova || x.data, nova = { empresa_eid: EID(), conta_bancaria_id: contaF, data_pagamento: dataF, valor_saida: x.vs || 0, valor_entrada: x.ve || 0, historico_bancario: x.h || null, documento: x.doc || null, informacao: x.inf || null, origem_importacao: x.origem || 'excel', hash_dedup: x.hash || ('flrest' + Date.now() + Math.random().toString(36).slice(2, 7)), fonte: x.fonte || null, status_conciliacao: 'pendente' };
        const r = await _supaClient.from('lancamentos_extrato').upsert([nova], { onConflict: 'conta_bancaria_id,hash_dedup', ignoreDuplicates: true }).select('id');
        if (r.error) { toast('Erro ao restaurar: ' + r.error.message, 'err'); continue; }
        const novoId = r.data && r.data[0] && r.data[0].id;
        if (!novoId) { jaExistia++; x.restaurada = new Date().toISOString(); continue; } // a linha já voltou por outro caminho (ex.: nova importação do Fluxo)
        (x.fluxo || []).forEach(i => { if (ex.delete(String(i))) mudouEx = true; });
        if ((x.fluxo || []).length) {
          const u = await _supaClient.from('fluxo_caixa_lancamentos').update({ lancamento_extrato_id: novoId, status_associado: 'associado', conta_bancaria_id: contaF }).in('id', x.fluxo).select('id');
          if (!u.error && (u.data || []).length < x.fluxo.length) semFluxo++;
          try { marcarManuais(x.fluxo); } catch (e) {}
        }
        x.restaurada = new Date().toISOString(); feitas++;
        const vv = x.ve > 0 ? x.ve : -(x.vs || 0), hh = String(x.h || '').slice(0, 200);
        if (contaF !== Number(x.conta)) gravarLogBanco([{ id: novoId, em: new Date().toISOString(), por: quemFez(), de: Number(x.conta), para: contaF, dia: dataF, v: vv, h: hh, via: 'restaurada (🗑 Excluídos)' }]);
        if (dataF !== x.data) gravarLogData([{ id: novoId, em: new Date().toISOString(), por: quemFez(), conta: contaF, fonte: x.fonte || '', v: vv, h: hh, de: x.data, para: dataF, via: 'restaurada (🗑 Excluídos)' }]);
      } catch (e) { console.warn('Restaurar excluída:', e); }
    }
    if (mudouEx) setExcl(ex);
    gravarEx(lista); g.sel = new Set();
    toast(feitas + ' linha(s) restaurada(s) como pendente' + (jaExistia ? ' · ' + jaExistia + ' já estava(m) no Registro' : '') + (semFluxo ? ' · ' + semFluxo + ' sem a linha do Fluxo (suba o Fluxo de novo)' : '') + '.', 'ok');
    root._flAbrirExcluidos();
  };

  // ── 5) excluir tudo que está filtrado ──
  // ───────── BUSCAR EM OUTRO BANCO (pedido 11/11/2026): tributo (ICMS partilhado / ICMS-ST) que o cliente pagou por um banco mas o Fluxo lançou no outro ─────────
  // Pega as linhas PENDENTES de saída da conta aberta (ex.: "Sispag Tributos" do Itaú) e procura, nas OUTRAS contas, uma linha de tributo ICMS na MESMA data e com o MESMO valor (centavo exato).
  // Você escolhe quais trazer: a linha do outro banco é ignorada lá (se estava classificada, a classificação é estornada, nada é apagado) e a linha daqui passa a ter o histórico dela.
  const EH_TRIB_ICMS = /ICMS|DIFAL|GNRE|PARTILHAD|SUBSTITUI/i;
  root._flBuscarOutroBanco = async function () {
    if (!ativo()) return;
    const conta = contaAtual(); if (!conta) { toast('Escolha UMA conta bancária (não "Todas as contas").', 'err'); return; }
    const mes = _lancctbRegistroMes; if (!/^\d{4}-\d{2}$/.test(mes || '')) { toast('Escolha um mês no Registro.', 'err'); return; }
    const d1 = mes + '-01', d2 = mes + '-31', outros = ctIds().filter(c => String(c) !== String(conta));
    if (!outros.length) { toast('Esta empresa não tem outro banco.', 'err'); return; }
    toast('Procurando nos outros bancos…', 'info'); await new Promise(r => setTimeout(r, 0));
    const sel = 'id,conta_bancaria_id,data_pagamento,valor_saida,historico_bancario,informacao,documento,status_conciliacao';
    const minhas = (await todosPorId(() => _supaClient.from('lancamentos_extrato').select(sel).eq('empresa_eid', EID()).eq('conta_bancaria_id', Number(conta)).eq('status_conciliacao', 'pendente').gt('valor_saida', 0).gte('data_pagamento', d1).lte('data_pagamento', d2))).data || [];
    const deles = ((await todosPorId(() => _supaClient.from('lancamentos_extrato').select(sel).eq('empresa_eid', EID()).in('conta_bancaria_id', outros).in('status_conciliacao', ['pendente', 'conciliado', 'parcial']).gt('valor_saida', 0).gte('data_pagamento', d1).lte('data_pagamento', d2))).data || []).filter(x => EH_TRIB_ICMS.test(String(x.historico_bancario || '')));
    const grupos = new Map(); deles.forEach(x => { const k = x.data_pagamento + '|' + cents(x.valor_saida); if (!grupos.has(k)) grupos.set(k, []); grupos.get(k).push(x); });
    const usados = new Set(), pares = [];
    minhas.sort((a, b) => a.id - b.id).forEach(a => {
      const lst = (grupos.get(a.data_pagamento + '|' + cents(a.valor_saida)) || []).filter(b => !usados.has(b.id)); if (!lst.length) return;
      lst.sort((p, q) => (p.status_conciliacao === 'pendente' ? 0 : 1) - (q.status_conciliacao === 'pendente' ? 0 : 1) || p.id - q.id);
      usados.add(lst[0].id); pares.push({ a, b: lst[0], n: lst.length });
    });
    if (!pares.length) { toast('Nenhuma linha pendente daqui tem, em outro banco, um tributo ICMS na mesma data e com o valor exato (' + minhas.length + ' pendentes conferidas).', 'info'); return; }
    root.__flObb = { pares, sel: new Set(pares.filter(p => p.b.status_conciliacao === 'pendente').map(p => p.b.id)) };
    root._flObbDesenhar();
  };
  root._flObbDesenhar = function () {
    const g = root.__flObb; if (!g) return; const nm = c => cfg().nomes[String(c)] || ('conta ' + c);
    const linhas = g.pares.map(p => {
      const conc = p.b.status_conciliacao !== 'pendente';
      return '<tr style="border-bottom:1px solid var(--border);vertical-align:top">'
        + '<td style="padding:5px 6px"><input type="checkbox" ' + (g.sel.has(p.b.id) ? 'checked' : '') + ' onchange="_flObbMarcar(' + p.b.id + ',this.checked)"></td>'
        + '<td style="padding:5px 6px;white-space:nowrap">' + brData(p.a.data_pagamento) + '</td>'
        + '<td style="padding:5px 6px;white-space:nowrap;text-align:right;color:#dc2626">R$ ' + fmt(p.a.valor_saida) + '</td>'
        + '<td style="padding:5px 6px;max-width:220px">' + E(String(p.a.historico_bancario || '').slice(0, 90)) + '</td>'
        + '<td style="padding:5px 6px;white-space:nowrap">' + E(nm(p.b.conta_bancaria_id)) + (conc ? '<div style="color:#b45309;font-weight:700;font-size:11px">⚠ já conciliado lá — trazer desfaz a classificação</div>' : '<div style="color:var(--slate);font-size:11px">pendente lá</div>') + (p.n > 1 ? '<div style="color:var(--slate);font-size:11px">' + p.n + ' iguais lá (uso a 1ª)</div>' : '') + '</td>'
        + '<td style="padding:5px 6px;max-width:420px;font-size:11.5px">' + E(String(p.b.historico_bancario || '').slice(0, 220)) + '</td></tr>';
    }).join('');
    janela('Buscar em outro banco — ' + g.pares.length + ' achado(s)',
      '<div style="font-size:12.5px;margin-bottom:8px;max-width:980px">Linhas <b>pendentes</b> de ' + E(nm(contaAtual())) + ' que têm, em outro banco, um tributo ICMS na <b>mesma data e com o valor exato</b>. Marque as que quer trazer: a do outro banco é <b>ignorada</b> lá (nada é apagado; se estava classificada, a classificação é estornada) e a daqui passa a ter o histórico dela.</div>'
      + '<table style="width:100%;border-collapse:collapse;font-size:12px"><tr style="text-align:left;color:var(--slate)"><th></th><th>Data</th><th style="text-align:right">Valor</th><th>Aqui (hoje)</th><th>No outro banco</th><th>Histórico de lá</th></tr>' + linhas + '</table>'
      + '<div style="display:flex;gap:8px;margin-top:10px;align-items:center"><button class="btn bp" onclick="_flObbAplicar()">⇄ Trazer as ' + g.sel.size + ' selecionada(s) para ' + E(nm(contaAtual())) + '</button>'
      + '<button class="btn bo bsm" onclick="_flObbTodas(true)">Marcar todas</button><button class="btn bo bsm" onclick="_flObbTodas(false)">Desmarcar todas</button></div>', 1250);
  };
  root._flObbMarcar = (id, on) => { const g = root.__flObb; if (!g) return; on ? g.sel.add(id) : g.sel.delete(id); root._flObbDesenhar(); };
  root._flObbTodas = on => { const g = root.__flObb; if (!g) return; g.sel = new Set(on ? g.pares.map(p => p.b.id) : []); root._flObbDesenhar(); };
  root._flObbAplicar = async function () {
    const g = root.__flObb; if (!g) return; const esc = g.pares.filter(p => g.sel.has(p.b.id)); if (!esc.length) { toast('Marque ao menos uma linha.', 'err'); return; }
    const conc = esc.filter(p => p.b.status_conciliacao !== 'pendente').length;
    if (!confirm('Trazer ' + esc.length + ' linha(s) do outro banco para este?\n\n• A linha do outro banco será IGNORADA lá' + (conc ? ' (' + conc + ' delas já estão classificadas: a classificação será estornada)' : '') + '.\n• A linha daqui ganha o histórico da outra (o texto atual fica guardado no registro de trocas).')) return;
    const log = []; let ok = 0;
    for (const p of esc) {
      if (!(await marcarIgnorado([p.b.id], true))) { toast('Parei: erro ao ignorar a linha do outro banco.', 'err'); break; }
      const upd = { historico_bancario: p.b.historico_bancario }; if (p.b.informacao) upd.informacao = p.b.informacao; if (p.b.documento) upd.documento = p.b.documento;
      const r = await _supaClient.from('lancamentos_extrato').update(upd).eq('id', p.a.id);
      if (r.error) { await marcarIgnorado([p.b.id], false); toast('Erro ao atualizar a linha daqui: ' + r.error.message + ' (a do outro banco foi devolvida).', 'err'); break; }
      log.push({ em: new Date().toISOString(), por: quemFez(), aqui: p.a.id, de: p.b.id, banco_de: p.b.conta_bancaria_id, dia: p.a.data_pagamento, v: Number(p.a.valor_saida), hist_antigo: String(p.a.historico_bancario || '').slice(0, 200), info_antiga: p.a.informacao || null, doc_antigo: p.a.documento || null, hist_novo: String(p.b.historico_bancario || '').slice(0, 200) }); ok++;
    }
    try { S.s('fl_troca_banco_log_' + EID(), log.concat(S.g('fl_troca_banco_log_' + EID()) || []).slice(0, 3000)); } catch (e) {}
    closeModal('mFlInfo'); root.__flObb = null;
    toast(ok + ' linha(s) trazida(s) do outro banco ✓ (agora rode Processar Tributos / Regras)', 'ok'); renderLancctbRegistroContabil();
  };

  root._flExcluirLinha = async function (id) {
    if (!ativo()) return;
    if (_lancctbExclusaoBloqueada(eidAtual(), _lancctbRegistroMes, 'a linha do Registro')) return;
    const { data: x } = await _supaClient.from('lancamentos_extrato').select('id,data_pagamento,valor_entrada,valor_saida,historico_bancario,fonte,status_conciliacao').eq('id', id).maybeSingle(); if (!x) { toast('Linha não encontrada.', 'err'); return; }
    const v = Number(x.valor_entrada) > 0 ? '+ R$ ' + fmt(x.valor_entrada) : '− R$ ' + fmt(x.valor_saida);
    if (!confirm('Excluir esta linha do Registro?\n\n' + brData(x.data_pagamento) + ' · ' + v + '\n' + String(x.historico_bancario || '').slice(0, 140) + '\n\n' + (x.fonte === 'fluxo' ? 'Ela veio do Fluxo: o lançamento do Fluxo é mantido, mas não volta para o Registro.' : 'Se rodar "Trazer … do extrato" de novo, ela pode ser trazida outra vez (para impedir, use Ignorar).') + (x.status_conciliacao === 'conciliado' || x.status_conciliacao === 'parcial' ? '\nEla está classificada: a classificação também é desfeita.' : ''))) return;
    await snapshotExcluidos([id], 'linha'); // guarda a cópia (tela 🗑 Excluídos) antes de apagar
    for (const t of ['notas_fiscais_parcelas', 'comprovantes_bancarios', 'comprovantes_recebimento', 'comprovantes_salarios']) await _supaClient.from(t).update({ lancamento_extrato_id: null, status_conciliacao: 'pendente' }).eq('lancamento_extrato_id', id);
    await _supaClient.from('aplicacoes_financeiras_movimentos').update({ lancamento_extrato_id: null }).eq('lancamento_extrato_id', id);
    const lig = await _supaClient.from('fluxo_caixa_lancamentos').select('id').eq('lancamento_extrato_id', id);
    await _supaClient.from('fluxo_caixa_lancamentos').update({ lancamento_extrato_id: null, status_associado: 'nao_associado', conta_bancaria_id: null }).eq('lancamento_extrato_id', id);
    await _supaClient.from('lancamentos_contabeis').delete().eq('lancamento_extrato_id', id);
    const r = await _supaClient.from('lancamentos_extrato').delete().eq('id', id);
    if (r.error) { toast('Erro ao excluir: ' + r.error.message, 'err'); return; }
    const fl = (lig.data || []).map(f => f.id); if (fl.length) { const ex = getExcl(); fl.forEach(i => ex.add(String(i))); setExcl(ex); desmarcarManuais(fl); }
    toast('Linha excluída do Registro ✓', 'ok'); renderLancctbRegistroContabil();
  };
  root._flExcluirFiltradas = async function () {
    if (!ativo()) return;
    const ids = (root.__regIdsFiltrados || []).slice(); const n = ids.length;
    if (!n) { toast('Nenhuma linha filtrada para excluir.', 'err'); return; }
    if (_lancctbExclusaoBloqueada(eidAtual(), _lancctbRegistroMes, 'as linhas do Registro')) return;
    if (!confirm('Excluir do Registro as ' + n + ' linha(s) que estão filtradas (todas as páginas)?\n\nVale para linhas que vieram do Fluxo ou do extrato. Se alguma já estava classificada, a classificação também é desfeita.\nAs linhas do Fluxo ligadas a elas também são apagadas do sistema (o arquivo do Fluxo continua com você, para subir de novo).')) return;
    const dig = prompt('Para confirmar, digite a quantidade de linhas que serão excluídas (' + n + '):'); if (String(dig || '').trim() !== String(n)) { toast('Número não confere — nada foi excluído.', 'err'); return; }
    toast('Excluindo ' + n + ' linha(s)…', 'info');
    await snapshotExcluidos(ids, 'filtradas'); // guarda a cópia (tela 🗑 Excluídos) antes de apagar
    const lotes = (fn) => _lancctbEmLotesDb(ids, 200, fn);
    // linhas do Fluxo ligadas: guarda que foram excluídas (não voltam) e desliga
    const lig = await _lancctbFetchPorIds(() => _supaClient.from('fluxo_caixa_lancamentos').select('id,lancamento_extrato_id').eq('empresa_eid', EID()), 'lancamento_extrato_id', ids, () => false);
    const fluxoIds = (lig.data || []).map(f => f.id);
    await lotes(l => _supaClient.from('notas_fiscais_parcelas').update({ lancamento_extrato_id: null, status_conciliacao: 'pendente' }).in('lancamento_extrato_id', l));
    await lotes(l => _supaClient.from('comprovantes_bancarios').update({ lancamento_extrato_id: null, status_conciliacao: 'pendente' }).in('lancamento_extrato_id', l));
    await lotes(l => _supaClient.from('comprovantes_recebimento').update({ lancamento_extrato_id: null, status_conciliacao: 'pendente' }).in('lancamento_extrato_id', l));
    await lotes(l => _supaClient.from('comprovantes_salarios').update({ lancamento_extrato_id: null, status_conciliacao: 'pendente' }).in('lancamento_extrato_id', l));
    await lotes(l => _supaClient.from('fluxo_caixa_lancamentos').update({ lancamento_extrato_id: null, status_associado: 'nao_associado', conta_bancaria_id: null }).in('lancamento_extrato_id', l));
    await lotes(l => _supaClient.from('aplicacoes_financeiras_movimentos').update({ lancamento_extrato_id: null }).in('lancamento_extrato_id', l));
    await lotes(l => _supaClient.from('lancamentos_contabeis').delete().in('lancamento_extrato_id', l));
    const r = await lotes(l => _supaClient.from('lancamentos_extrato').delete().in('id', l));
    if (r && r.error) { toast('Erro ao excluir: ' + r.error.message, 'err'); return; }
    if (fluxoIds.length) {
      for (let i = 0; i < fluxoIds.length; i += 200) { const d = await _supaClient.from('fluxo_caixa_lancamentos').delete().in('id', fluxoIds.slice(i, i + 200)); if (d.error) { toast('Registro limpo, mas não consegui apagar as linhas do Fluxo: ' + d.error.message, 'err'); break; } }
      desmarcarManuais(fluxoIds);
    }
    toast(n + ' linha(s) excluída(s) do Registro' + (fluxoIds.length ? ' (e ' + fluxoIds.length + ' do Fluxo)' : '') + ' ✓', 'ok');
    renderLancctbRegistroContabil();
  };
})(window);
