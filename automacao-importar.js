// Automação Total — importa das pastas escolhidas (pedido do dono 10/12/2026): comprovantes, fluxo de caixa e aplicações, uma empresa por vez.
// Comprovantes: lê e grava sozinho (o site já barra repetidos). Fluxo e aplicações: abre a janela de sempre com o arquivo já lido,
// para conferir antes de gravar (no fluxo, linha sem Nº de nota não é reconhecida como repetida).
// Usa só os leitores determinísticos do site: nunca chama IA.
(function (root) {
  const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  const mmaa = m => m.slice(5) + '/' + m.slice(0, 4);
  const TIPOS = {
    comp_pag: { nome: 'Comprovantes de pagamento', ext: /\.pdf$/i },
    comp_rec: { nome: 'Comprovantes de recebimento', ext: /\.(pdf|xlsx?|csv)$/i },
    fluxo: { nome: 'Fluxo de caixa', ext: /\.(pdf|xlsx?|xlsb|xltx|xlsm|csv)$/i },   // 23/12/2026: .xltx/.xlsm (planilha-modelo do Excel, mesmo conteúdo de .xlsx; o leitor do site lê pelo conteúdo) — Adelpe nov/2026 vinha em .xltx e caía em "formato que o site não lê"
    aplic: { nome: 'Aplicações financeiras', ext: /\.(pdf|xlsx?)$/i },
    conv_pdf: { nome: 'Conversor (PDF)', ext: /\.pdf$/i },
    conv_xls: { nome: 'Conversor (Excel)', ext: /\.xlsx?$/i },
    conv_cartao: { nome: 'Conversor (PDF ou Excel)', ext: /\.(pdf|xlsx?)$/i }   // fatura do cartão Itaú: o PDF ou a planilha do portal (22/12/2026, Adelpe #89)
  };

  // Origem: a PASTA DE CLIENTES (pedido do dono 10/12/2026), com a mesma busca do "Verificar pastas":
  // para cada documento pedido na Visão geral, os arquivos daquele mês na pasta do cliente.
  async function pastaDeClientes() {
    const raiz = await _lancctbCarregarHandleGenerico('raizClientes');
    if (!raiz) throw new Error('Libere a “Pasta de Clientes” (botão 🔑 na linha da tarefa).');
    if ((await raiz.queryPermission({ mode: 'read' })) !== 'granted' && (await raiz.requestPermission({ mode: 'read' })) !== 'granted') throw new Error('Sem permissão na “Pasta de Clientes”. Clique no botão 🔑 e permita.');
    return raiz;
  }
  // Fast Lube e afins (11/12/2026): o mesmo item (Vendas BR Mercado Libre / Declaração de Renda Shopee) tem uma PASTA POR CONTA (matriz e filial).
  // A conta do item vem do documento "irmão" ligado no cadastro de bancos (Account Statement Mercado Pago / C/C Shopee Pay, com ou sem "Filial").
  const IRMAOS = [[/vendas br mercado libre/, /mercado pago/], [/declaracao de renda shopee/, /shopee pay/]];
  const soDigitos = s => String(s || '').replace(/\D/g, '').replace(/^0+/, '');
  function arquivosPorConta(item, contas, pedidosTodos, todos) {
    const n = norm(item.nome), fil = /filial/.test(n), par = IRMAOS.find(([a]) => a.test(n));
    if (!par) return [];
    const irmaos = (pedidosTodos || []).filter(d => par[1].test(norm(d.nome)) && /filial/.test(norm(d.nome)) === fil && !d.fimAPartir);
    const nums = [...new Set(irmaos.flatMap(d => (contas || []).filter(c => c.doc_visao_geral_nome === d.nome && c.ativo !== false).map(c => soDigitos(c.conta_corrente))))].filter(Boolean);
    if (nums.length !== 1) return [];
    return todos.filter(f => f.pastas.some(pa => par[0].test(norm(pa)) && soDigitos(pa).includes(nums[0])));
  }
  // itens = documentos pedidos na Visão geral que pertencem à tarefa → { meus: [{name, item, getFile}], outros, semArquivo: [texto] }
  async function arquivosDaEmpresa(tipo, mes, eid, itens) {
    if (!itens || !itens.length) return { meus: [], outros: [], semArquivo: ['não há documento deste tipo pedido na Visão geral'] };
    const raiz = await pastaDeClientes();
    let dir = null;
    for await (const e of raiz.values()) { const m = e.kind === 'directory' && e.name.match(/(\d+)\s*$/); if (m && Number(m[1]) === Number(eid)) { dir = e; break; } }
    if (!dir) throw new Error('Não achei a pasta do cliente ' + eid + ' em “' + raiz.name + '”.');
    const todos = await VerificarPastas._listar(dir, [], 1, []);
    const emp = S.emps().find(e => String(e.eid) === eid), contas = await contasDaEmpresa(eid), pedidosTodos = (S.chk(eid).documentos || []);
    const meus = new Map(), outros = new Map(), semArquivo = [];
    for (const item of itens) {
      let r = VerificarPastas._candidatos(item, emp, contas, pedidosTodos, todos, []);
      { const pc = arquivosPorConta(item, contas, pedidosTodos, todos); if (pc.length) r = { arquivos: pc }; }   // pasta da conta certa (matriz × filial)
      if (r.motivo) { semArquivo.push(item.nome + ': ' + r.motivo); continue; }
      // o extrato consolidado da conta serve para conferir que a aplicação chegou, mas não é o extrato da aplicação
      const doMes = r.arquivos.filter(a => VerificarPastas._mesDoArquivo(a) === mes && !/^(~\$|\.)/.test(a.nome) && !(tipo === 'aplic' && a.pastas.some(x => VerificarPastas._ehPastaExtrato(x))));
      if (!doMes.length) { semArquivo.push(item.nome + ': não há arquivo de ' + mmaa(mes) + ' na pasta'); continue; }
      for (const a of doMes) {
        const chave = a.pastas.concat(a.nome).join('/'), x = { name: a.nome, item: item.nome, getFile: () => a.h.getFile() };
        const mapa = TIPOS[tipo].ext.test(a.nome) ? meus : outros;
        if (!mapa.has(chave)) mapa.set(chave, x);
      }
    }
    const ordem = (a, b) => a.name.localeCompare(b.name, 'pt-BR', { numeric: true });
    // planilha do banco guardada ao lado do PDF de mesmo nome (11/12/2026): vale só o PDF, para não lançar em dobro
    const semExt = k => norm(k.replace(/\.\w+$/, ''));
    const comPdf = new Set([...meus.keys()].filter(k => /\.pdf$/i.test(k)).map(semExt));
    // fatura de cartão: o Excel (.xlsx) guardado ao lado do PDF de mesmo nome é a MESMA fatura — vale o PDF, para não lançar em dobro (22/12/2026)
    const planilhaIgual = tipo === 'conv_cartao' ? /\.(xlsx?|html)$/i : /\.(xls|html)$/i;
    [meus, outros].forEach(mapa => [...mapa.keys()].forEach(k => { if (planilhaIgual.test(k) && comPdf.has(semExt(k))) mapa.delete(k); }));
    return { meus: [...meus.values()].sort(ordem), outros: [...outros.values()].sort(ordem), semArquivo };
  }
  async function contasDaEmpresa(eid) {
    const { data, error } = await _supaClient.from('agencias_bancarias').select('*').eq('empresa_eid', eid).order('banco_nome');
    if (error) throw error;
    return data || [];
  }
  const BANCOS = ['itau', 'bradesco', 'sicoob', 'mercado pago', 'santander', 'inter', 'caixa', 'banrisul', 'nubank', 'sicredi', 'safra', 'brasil'];
  // conta pelo nome do arquivo: só quando o banco citado bate com UMA conta (ou a empresa só tem uma)
  function contaDoArquivo(nome, contas) {
    const ativas = contas.filter(c => c.ativo !== false);
    if (ativas.length === 1) return String(ativas[0].id);
    const n = norm(nome).replace(/banco do brasil|\bbb\b/g, 'brasil'), b = BANCOS.find(x => n.includes(x));
    if (!b) return '';
    const hits = ativas.filter(c => norm(c.banco_nome).includes(b));
    return hits.length === 1 ? String(hits[0].id) : '';
  }

  function janela(titulo) {
    const w = document.createElement('div');
    w.dataset.atJanela = '1';
    w.style.cssText = 'position:fixed;top:52px;left:0;right:0;bottom:0;background:rgba(0,0,0,.55);z-index:905;display:flex;align-items:center;justify-content:center';
    w.innerHTML = '<div style="background:var(--white);color:var(--ink);border:1px solid var(--border);border-radius:10px;padding:16px;width:min(760px,94vw);max-height:calc(100vh - 90px);overflow:auto;font-size:13px">'
      + '<div style="display:flex;gap:10px;align-items:center;margin-bottom:10px"><button class="btn bo bsm" data-x>‹ Voltar</button><b style="font-size:16px">' + E(titulo) + '</b></div><div data-corpo></div></div>';
    w.querySelector('[data-x]').onclick = () => w.remove();
    document.body.appendChild(w);
    return { w, linha: html => { const d = document.createElement('div'); d.style.cssText = 'padding:3px 0;border-bottom:1px solid var(--border);overflow-wrap:anywhere'; d.innerHTML = html; w.querySelector('[data-corpo]').appendChild(d); return d; } };
  }

  // ───────── comprovantes: lê cada PDF/planilha e salva pelo mesmo caminho do botão "Salvar" ─────────
  async function comprovantes(tipo, eid, mes, rel, itens) {
    const t = TIPOS[tipo], ehRec = tipo === 'comp_rec', tp = ehRec ? 'recebimento' : 'pagamento';
    // a empresa não pede este documento neste mês (nem na Visão geral, ou está N/A / S/M): não é falha, só não há o que importar — fica "pulada" (22/12/2026)
    if (!itens || !itens.length) {
      rel.linha('<b>' + t.nome + '</b> — a empresa não pede este documento em ' + mmaa(mes) + ' na Visão geral (nada a importar)');
      return { ok: true, pulada: true, msg: 'Sem ' + t.nome.toLowerCase() + ' pedido na Visão geral em ' + mmaa(mes) + ' (nada a importar)', tipo: '' };
    }
    const { meus, outros, semArquivo } = await arquivosDaEmpresa(tipo, mes, eid, itens);
    rel.linha('<b>' + t.nome + '</b> — ' + (meus.length ? meus.length + ' arquivo(s) para ler' : 'nenhum arquivo para ler em ' + mmaa(mes)));
    semArquivo.forEach(x => rel.linha('⚠ ' + E(x)));
    outros.forEach(h => rel.linha('⚠ ' + E(h.name) + ' — formato que o site não lê (importe à mão)'));
    if (!meus.length) return { ok: false, msg: semArquivo.join('; ') || 'só há arquivo em formato que o site não lê', tipo: 'nao_achou' };
    const antes = { eid: _lancctbEidAtual, tipo: _lancctbUploadComprovTipo, previa: _lancctbComprovPreview, pag: _lancctbComprovContaSel, rec: _lancctbComprovRecebContaSel, ags: _lancctbUltimasAgenciasComprov };
    let salvos = 0, jaTinha = 0, problemas = 0;
    try {
      _lancctbEidAtual = eid; _lancctbUploadComprovTipo = tp; _lancctbComprovForcarIA = false; window._impAuto = true;
      if (!(await _lancctbTemExtratoParaComprovante())) {
        rel.linha('✗ Suba primeiro o <b>extrato bancário</b> desta empresa: o comprovante procura o pagamento dentro do extrato.');
        return { ok: false, msg: 'falta o extrato bancário', tipo: 'cadastro' };
      }
      const contas = await contasDaEmpresa(eid);
      _lancctbUltimasAgenciasComprov = contas;
      let lista = meus;
      if (ehRec && window.DetPers) { // relatórios personalizados (P.H.), como na tela de upload
        const planilhas = []; for (const h of lista.filter(h => /\.xlsx?$/i.test(h.name))) planilhas.push(await h.getFile());
        if (planilhas.length) {
          const r = await DetPers.importarComprovantes(planilhas, rel.linha('lendo relatórios…'));
          if (r && r.nomes && r.nomes.length) { lista = lista.filter(h => !r.nomes.includes(h.name)); r.nomes.forEach(n => rel.linha('✔ ' + E(n) + ' — relatório personalizado importado')); }
        }
      }
      for (const h of lista) {
        const status = rel.linha(E(h.name) + ' — lendo…');
        try {
          // "Docs. para Demais Pagtos" (29/12/2026): só sobe se for comprovante bancário (hoje: Mercado Pago); recibo, contrato, nota e boleto ficam de fora
          if (!ehRec && /demais pagt/.test(norm(h.item || ''))) {
            const mp = /\.pdf$/i.test(h.name) ? await _lancctbMpComprovLerPdf(await h.getFile()).catch(() => null) : null;
            if (!mp) { status.innerHTML = '– ' + E(h.name) + ' — não é comprovante bancário (não subi)'; continue; }
          }
          const lidos = await _lancctbProcessarUmArquivoComprovante(await h.getFile(), status, tp);
          const bons = lidos.filter(c => Number(c.valor_pago) && c.data_pagamento), ruins = lidos.length - bons.length;
          let conta = contaDoArquivo(h.name, contas);
          // Mercado Pago (29/12/2026): o arquivo não diz a conta; o nº da operação do comprovante aparece no fim do histórico do extrato daquela conta
          if (!conta && !ehRec && bons.length && /^MERCADO_PAGO/.test(bons[0].parser_type || '') && bons[0].transaction_id) {
            const { data: ex } = await _supaClient.from('lancamentos_extrato').select('conta_bancaria_id').eq('empresa_eid', eid).ilike('historico_bancario', '%' + bons[0].transaction_id + '%').limit(5);
            const ids = [...new Set((ex || []).map(x => String(x.conta_bancaria_id)))];
            if (ids.length === 1) conta = ids[0];
          }
          let r = { salvos: 0, ignorados: 0 };
          if (bons.length) {
            _lancctbComprovPreview = bons.map(c => Object.assign(c, { _incluir: true }));
            if (ehRec) _lancctbComprovRecebContaSel = conta; else _lancctbComprovContaSel = conta;
            r = await confirmarLancctbImportComprovantes();
            if (!r || r.erro) throw new Error((r && r.erro) || 'não gravou');
          }
          salvos += r.salvos; jaTinha += r.ignorados; problemas += ruins;
          status.innerHTML = (ruins ? '⚠ ' : '✔ ') + E(h.name) + ' — ' + r.salvos + ' salvo(s)' + (r.ignorados ? ', ' + r.ignorados + ' já estavam no site' : '')
            + (ruins ? ', <b>' + ruins + ' sem data ou valor (não salvos)</b>' : '') + (conta ? '' : ' · sem banco definido');
        } catch (e) { problemas++; status.innerHTML = '✗ ' + E(h.name) + ' — ' + E(e.message || e); }
      }
    } finally {
      window._impAuto = false;
      _lancctbEidAtual = antes.eid; _lancctbUploadComprovTipo = antes.tipo; _lancctbComprovPreview = antes.previa; _lancctbComprovContaSel = antes.pag; _lancctbComprovRecebContaSel = antes.rec; _lancctbUltimasAgenciasComprov = antes.ags;
    }
    rel.linha('<b>' + t.nome + ': ' + salvos + ' salvo(s)' + (jaTinha ? ', ' + jaTinha + ' já estavam no site' : '') + (problemas ? ', ' + problemas + ' com problema' : '') + '</b>');
    return { ok: !problemas && !outros.length && !semArquivo.length, msg: salvos + ' salvo(s), ' + jaTinha + ' já no site' + (problemas ? ', ' + problemas + ' com problema (ver relatório)' : '') + (semArquivo.length ? '; ' + semArquivo.join('; ') : '') };
  }

  // ───────── fluxo e aplicações: um arquivo por vez na janela de sempre ─────────
  const aberta = id => { const m = document.getElementById(id); return !!m && m.classList.contains('open'); };
  function porArquivo(input, file) {
    const dt = new DataTransfer(); dt.items.add(file);
    document.getElementById(input).files = dt.files;
  }
  // cartão no canto enquanto a pessoa confere; devolve 'fechou' (importou ou cancelou) ou 'parar'
  function esperarFechar(modal, texto) {
    return new Promise(resolve => {
      const c = document.createElement('div');
      c.style.cssText = 'position:fixed;left:14px;bottom:14px;z-index:99998;max-width:340px;background:var(--white);color:var(--ink);border:2px solid var(--teal);border-radius:10px;padding:10px 12px;font-size:12.5px;box-shadow:0 8px 24px rgba(0,0,0,.35)';
      c.innerHTML = texto + '<div style="margin-top:8px"><button type="button" class="btn bo bsm">Parar por aqui</button></div>';
      document.body.appendChild(c);
      const fim = v => { clearInterval(t); c.remove(); resolve(v); };
      const t = setInterval(() => { const m = document.getElementById(modal); if (!m || !m.classList.contains('open') && m.style.display !== 'block') fim('fechou'); }, 600);
      c.querySelector('button').onclick = () => { closeModal(modal); fim('parar'); };
    });
  }
  // Rotina automática (12/12/2026): aperta o "Importar" da janela e a fecha sozinha — nada de ficar esperando clique.
  const espera = ms => new Promise(r => setTimeout(r, ms));
  async function esperarBotao(modal, achar, ms) {
    const fim = Date.now() + ms;
    while (Date.now() < fim) { const m = document.getElementById(modal); const b = m && achar(m); if (b) return b; await espera(400); }
    return null;
  }
  async function esperarSumir(modal, ms) {
    const fim = Date.now() + ms;
    while (Date.now() < fim) { if (!aberta(modal)) return true; await espera(400); }
    return false;
  }
  async function fluxo(eid, mes, itens) {
    const { meus, semArquivo } = await arquivosDaEmpresa('fluxo', mes, eid, itens);
    if (!meus.length) { toast('Fluxo de caixa: ' + (semArquivo.join('; ') || 'nenhum arquivo em ' + mmaa(mes)), 'err'); return; }
    // Rufato (fluxo no layout de lançamento contábil, um ou vários arquivos por banco — o Bradesco vem em 4, 5, 6… conforme o movimento do mês): rotina própria, sobe todos os arquivos da pasta (13/12/2026)
    if (typeof _flFluxoLancamento === 'function' && _flFluxoLancamento(eid) && typeof _flImportarFluxoRufatoArquivos === 'function') {
      const antes0 = _lancctbEidAtual; _lancctbEidAtual = eid;
      const probs = [], partes = [];
      try {
        const r = await _flImportarFluxoRufatoArquivos(eid, meus);
        r.porBanco.forEach(x => partes.push('Importado: ' + x));
        r.erros.forEach(x => probs.push(x));
        if (r.semBanco.length) probs.push('arquivo(s) sem banco reconhecido pelo nome: ' + r.semBanco.join('; '));
        let levadas = null;
        try { levadas = await _flAposImportarFluxo(); } catch (e) { probs.push('levar o fluxo ao Registro Contábil: ' + (e.message || e)); }
        if (levadas) partes.push('Levado ao Registro Contábil: ' + (levadas.criadas || 0) + ' linha(s)');
      } catch (e) { probs.push(e.message || String(e)); }
      if (semArquivo.length) probs.push(semArquivo.join('; '));
      if (window.AutomacaoTotal) await AutomacaoTotal.anotar('fluxo', { [mes]: { [eid]: { st: probs.length ? 'falha' : 'ok', msg: partes.concat(probs.map(x => '✗ ' + x)).join('\n'), tipo: probs.length ? 'leitura' : '' } } });
      else toast('Fluxo: ' + partes.concat(probs).join(' · '), probs.length ? 'err' : 'ok');
      if (antes0 && antes0 !== eid) setTimeout(() => { if (_lancctbEidAtual === eid) _lancctbEidAtual = antes0; }, 30000);
      return;
    }
    const [a, m] = mes.split('-').map(Number), prox = m === 12 ? (a + 1) + '-01-01' : a + '-' + String(m + 1).padStart(2, '0') + '-01';
    const contas = await contasDaEmpresa(eid), antes = _lancctbEidAtual, feitos = [], jaTinha = [], problemas = [];
    // conta uma vez só, ANTES de importar: com 2 arquivos no mês (ex.: Karater, pagamentos e recebimentos) o 1º não pode fazer o 2º parecer "já importado"
    const { count } = await _supaClient.from('fluxo_caixa_lancamentos').select('id', { count: 'exact', head: true }).eq('empresa_eid', eid).gte('data', mes + '-01').lt('data', prox);
    for (let i = 0; i < meus.length; i++) {
      const h = meus[i];
      _lancctbEidAtual = eid; _lancctbUltimasAgencias = contas; window._impSemBarra = true;
      try { await abrirLancctbFluxoImportModal(); } finally { window._impSemBarra = false; }
      porArquivo('lancctbFluxoImportArquivo', await h.getFile());
      const soMes = document.getElementById('lancctbFluxoImportSoMesAtual'); if (soMes) soMes.checked = mes === String(S.fechAtual());
      const sel = document.getElementById('lancctbFluxoImportConta'); if (sel) sel.value = contaDoArquivo(h.name, contas);
      if (/receb/.test(norm(h.name)) || (/receb/.test(norm(h.item)) && !/pag/.test(norm(h.item)))) { const tp = document.getElementById('lancctbFluxoImportTipo'); if (tp) tp.value = 'entrada'; }
      document.getElementById('lancctbFluxoImportStatus').insertAdjacentHTML('beforebegin', '<div style="margin-top:8px;padding:7px 10px;border:2px solid ' + (count ? '#d97706' : 'var(--border)') + ';border-radius:8px;font-size:12.5px"><b>' + E(h.name) + '</b><br>'
        + (mes !== String(S.fechAtual()) ? '⚠ O Fechamento atual no topo está em ' + mmaa(String(S.fechAtual())) + ', então a opção “só o mês” fica desligada: confira as datas.<br>' : '')
        + (count ? '⚠ Já há ' + count + ' lançamento(s) de fluxo desta empresa em ' + mmaa(mes) + '. Se este arquivo já foi importado, clique em Cancelar.' : 'Ainda não há fluxo desta empresa em ' + mmaa(mes) + '.') + '</div>');
      await _lancctbFluxoLerArquivo();
      // aperta Importar sozinho; não aperta se a soma não bate com o total do arquivo ou se o mês já tinha fluxo (evita lançar em dobro)
      const m = document.getElementById('mLancctbUpload'), nomeArq = h.name;
      const btn = await esperarBotao('mLancctbUpload', mm => [...mm.querySelectorAll('button.bp')].find(b => /Importar\s+\d+\s+lan/i.test(b.textContent)), 20000);
      const txt = m ? m.textContent : '';
      if (!btn) {
        // com o mapeamento de colunas salvo, o site importa SOZINHO e nenhum botão "Importar N" aparece (15/12/2026: falso "não reconhecido" no Fluxo da Super Troca):
        // confere no banco se as linhas deste arquivo entraram no mês antes de chamar de falha
        let dep = null; try { dep = await _supaClient.from('fluxo_caixa_lancamentos').select('id', { count: 'exact', head: true }).eq('empresa_eid', eid).eq('arquivo_origem', nomeArq).gte('data', mes + '-01').lt('data', prox); } catch (e) {}
        if (dep && !dep.error && (dep.count || 0) > 0) { if (count) jaTinha.push(nomeArq + ' (' + dep.count + ' lançamento(s) já no site em ' + mmaa(mes) + ')'); else feitos.push(nomeArq + ' — ' + dep.count + ' lançamento(s) (importado direto, com o mapeamento de colunas salvo)'); }
        else problemas.push(nomeArq + ': não foi reconhecido ou veio sem lançamentos');
        if (aberta('mLancctbUpload')) closeModal('mLancctbUpload');
      }
      else if (/diferen[cç]a|n[aã]o bate|n[aã]o bateu/i.test(txt)) { problemas.push(nomeArq + ': a soma lida não bate com o total do arquivo (não importei)'); closeModal('mLancctbUpload'); }
      else if (count) { jaTinha.push(nomeArq + ' (' + count + ' lançamento(s) já no site em ' + mmaa(mes) + ')'); closeModal('mLancctbUpload'); }
      else {
        const qtd = (btn.textContent.match(/\d+/) || [''])[0];
        btn.click();
        if (await esperarSumir('mLancctbUpload', 180000)) feitos.push(nomeArq + ' — ' + qtd + ' lançamento(s)');
        else { problemas.push(nomeArq + ': a importação não terminou (janela fechada pelo robô; confira)'); closeModal('mLancctbUpload'); }
      }
    }
    // empresa no modelo Fluxo (Fast Lube/Karater...): o fluxo vai direto para o Registro Contábil, mesmo quando o arquivo já estava no site (14/12/2026)
    let levadas = null;
    try {
      if (typeof _flContaRef === 'function' && typeof _flAposImportarFluxo === 'function' && contas.some(c => _flContaRef(eid, c.id))) {
        // 15/12/2026: não leva de novo o que já está no Registro Contábil — só quando sobrou linha do fluxo do mês sem ligação com o Registro
        const sobra = await _supaClient.from('fluxo_caixa_lancamentos').select('id', { count: 'exact', head: true }).eq('empresa_eid', eid).gte('data', mes + '-01').lt('data', prox).is('lancamento_extrato_id', null);
        if (feitos.length || sobra.error || (sobra.count || 0) > 0) { _lancctbEidAtual = eid; levadas = await _flAposImportarFluxo(); }
      }
    } catch (e) { problemas.push('levar o fluxo ao Registro Contábil: ' + (e.message || e)); }
    if (window.AutomacaoTotal) {
      const ok = !problemas.length, partes = feitos.map(x => 'Importado: ' + x).concat(levadas ? ['Levado ao Registro Contábil: ' + (levadas.criadas || 0) + ' linha(s)'] : []).concat(jaTinha.map(x => 'Já estava: ' + x), problemas.map(x => '✗ ' + x));
      await AutomacaoTotal.anotar('fluxo', { [mes]: { [eid]: { st: ok ? 'ok' : 'falha', msg: partes.join('\n'), tipo: ok ? '' : 'leitura' } } });
    }
    if (antes && antes !== eid) setTimeout(() => { if (_lancctbEidAtual === eid) _lancctbEidAtual = antes; }, 30000);
  }
  // qual aplicação cadastrada é a do arquivo: pelas palavras do tipo e do banco; só vale se UMA ganhar
  const PALAVRAS = ['aut mais', 'cdb-di', 'cdb di', 'cdb', 'plus', 'fidelidade', 'facil', 'rende facil', 'invest facil', 'fundo', 'caixinha', 'cofrinho', 'xp', 'agil', 'garantida', 'posicao', 'quadro', 'itau', 'bradesco', 'santander', 'banrisul', 'nubank', 'inter', 'brasil', 'sicoob', 'mercado pago', 'caixa'];
  function aplicacaoDoArquivo(nome, apps) {
    const base = n => norm(n).replace(/\bbb\b/g, 'brasil').replace(/rende facil/g, 'rende facil brasil').replace(/_?\d{4}[-.]\d{2}.*$/, '').replace(/\.\w+$/, '');
    const f = base(nome.replace(/^.*?-\s*\d+\s+-\s/, ''));
    const notas = apps.map(p => { const g = base(p.nome); return { p, n: PALAVRAS.filter(w => f.includes(w) && g.includes(w)).length - PALAVRAS.filter(w => f.includes(w) !== g.includes(w)).length * 0.4 }; })
      .filter(x => x.n > 0).sort((x, y) => y.n - x.n);
    return notas.length && (notas.length === 1 || notas[0].n > notas[1].n) ? notas[0].p : null;
  }
  async function aplic(eid, mes, itens) {
    const apps = Object.entries(getGanhos(eid) || {}).filter(([, g]) => g && g.nome).map(([pid, g]) => ({ pid, nome: g.nome }));
    // 15/12/2026 (dono, Super 2000): toda aplicação cadastrada em Ganhos / Rendimentos também é procurada na pasta, mesmo que a Visão geral não a peça
    // (o Aut Mais ficou parado em out/2026 porque só "Fundos" era pedido). Aplicação encerrada (g.encerradoEm antes do mês) não é exigida.
    itens = (itens || []).slice();
    apps.forEach(p => {
      const g = getGanhos(eid)[p.pid], enc = String(g.encerradoEm || '');
      if (/^\d{4}-\d{2}$/.test(enc) && enc < mes) return;
      if (_ganhoMoraTipo(g) || _isSimpleLayout(g)) return;
      if (!itens.some(i => norm(i.nome) === norm(p.nome))) itens.push({ nome: p.nome, meses: {}, formato: '' });
    });
    const { meus, semArquivo } = await arquivosDaEmpresa('aplic', mes, eid, itens);
    // aplicação com o mês JÁ preenchido em Ganhos / Rendimentos: não precisa reler para gerar o TXT (13/12/2026)
    const mkM = mes.slice(5) + '/' + mes.slice(0, 4);
    const jaPreenchidas = apps.filter(p => { const d = ((getGanhos(eid) || {})[p.pid].dados || {})[mkM]; return d && Object.keys(d).some(c => c !== 'saldoAnt' && c !== 'aliq'); });
    if (!meus.length) {
      if (jaPreenchidas.length && typeof gerarTxtGanhos === 'function') {
        let msg = 'Mês já estava preenchido em Ganhos / Rendimentos (' + jaPreenchidas.map(p => p.nome).join('; ') + ')', falha = false;
        try { const r = await gerarTxtGanhos(eid, { auto: true, mes }); if (r) { msg += '\n' + r.msg; falha = !r.ok; } } catch (e) { msg += '\n✗ TXT não gerado: ' + (e.message || e); falha = true; }
        if (window.AutomacaoTotal) await AutomacaoTotal.anotar('aplic', { [mes]: { [eid]: { st: falha ? 'falha' : 'ok', msg, tipo: falha ? 'leitura' : '' } } });
        return;
      }
      toast('Aplicações: ' + (semArquivo.join('; ') || 'nenhum arquivo em ' + mmaa(mes)), 'err'); return;
    }
    const semDono = [], feitosA = [], precisaDeVoce = [], saldos = [], pidsFeitos = new Set();
    window._ganhoAlertasAuto = [];
    // O banco manda o mesmo extrato em PDF e em Excel: lê o PDF primeiro; o Excel só entra se o PDF não deu certo (e não repete o que já deu)
    meus.sort((x, y) => (/\.pdf$/i.test(y.name) ? 1 : 0) - (/\.pdf$/i.test(x.name) ? 1 : 0));
    const falhaDoPid = new Map(), semSaldo = new Map(); // semSaldo: o arquivo lido não trouxe o saldo final — tenta o outro formato antes de avisar
    for (let i = 0; i < meus.length; i++) {
      // a aplicação cadastrada com o mesmo nome do documento pedido; senão, pelas palavras do nome do arquivo
      const h = meus[i], dona = apps.find(p => norm(p.nome) === norm(h.item)) || aplicacaoDoArquivo(h.name, apps);
      if (!dona) { semDono.push(h.name); continue; }
      if (pidsFeitos.has(dona.pid) && !semSaldo.has(dona.pid)) continue; // já lida por outro arquivo do mesmo mês (PDF ou Excel)
      abrirGanhoUploadIAModal(eid, dona.pid);
      porArquivo('ganhoUploadIAArquivo', await h.getFile());
      document.getElementById('ganhoUploadIAStatus').innerHTML = '<b>' + E(h.name) + '</b> → aplicação <b>' + E(dona.nome) + '</b>';
      _ganhoUploadIAExtrair(false);
      // aperta Salvar sozinho; se o site pedir uma escolha (continuar/fundo), não decide por você: fecha e avisa
      // Pode acontecer de 3 jeitos: (1) abre o botão Salvar (1ª vez do modelo); (2) o modelo já está salvo e o site lê e aplica SOZINHO, fechando a janela;
      // (3) pede uma escolha. O caso 2 é sucesso — antes era lido como "não consegui ler" (13/12/2026)
      const fim = Date.now() + 120000; let salvar = null, fechouSozinha = false;
      while (Date.now() < fim) {
        const mm = document.getElementById('mGanhoUploadIA');
        salvar = mm && (mm.querySelector('#ganhoUploadIABtnSalvar') || mm.querySelector('#ganhoUploadIABtnProd, #ganhoUploadIABtnEscolhaFundo'));
        if (salvar) break;
        if (!aberta('mGanhoUploadIA')) { fechouSozinha = true; break; }
        await espera(400);
      }
      const mkMes = mes.slice(5) + '/' + mes.slice(0, 4);
      const confere = () => { // o mês tem que ter ficado preenchido; e o saldo final calculado tem que fechar com o do extrato (sem o triângulo ⚠️)
        const g = (getGanhos(eid) || {})[dona.pid], d = g && g.dados && g.dados[mkMes];
        if (!d || !Object.keys(d).some(c => c !== 'saldoAnt' && c !== 'aliq')) return false;
        try {
          const c = calcSaldosGanho(g).confer[mkMes];
          if (c) semSaldo.delete(dona.pid);
          if (c && !c.ok) saldos.push(dona.nome + ': saldo final não bate (extrato R$ ' + _fmt(c.esperado) + ' × calculado R$ ' + _fmt(c.calculado) + ')');
          else if (!c) semSaldo.set(dona.pid, dona.nome + ': o extrato não trouxe o saldo final para conferir');
        } catch (e) { console.warn(e); }
        feitosA.push(h.name + ' → ' + dona.nome); pidsFeitos.add(dona.pid);
        (falhaDoPid.get(dona.pid) || []).forEach(m => { const ix = precisaDeVoce.indexOf(m); if (ix >= 0) precisaDeVoce.splice(ix, 1); }); return true;
      };
      if (fechouSozinha) {
        if (!confere()) { const m = h.name + ': a janela fechou mas o mês não ficou preenchido em ' + dona.nome; precisaDeVoce.push(m); falhaDoPid.set(dona.pid, (falhaDoPid.get(dona.pid) || []).concat(m)); }
      } else if (salvar && salvar.id === 'ganhoUploadIABtnSalvar') {
        salvar.click();
        if (await esperarSumir('mGanhoUploadIA', 60000)) { if (!confere()) precisaDeVoce.push(h.name + ': salvou mas o mês não ficou preenchido'); }
        else { precisaDeVoce.push(h.name + ': não terminou de salvar'); closeModal('mGanhoUploadIA'); }
      } else { const m = h.name + (salvar ? ': o site pede uma escolha (produto/fundo) — importe à mão em Ganhos / Rendimentos' : ': não consegui ler o arquivo'); precisaDeVoce.push(m); falhaDoPid.set(dona.pid, (falhaDoPid.get(dona.pid) || []).concat(m)); if (aberta('mGanhoUploadIA')) closeModal('mGanhoUploadIA'); }
    }
    semSaldo.forEach(m => saldos.push(m));
    // gera o TXT (rendimento, IRRF, IOF) na pasta padrão — só para empresa que já tem aplicações criadas em Ganhos / Rendimentos (o aviso de saldo não impede o TXT)
    let txtMsg = '';
    if ((pidsFeitos.size || jaPreenchidas.length) && typeof gerarTxtGanhos === 'function') { // o TXT sai sempre que importou; saldo que não bate só vira aviso na célula
      try { const r = await gerarTxtGanhos(eid, { auto: true, mes }); if (r) { if (r.ok) txtMsg = r.msg; else saldos.push(r.msg); } } catch (e) { saldos.push('TXT não gerado: ' + (e.message || e)); }
    }
    if (window.AutomacaoTotal && (feitosA.length || precisaDeVoce.length || semDono.length)) {
      const falhas = precisaDeVoce.concat(semDono.map(n => n + ': não achei a aplicação cadastrada que combine com o nome'), saldos.map(x => '⚠ ' + x), window._ganhoAlertasAuto.map(x => '⚠ ' + x));
      await AutomacaoTotal.anotar('aplic', { [mes]: { [eid]: { st: falhas.length ? 'falha' : 'ok', msg: feitosA.map(x => 'Importado: ' + x).concat(txtMsg ? [txtMsg] : [], falhas.map(x => (x.startsWith('⚠') ? '' : '✗ ') + x)).join('\n'), tipo: falhas.length ? 'leitura' : '' } } });
    }
  }

  // tipos = ids das linhas da Automação Total; comprovantes primeiro (rodam sozinhos), depois os que pedem conferência
  // pedidos = { id da linha: [documentos da Visão geral daquela tarefa] }
  async function rodar(tipos, eid, mes, pedidos) {
    if (!eid) { toast('Escolha a empresa no campo “Empresa” lá no topo.', 'err'); return; }
    const auto = ['comp_pag', 'comp_rec'].filter(t => tipos.includes(t));
    if (auto.length) {
      const emp = S.emps().find(e => String(e.eid) === String(eid));
      const rel = janela('Comprovantes — ' + eid + ' - ' + (emp ? emp.nome : '') + ' — ' + mmaa(mes));
      for (const t of auto) {
        let r;
        try { r = await comprovantes(t, String(eid), mes, rel, pedidos[t]); }
        catch (e) { console.error(e); rel.linha('✗ <b>' + TIPOS[t].nome + ':</b> ' + E(e.message || e)); r = { ok: false, msg: String(e.message || e), tipo: 'nao_achou' }; }
        if (window.AutomacaoTotal) await AutomacaoTotal.anotar(t, { [mes]: { [eid]: { st: r.pulada ? 'pulada' : r.ok ? 'ok' : 'falha', msg: r.msg, tipo: r.tipo || '' } } });
      }
      rel.linha('<b>Terminou.</b>');
    }
    for (const [t, f] of [['fluxo', fluxo], ['aplic', aplic]]) {
      if (!tipos.includes(t)) continue;
      try { await f(String(eid), mes, pedidos[t]); } catch (e) { console.error(e); toast(TIPOS[t].nome + ': ' + (e.message || e), 'err'); }
      if (window.AutomacaoTotal) AutomacaoTotal.atualizar();
    }
  }

  root.AutoImportar = { rodar, TIPOS, _arquivos: arquivosDaEmpresa, _contaDoArquivo: contaDoArquivo, _aplicacaoDoArquivo: aplicacaoDoArquivo, _porConta: arquivosPorConta };
})(window);
