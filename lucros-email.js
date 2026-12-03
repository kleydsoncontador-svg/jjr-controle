/* Lucros / Dividendos — botão do Outlook por empresa (pedido do usuário 03/12/2026): abre o e-mail para o cliente
   explicando crédito, pagamentos, saldo a pagar ou excesso, pró-labore e tributação. Nunca envia sozinho. */
(function (root) {
  const r2 = v => Math.round(v * 100) / 100;
  const BRL = v => lucFmtBRL(Math.abs(v) < 0.005 ? 0 : v);
  const ICONE = '<img src="assets/outlook.png" alt="Outlook" width="20" height="20" style="display:block">';
  // só habilita com a bandeirinha marcada (no mês; no Anual, em algum mês)
  function botao(eid, mes) {
    const ano = lucCurrentAno || '2026';
    if (mes ? !lucEmpMesConcluido(eid, ano, mes) : !meses(eid, ano, '').length) return '<button type="button" disabled onclick="event.stopPropagation()" title="Marque a bandeirinha do mês para liberar o e-mail" style="background:none;border:0;padding:0;line-height:0;flex-shrink:0;opacity:.25;filter:grayscale(1);cursor:not-allowed">' + ICONE + '</button>';
    return '<button type="button" onclick="event.stopPropagation();LucEmail.enviar(\'' + eid + '\',\'' + (mes || '') + '\')" title="Abrir no Outlook o e-mail de lucros para o cliente" style="background:none;border:0;padding:0;cursor:pointer;line-height:0;flex-shrink:0">' + ICONE + '</button>';
  }
  // meses somados: só os concluídos (bandeirinha) até o mês clicado
  function meses(eid, ano, ate) {
    const l = [];
    for (let m = 1; m <= (ate ? +ate : 12); m++) { const s = String(m).padStart(2, '0'); if (lucEmpMesConcluido(eid, ano, s)) l.push(s); }
    return l;
  }
  async function prolabore(eid, ano, ms) {
    try {
      const { data, error } = await _supaClient.from('folha_liquidos').select('nome,cpf,valor,competencia').eq('empresa_eid', String(eid)).eq('categoria', 'CONTRIBUTOR').in('competencia', ms.map(m => ano + '-' + m));
      return error ? null : data;
    } catch (e) { return null; }
  }
  const dig = s => String(s || '').replace(/\D/g, '');
  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().trim();

  function texto(eid, ano, ms, pl, e, dest) {
    const nomeMes = m => LUC_MESES_FULL[+m - 1];
    const periodo = ms.length === 1 ? nomeMes(ms[0]) + '/' + ano : nomeMes(ms[0]) + ' a ' + nomeMes(ms[ms.length - 1]) + '/' + ano;
    const T = { ini: 0, cred: 0, pag: 0 }; let lucro = 0; const blocos = []; let excesso = false, temPL = false;
    ms.forEach(m => { lucro += lucTopGetMes('lpm', ano, eid, m); });
    lucSocGet(eid).forEach(s => {
      const ini = r2(lucCalcSaldoAnt(eid, ano, ms[0], s.id)); let cred = 0, pag = 0;
      ms.forEach(m => { cred += lucCreditoParaExcel(eid, ano, m, s.id); pag += parseFloat(lucGetMesRow(eid, ano, m, s.id).baixas) || 0; });
      const grav = (S.g('luc_prolabore_' + ano + '_' + eid) || {})[s.id] || {};
      cred = r2(cred); pag = r2(pag); const fim = r2(ini + cred - pag);
      if (!ini && !cred && !pag && !grav[ms[0]] && !(pl || []).length && !Object.keys(grav).length) return;
      T.ini += ini; T.cred += cred; T.pag += pag;
      const doc = dig(s.doc);
      // mês a mês: vale o gravado na tela Pró-labore; sem ele, a aba Folha
      const vpl = r2(ms.reduce((tot, m) => tot + (grav[m] !== undefined ? Number(grav[m]) || 0 : (pl || []).filter(x => x.competencia === ano + '-' + m && ((doc && dig(x.cpf) === doc) || norm(x.nome) === norm(s.nome))).reduce((a, x) => a + (Number(x.valor) || 0), 0)), 0));
      const b = [s.nome, ...(ini ? ['  Saldo anterior: ' + BRL(ini)] : []), '  Lucro creditado a você: ' + BRL(cred), '  Pagamentos identificados nas saídas bancárias (compensados): ' + BRL(pag)];
      if (fim > 0.005) b.push('  SALDO A PAGAR a você: ' + BRL(fim));
      else if (fim < -0.005) { excesso = true; b.push('  ATENÇÃO - PAGO A MAIOR que o creditado: ' + BRL(-fim)); }
      else b.push(cred || ini || pag ? '  Sem saldo: tudo o que foi creditado já foi pago.' : '  Não houve crédito nem pagamento de lucros no período.');
      if (vpl) { temPL = true; b.push('  Pró-labore líquido do período (folha): ' + BRL(vpl) + (pag ? '. Sempre que possível, já descontamos esse valor dos pagamentos antes de considerar o restante como lucro.' : '. É a sua remuneração pelo trabalho e não entra como distribuição de lucros.')); }
      blocos.push(b.join('\r\n'), '');
    });
    const dif = r2(lucro - T.cred), fim = r2(T.ini + T.cred - T.pag);
    const disp = r2(lucCalcSaldo(ano, eid, ms[ms.length - 1])); // Saldo de Lucro/Prejuízo (com acumulados)
    const L = [dest.saudacao, '', dest.bemEstar, '', 'Segue a posição dos lucros da empresa ' + e.nome + ' no período de ' + periodo + ', conforme a nossa contabilidade.', '',
      'RESUMO DA EMPRESA', '  Lucro/prejuízo apurado no período: ' + (lucro < 0 ? '- ' : '') + BRL(Math.abs(lucro)),
      '  Total creditado aos sócios: ' + BRL(T.cred), '  Total pago aos sócios: ' + BRL(T.pag),
      disp < -0.005 ? '  Saldo de lucros/prejuízos (com períodos anteriores): negativo em ' + BRL(-disp) + '. Hoje não há lucro disponível para distribuir.' : '  Saldo de lucros disponível: ' + BRL(disp),
      dif > 0.005 ? (disp < -0.005 ? '  Resultado do período ainda não creditado: ' : '  Saldo positivo, a favor (lucro ainda não creditado): ') + BRL(dif) : dif < -0.005 ? '  Saldo negativo, estourado (creditado acima do lucro): ' + BRL(-dif) : '  Todo o lucro apurado foi creditado.',
      fim >= 0 ? '  Saldo total a pagar aos sócios: ' + BRL(fim) : '  Total pago acima do creditado: ' + BRL(-fim), '',
      'POR SÓCIO', ...blocos,
      'COMO LER',
      '- Creditado é o lucro que registramos como distribuído ao sócio, ou seja, um valor que a empresa passa a dever a ele.',
      '- Pagamentos são as saídas bancárias que identificamos para o sócio; eles abatem (compensam) o valor creditado.',
      '- Saldo a pagar é o que ainda pode ser transferido ao sócio.',
      '- Pago a maior é o que saiu da empresa além do que foi creditado.'];
    if (excesso || dif < -0.005) L.push('', 'ATENÇÃO COM A DIFERENÇA',
      'A isenção do art. 10 da Lei 9.249/1995 alcança lucros e dividendos calculados sobre resultados apurados pela empresa. O que for pago ou creditado sem lucro que o suporte não deve ser tratado automaticamente como lucro isento: é preciso definir a natureza do valor, e pode haver tributação.',
      'Antes de concluir, verificamos se há lucros ou reservas de períodos anteriores que cubram a diferença. Se não houver, avaliamos com você o ajuste (por exemplo, devolução à empresa) ou o tratamento tributário cabível.');
    if (!temPL) L.push('', 'Quando há pró-labore na folha, sempre que possível descontamos o valor do mês dos pagamentos feitos ao sócio antes de considerar o restante como lucro.');
    L.push('', 'IMPOSTO DE RENDA SOBRE LUCROS (regras a partir de 2026)',
      '- Regra geral: os lucros apurados pela empresa seguem sem retenção para a pessoa física residente no Brasil, observadas as exceções abaixo (art. 10 da Lei 9.249/1995, com a redação da Lei 15.270/2025).',
      '- Retenção mensal: quando a mesma empresa paga ou credita à mesma pessoa física mais de R$ 50.000,00 no mesmo mês, há retenção de 10% sobre o TOTAL do mês, e não só sobre o que passar de R$ 50.000,00, sem deduções. Vários pagamentos no mês são somados (art. 6º-A da Lei 9.250/1995).',
      '- Lucros apurados até 2025: ficam fora dessa retenção se a distribuição foi aprovada até 31/12/2025 e o pagamento seguir o que foi aprovado.',
      '- Imposto mínimo anual: quem tiver rendimentos acima de R$ 600.000,00 no ano pode ter imposto complementar na declaração, a partir do exercício de 2027 (art. 16-A da Lei 9.250/1995).');
    if (root.LucImp && ms.some(m => LucImp.bloqueado(eid, ano, m))) L.push('', 'IMPORTANTE: a distribuição de lucros desta empresa está pausada por pendência em dívida ativa. Não faça novas retiradas a título de lucro até a regularização.');
    L.push('', 'Se algum pagamento não foi lucro (reembolso, empréstimo ou outra natureza), ou se faltar alguma saída, nos informe para ajustarmos.', '', 'Ficamos à disposição.');
    return { assunto: 'JJR - Lucros e dividendos - ' + e.nome + ' - ' + periodo, corpo: L.join('\r\n') };
  }

  async function enviar(eid, mes) {
    const e = (S.emps() || []).find(x => String(x.eid) === String(eid)); if (!e) return;
    const ano = lucCurrentAno || '2026', ms = meses(eid, ano, mes);
    if (!ms.length) { toast('Nenhum mês concluído em ' + ano + '. Marque a bandeirinha dos meses que devem entrar no e-mail.', 'err'); return; }
    if (!lucSocGet(eid).length) { toast('Nenhum sócio cadastrado no Percentual de Participação.', 'err'); return; }
    const dest = _destinatariosEmpresa(e);
    if (!dest.para.length) { toast('Nenhum e-mail liberado no cadastro desta empresa.', 'err'); return; }
    const m = texto(eid, ano, ms, await prolabore(eid, ano, ms), e, dest), cc = [...dest.cc, 'atendimento@jjrcontabil.com.br'];
    const curto = 'mailto:' + dest.para.join(';') + '?cc=' + encodeURIComponent(cc.join(';')) + '&subject=' + encodeURIComponent(m.assunto);
    const url = curto + '&body=' + encodeURIComponent(m.corpo);
    if (url.length <= 1900) { window.open(url, '_self'); return; }
    navigator.clipboard.writeText(m.corpo)
      .then(() => { window.open(curto, '_self'); toast('Outlook aberto. Clique no corpo do e-mail e aperte Ctrl+V para colar o texto.', 'ok'); })
      .catch(() => { if (prompt('Copie o texto abaixo (Ctrl+C) e clique em OK para abrir o Outlook:', m.corpo) !== null) window.open(curto, '_self'); });
  }
  root.LucEmail = { botao, enviar, texto };
})(window);
