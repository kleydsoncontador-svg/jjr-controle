// Pontos de Atenção > Lançamentos em Alerta: "Solicitar documentos não enviados" (pedido do dono, 10/12/2026).
// Monta um e-mail com os extratos das contas que aparecem no histórico/respostas e ainda não são enviados,
// com os lançamentos escolhidos como exemplo e a justificativa técnica. Não grava nada no banco.
(function (root) {
  // instituições que podem aparecer no histórico do banco ou na resposta do cliente
  const BANCOS = [
    ['PagBank', /\bpag ?bank\b|\bpag ?seguro\b/], ['Mercado Pago', /\bmercado ?pago\b/], ['Itaú', /\bitau\b/], ['Bradesco', /\bbradesco\b/],
    ['Santander', /\bsantander\b/], ['Banco do Brasil', /\bbanco do brasil\b/], ['Caixa Econômica', /\bcaixa economica\b|\bbanco caixa\b|\bcef\b/],
    ['Inter', /\bbanco inter\b/], ['Nubank', /\bnu ?bank\b|\bnu pagamentos\b/], ['C6 Bank', /\bc6\b/], ['Sicoob', /\bsicoob\b/], ['Sicredi', /\bsicredi\b/],
    ['Safra', /\bsafra\b/], ['BTG Pactual', /\bbtg\b/], ['Stone', /\bstone\b/], ['Cora', /\bbanco cora\b|\bcora scd\b|\bcora\b(?= ?(-|>|→))/],
    ['PicPay', /\bpicpay\b/], ['InfinitePay', /\binfinite ?pay\b|\bcloudwalk\b/], ['Asaas', /\basaas\b/], ['SumUp', /\bsum ?up\b/]
  ];
  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

  const bancosDo = texto => { const n = norm(texto); return BANCOS.filter(([, re]) => re.test(n)).map(([nome]) => nome); };

  function dadosLinha(a) {
    const p = _paParseAuto(a) || {}, r = a.resp || {};
    const texto = [_paHistBanco(a), r.tipo, r.nome, a.alerta].join(' ');
    return { data: a.data_br || p.data || '', iso: _paDataIso(a), valor: a.valor_br || p.valor || '', tipo: a.tipo || 'lançamento', hist: _paHistBanco(a), resp: r.tipo || '', bancos: bancosDo(texto) };
  }

  // "de agosto a novembro de 2026" a partir do primeiro lançamento escolhido até o fechamento atual
  function periodo(linhas, ate) {
    const isos = linhas.map(l => l.iso).filter(Boolean).sort();
    if (!isos.length) return '';
    const de = isos[0].slice(0, 7);
    let fim = isos[isos.length - 1].slice(0, 7);
    if (ate && ate > fim) fim = ate;
    const nome = m => MESES[+m.slice(5) - 1], ano = m => m.slice(0, 4);
    if (de === fim) return 'de ' + nome(de) + ' de ' + ano(de);
    return 'de ' + nome(de) + (ano(de) !== ano(fim) ? ' de ' + ano(de) : '') + ' a ' + nome(fim) + ' de ' + ano(fim);
  }

  // texto sem "-" no começo das linhas e sem travessão: o Outlook trocava a fonte do e-mail
  const linhaTxt = l => '» ' + l.data + ', R$ ' + l.valor + ' (' + l.tipo + ')' + (l.hist ? ': ' + l.hist : '');
  const DOC_PADRAO = 'nota fiscal, contrato ou outro documento hábil';

  // pedido que é de conta corrente (extrato): aí vale oferecer a automação
  const ehConta = t => /extrato|conta corrente|\bc\/c\b/i.test(String(t || ''));
  // 10/12/2026 (pedido do dono): o cliente pode informar agência e conta para habilitarmos a captação automática (Mister Contador)
  function textoAutomacao(bancos) {
    return 'Opção de automação: para não precisar enviar os extratos manualmente todo mês, informe a agência e a conta corrente com dígito. Com esses dados, habilitamos a captação automática pelo Mister Contador (https://mistercontador.com.br/), via Open Finance, com autorização do Banco Central do Brasil. É uma cortesia da JJR, sem custo adicional, e o sistema apenas consulta as entradas e saídas, sem movimentar valores. Na sequência, enviamos um link personalizado para a sua autorização.\n\n'
      + (bancos.length ? bancos.map(b => '» ' + b + ': agência ______  conta corrente com dígito ______________').join('\n') : '» Banco: ______  agência ______  conta corrente com dígito ______________') + '\n\n';
  }

  // o.contas = extratos/outros documentos a pedir; o.linhas = lançamentos escolhidos (com .doc quando se pede um documento para ele)
  function montarTexto(o) {
    const temContas = o.contas.length > 0;
    // sem conta a cobrar, todo lançamento escolhido precisa de um documento
    const comDoc = o.linhas.filter(l => l.doc || !temContas).map(l => Object.assign({}, l, { doc: l.doc || DOC_PADRAO }));
    const exemplos = temContas ? o.linhas.filter(l => !l.doc) : [];
    const base = o.respondeu ? 'Ao analisarmos as respostas dadas sobre as pendências' : 'Ao analisarmos a movimentação da ' + o.empresa;
    const achado = temContas
      ? 'observamos transferências que indicam a existência de contas cujos extratos ainda não recebemos' + (comDoc.length ? ', além de lançamentos sem o documento comprobatório' : '')
      : 'observamos que ainda não recebemos os documentos que comprovam alguns lançamentos';
    let t = o.saudacao + '\n\n' + o.bemEstar + '\n\n'
      + base + ', ' + achado + '. Por gentileza, para concluirmos as conciliações com segurança, solicitamos o envio de:\n\n';
    if (temContas) t += o.contas.map(d => '» ' + d).join('\n\n') + '\n\n';
    if (comDoc.length) t += (temContas ? 'Documentos que comprovam os lançamentos abaixo:\n\n' : '') + comDoc.map(l => linhaTxt(l) + '\nDocumento solicitado: ' + l.doc).join('\n\n') + '\n\n';
    if (exemplos.length) t += 'Alguns lançamentos que indicam essa movimentação:\n\n' + exemplos.map(linhaTxt).join('\n') + '\n\n';
    t += 'Por que esses documentos são necessários: a escrituração contábil deve registrar todas as operações da empresa com base em documentação hábil, como extratos, notas fiscais, contratos e recibos (ITG 2000 (R1), itens 5, 14, 26 e 27, do Conselho Federal de Contabilidade), e o Código Civil determina que ela acompanhe a respectiva documentação (art. 1.179). Sem esses documentos, os saldos ficam incompletos e receitas ou despesas podem deixar de ser registradas ou ser registradas em duplicidade.\n\n'
      + 'Reflexos tributários, em qualquer regime: valores creditados em conta cuja origem não seja comprovada com documentação hábil, quando houver intimação, são considerados omissão de receita (Lei 9.430/1996, art. 42), com cobrança dos tributos, juros e multa de ofício de 75% (art. 44). A escrituração que não permita identificar a movimentação bancária também pode levar ao arbitramento do lucro (Lei 8.981/1995, art. 47, II) e, no Simples Nacional, à exclusão do regime (Lei Complementar 123/2006, art. 29, VIII). Já os pagamentos sem comprovação podem ser questionados pela fiscalização.\n\n'
      + 'Os arquivos podem ser enviados em PDF e, no caso de extratos, se possível, também em OFX ou Excel.' + (temContas ? ' Caso alguma dessas contas não pertença à empresa, já tenha sido encerrada ou seja de uso pessoal, por gentileza nos informe.' : '') + '\n\n'
      + (o.automacao ? textoAutomacao(o.bancos || []) : '')
      + 'Agradecemos a atenção e ficamos à disposição.';
    return t;
  }

  // bancos que já têm extrato importado (esses não são cobrados)
  async function bancosComExtrato(eid) {
    const tem = [];
    try {
      const { data: ags } = await _supaClient.from('agencias_bancarias').select('id,banco_nome').eq('empresa_eid', String(eid)).eq('ativo', true);
      for (const ag of ags || []) {
        const { data } = await _supaClient.from('lancamentos_extrato').select('id').eq('conta_bancaria_id', ag.id).limit(1);
        if (data && data.length) tem.push(...bancosDo(ag.banco_nome));
      }
    } catch (e) { console.warn('bancos com extrato', e); return null; }
    return tem;
  }

  const fechAteh = () => { try { const f = S.fechAtual(); return /^\d{4}-\d{2}$/.test(f) ? f : ''; } catch (e) { return ''; } };

  async function abrir(eid) {
    paFlushAlertasTela(eid);
    const emp = S.emps().find(e => String(e.eid) === String(eid));
    if (!emp) { toast('Empresa não encontrada', 'err'); return; }
    let alertas = S.g('alertas_' + eid) || [];
    if (!Array.isArray(alertas)) { try { alertas = JSON.parse(alertas); } catch (e) { alertas = []; } }
    const marcadas = new Set([...document.querySelectorAll('#alerta-container-' + eid + ' input.pa-sel:checked')].map(c => Number(c.dataset.i)));
    const linhas = alertas.map((a, i) => Object.assign({ i }, dadosLinha(a))).filter(l => l.data && l.valor).sort((x, y) => (x.iso || '').localeCompare(y.iso || ''));

    const comExtrato = await bancosComExtrato(eid);
    const citados = [...new Set(linhas.flatMap(l => l.bancos))];
    const faltam = citados.filter(b => !(comExtrato || []).includes(b));
    // sem seleção na tabela: sugere os lançamentos que citam alguma conta que falta
    const escolhidas = new Set(marcadas.size ? [...marcadas] : linhas.filter(l => l.bancos.some(b => faltam.includes(b))).map(l => l.i));

    let el = document.getElementById('mPaDocs');
    if (!el) { el = document.createElement('div'); el.className = 'mb'; el.id = 'mPaDocs'; el.innerHTML = '<div class="modal" style="max-width:900px;width:96%;max-height:92vh;overflow:auto"></div>'; document.body.appendChild(el); }
    const m = el.firstChild;
    m.innerHTML = '<div class="mt" style="display:flex;justify-content:space-between;align-items:center"><span>📂 Solicitar documentos não enviados</span><button type="button" data-a="fechar" style="background:none;border:none;font-size:18px;cursor:pointer;color:var(--slate)">✕</button></div>'
      + '<div style="font-size:12.5px;margin-bottom:6px"><b>Contas encontradas no histórico e nas respostas</b> <span style="color:var(--slate)">(marque as que devem ser cobradas)</span></div>'
      + '<div style="display:flex;gap:14px;flex-wrap:wrap;margin-bottom:6px;font-size:13px">' + (citados.length ? citados.map(b => '<label style="display:flex;gap:5px;align-items:center"><input type="checkbox" data-banco="' + E(b) + '"' + (faltam.includes(b) ? ' checked' : '') + '>' + E(b) + (faltam.includes(b) ? '' : ' <span style="color:var(--slate)">(já recebemos)</span>') + '</label>').join('') : '<span style="color:var(--slate)">Nenhuma identificada. Escreva abaixo.</span>') + '</div>'
      + (comExtrato === null ? '<div style="color:var(--red);font-size:12px;margin-bottom:6px">Não consegui conferir quais contas já têm extrato. Confira as marcações antes de enviar.</div>' : '')
      + '<input class="fi" data-outros placeholder="Outros documentos (separe com ponto e vírgula)" style="width:100%;margin-bottom:6px">'
      + '<label style="display:flex;gap:6px;align-items:center;font-size:12.5px;margin-bottom:10px"><input type="checkbox" data-auto>Oferecer a automação do extrato (o cliente informa agência e conta) <span style="color:var(--slate)">marca sozinho quando o pedido é de conta corrente</span></label>'
      + '<datalist id="paDocTipos">' +  ['Extrato da conta corrente', 'Nota fiscal', 'Contrato', 'Nota fiscal e contrato', 'Recibo', 'Boleto ou fatura', 'Comprovante de pagamento', 'Contrato de empréstimo ou mútuo', 'Contrato social ou alteração (aporte de capital)'].map(d => '<option value="' + d + '">').join('') + '</datalist>'
      + '<details open style="margin-bottom:10px"><summary style="cursor:pointer;font-size:12.5px;font-weight:700">Lançamentos citados no e-mail (<span data-n></span>) <span style="font-weight:400;color:var(--slate)">para pedir nota, contrato etc., escreva ou escolha ao lado</span></summary><div style="max-height:210px;overflow:auto;border:1px solid var(--border);border-radius:6px;padding:6px;margin-top:4px">'
      + linhas.map(l => '<div style="display:flex;gap:6px;align-items:center;font-size:12px;padding:2px 0;flex-wrap:wrap"><label style="display:flex;gap:6px;flex:1 1 320px"><input type="checkbox" data-linha="' + l.i + '"' + (escolhidas.has(l.i) ? ' checked' : '') + '><span>' + E(l.data + ' · R$ ' + l.valor + ' · ' + l.tipo + (l.hist ? ' · ' + l.hist : '')) + (l.resp ? ' <span style="color:var(--slate)">[' + E(l.resp) + ']</span>' : '') + '</span></label><input class="fi" list="paDocTipos" data-doc="' + l.i + '" placeholder="Documento a pedir" style="width:190px;padding:2px 6px;font-size:12px"></div>').join('')
      + '</div></details>'
      + '<div style="font-size:12.5px;font-weight:700;margin-bottom:3px">Mensagem <span style="font-weight:400;color:var(--slate)">(pode ajustar antes de enviar)</span></div>'
      + '<textarea class="fi" data-txt rows="16" style="width:100%;font-size:12.5px;line-height:1.45;font-family:inherit"></textarea>'
      + '<div class="ma"><button type="button" class="btn bp" data-a="email">📧 Abrir no Outlook</button><button type="button" class="btn bo" data-a="copiar">📋 Copiar mensagem</button><button type="button" class="btn bo" data-a="fechar">Fechar</button></div>';

    const dest = _destinatariosEmpresa(emp);
    let autoNaMao = false; // depois que o usuário mexe na caixinha, vale a escolha dele
    const atualizar = () => {
      const sel = new Set([...m.querySelectorAll('[data-linha]:checked')].map(c => Number(c.dataset.linha)));
      const usadas = linhas.filter(l => sel.has(l.i)).map(l => Object.assign({}, l, { doc: m.querySelector('[data-doc="' + l.i + '"]').value.trim() }));
      m.querySelector('[data-n]').textContent = usadas.length;
      const exemplos = usadas.filter(l => !l.doc);
      const per = periodo(exemplos.length ? exemplos : linhas, fechAteh());
      const contas = [...m.querySelectorAll('[data-banco]:checked')].map(c => 'Extrato completo da conta ' + c.dataset.banco + (per ? ', ' + per : ''))
        .concat(m.querySelector('[data-outros]').value.split(';').map(s => s.trim()).filter(Boolean));
      const bancos = [...m.querySelectorAll('[data-banco]:checked')].map(c => c.dataset.banco);
      const auto = m.querySelector('[data-auto]');
      if (!autoNaMao) auto.checked = bancos.length > 0 || ehConta(m.querySelector('[data-outros]').value) || usadas.some(l => ehConta(l.doc));
      m.querySelector('[data-txt]').value = montarTexto({ saudacao: dest.saudacao, bemEstar: dest.bemEstar, empresa: emp.nome, contas, linhas: usadas, respondeu: alertas.some(a => a.resp), automacao: auto.checked, bancos });
    };
    m.onchange = ev => {
      if (ev.target.matches('[data-txt]')) return;
      if (ev.target.matches('[data-auto]')) autoNaMao = true;
      // escreveu o documento: o lançamento já entra no e-mail
      if (ev.target.matches('[data-doc]') && ev.target.value.trim()) m.querySelector('[data-linha="' + ev.target.dataset.doc + '"]').checked = true;
      atualizar();
    };
    m.onclick = async ev => {
      const bt = ev.target.closest('[data-a]'); if (!bt) return;
      const texto = m.querySelector('[data-txt]').value;
      if (bt.dataset.a === 'fechar') closeModal('mPaDocs');
      else if (bt.dataset.a === 'copiar') {
        try { await navigator.clipboard.writeText(texto); } catch (e) { m.querySelector('[data-txt]').select(); document.execCommand('copy'); }
        toast('Mensagem copiada ✓ — cole no e-mail (Ctrl+V).', 'ok');
      } else if (bt.dataset.a === 'email') {
        if (!dest.para.length) { toast(dest.excluidos ? 'Todos os e-mails desta empresa estão marcados como "Não enviar".' : 'Nenhum e-mail cadastrado para esta empresa. Use "Copiar mensagem".', 'err'); return; }
        const cc = [...dest.cc, 'atendimento@jjrcontabil.com.br'], assunto = 'Solicitação de Documentos - ' + emp.nome;
        const url = 'mailto:' + dest.para.join(';') + '?cc=' + encodeURIComponent(cc.join(';')) + '&subject=' + encodeURIComponent(assunto) + '&body=' + encodeURIComponent(texto.replace(/\r?\n/g, '\r\n'));
        // o Windows não abre endereços muito longos: aí gera o arquivo de e-mail (.eml), como na cobrança com anexos
        if (url.length <= 2000) { window.open(url, '_self'); return; }
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([CobEmail._montarEml({ para: dest.para, cc, assunto, corpo: texto, anexos: [] })], { type: 'message/rfc822' }));
        a.download = ('E-mail - ' + assunto).replace(/[\\/:*?"<>|]+/g, ' ').trim() + '.eml';
        document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
        toast('E-mail gerado ✓ — abra o arquivo baixado: o Outlook mostra a mensagem pronta para enviar.', 'ok');
      }
    };
    atualizar();
    openModal('mPaDocs');
  }

  root.PaDocumentos = { abrir, _montarTexto: montarTexto, _periodo: periodo, _bancosDo: bancosDo };
})(window);
