/* Lucros / Dividendos > Informe de Rendimentos (pedido do dono 14/12/2026).
   Gera o "Comprovante de Rendimentos Pagos e de Imposto sobre a Renda Retido na Fonte" (modelo aprovado pela IN RFB nº 2.060/2021, igual ao PDF da Peixoto)
   de um sócio, de uma data até outra (o ano pode não ter acabado). Puxa do próprio site: pró-labore (bruto, INSS, IRRF) e lucros/dividendos creditados.
   Todos os campos podem ser ajustados à mão antes do PDF. O brasão colorido vem do arquivo brasao-republica.png (mesma pasta do site); sem o arquivo, sai só o texto. */
(function (root) {
  const MM = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'];
  const MN = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
  const num = v => { const n = parseFloat(String(v == null ? '' : v).replace(/\./g, '').replace(',', '.')); return isNaN(n) ? 0 : Math.round(n * 100) / 100; };
  const fmt = v => (Number(v) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const dig = s => String(s || '').replace(/\D/g, '');
  const mascCnpjCpf = s => { const d = dig(s); return d.length === 14 ? d.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5') : d.length === 11 ? d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4') : String(s || ''); };
  const ST = { eid: '', sid: '', de: '', ate: '', v: {}, nat: 'PRÓ-LABORE', resp: '', dataResp: '', inf: '' };
  let pedido = 0, brasaoImg;

  async function brasao() {
    if (brasaoImg !== undefined) return brasaoImg;
    try {
      const r = await fetch('brasao-republica.png?v=1'); if (!r.ok) throw 0;
      const b = await r.blob();
      brasaoImg = await new Promise(res => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = () => res(null); fr.readAsDataURL(b); });
    } catch (e) { brasaoImg = null; }
    return brasaoImg;
  }
  const emps = () => (typeof lucEmps === 'function' ? lucEmps() : S.emps()).filter(e => lucSocGet(e.eid).length);
  const ehSimples = e => /simples/i.test(String((e && (e.reg || e.tributacao)) || ''));
  const mesesDoPeriodo = ano => { const a = (ST.de || ano + '-01').slice(0, 7), b = (ST.ate || ano + '-12').slice(0, 7); return MM.map(m => ano + '-' + m).filter(x => x >= a && x <= b).map(x => x.slice(5)); };

  async function calcular(ano) {
    const eid = ST.eid, sid = ST.sid, e = S.emps().find(x => String(x.eid) === String(eid));
    try { await LucProlabore.carregar(ano); } catch (er) { /* sem a folha, usa só o que está gravado */ }
    let bruto = 0, inss = 0, irrf = 0, luc = 0;
    mesesDoPeriodo(ano).forEach(m => { bruto += LucProlabore.valor(ano, eid, sid, m) || 0; inss += LucProlabore.inss(ano, eid, sid, m) || 0; irrf += LucProlabore.irrf(ano, eid, sid, m) || 0; luc += (typeof lucCreditoParaExcel === 'function' ? lucCreditoParaExcel(eid, ano, m, sid) : 0) || 0; });
    const r2 = v => Math.round(v * 100) / 100, simples = ehSimples(e);
    ST.v = { q3_1: r2(bruto), q3_2: r2(inss), q3_3: 0, q3_4: 0, q3_5: r2(irrf), q4_5: simples ? 0 : r2(luc), q4_6: simples ? r2(luc) : 0, q4_9: 0, q5_1: 0, q5_2: 0, q5_3: 0 };
  }

  async function render(el) {
    const ano = (typeof lucCurrentAno !== 'undefined' && lucCurrentAno) || '2026', n = ++pedido;
    const lista = emps();
    if (!ST.eid || !lista.some(e => String(e.eid) === String(ST.eid))) { const g = (typeof _empresaGlobal !== 'undefined' && _empresaGlobal) ? lista.find(e => String(e.eid) === String(_empresaGlobal)) : null; ST.eid = String((g || lista[0] || {}).eid || ''); ST.sid = ''; ST.v = {}; }
    const socios = ST.eid ? lucSocGet(ST.eid) : [];
    if (!ST.sid || !socios.some(s => s.id === ST.sid)) { ST.sid = (socios[0] || {}).id || ''; ST.v = {}; }
    if (!ST.de || ST.de.slice(0, 4) !== ano) { ST.de = ano + '-01'; ST.ate = ''; ST.v = {}; }
    if (!ST.ate || ST.ate.slice(0, 4) !== ano) { const f = String((typeof S.fechAtual === 'function' && S.fechAtual()) || ''); ST.ate = f.slice(0, 4) === ano ? f : ano + '-12'; ST.v = {}; }
    if (!Object.keys(ST.v).length && ST.eid && ST.sid) { el.innerHTML = '<div style="color:var(--slate);font-size:13px">Calculando…</div>'; await calcular(ano); if (n !== pedido) return; }
    const emp = S.emps().find(x => String(x.eid) === String(ST.eid)) || {}, soc = socios.find(s => s.id === ST.sid) || {};
    const campo = (k, rot, ro) => '<tr><td style="padding:4px 8px;font-size:12px">' + rot + '</td><td style="padding:4px 8px;width:150px"><input data-k="' + k + '" value="' + fmt(ST.v[k]) + '" style="width:100%;text-align:right;font-size:12px;padding:3px 6px"' + (ro ? ' disabled' : '') + '></td></tr>';
    const quadro = (t, linhas) => '<div style="font-weight:700;font-size:12px;margin:12px 0 4px;color:var(--teal)">' + t + '</div><table style="width:100%;border-collapse:collapse;border:1px solid var(--border)">' + linhas.join('') + '</table>';
    const aviso = '<div style="font-size:12px;color:var(--slate);border:1px solid var(--border);border-left:3px solid #d97706;border-radius:6px;padding:8px 10px;margin:10px 0">'
      + '<b>Confira antes de entregar.</b> Os valores vêm do pró-labore (bruto, INSS e IRRF) e dos lucros creditados ao sócio nos meses do período. Empresa do Simples Nacional leva o lucro no item 6 do quadro 4; as demais, no item 5. '
      + 'Desde 01/01/2026 (Lei 15.270/2025) pode haver retenção de IR sobre lucros e dividendos acima de R$ 50.000,00 por mês, de uma mesma empresa para a mesma pessoa; o lucro de resultado até 2025, aprovado até 31/12/2025, segue isento. Se houve retenção, informe no campo "Informações complementares".</div>';
    el.innerHTML = '<div style="color:var(--ink);max-width:980px">'
      + '<div style="font-weight:700;font-size:14px;color:var(--teal);margin-bottom:4px">Informe de Rendimentos / ' + ano + '</div>'
      + '<div style="font-size:12px;color:var(--slate);margin-bottom:10px">Comprovante de Rendimentos Pagos e de Imposto sobre a Renda Retido na Fonte (modelo da Receita, IN RFB nº 2.060/2021) de um sócio, do período que você escolher.</div>'
      + '<div style="display:flex;flex-wrap:wrap;gap:10px;align-items:end">'
      + '<label style="font-size:12px">Empresa (fonte pagadora)<br><select id="infEmp" style="min-width:300px;padding:4px">' + lista.map(e => '<option value="' + esc(e.eid) + '"' + (String(e.eid) === String(ST.eid) ? ' selected' : '') + '>' + esc(e.eid + ' - ' + e.nome) + '</option>').join('') + '</select></label>'
      + '<label style="font-size:12px">Sócio (beneficiário)<br><select id="infSoc" style="min-width:240px;padding:4px">' + socios.map(s => '<option value="' + esc(s.id) + '"' + (s.id === ST.sid ? ' selected' : '') + '>' + esc(s.nome) + '</option>').join('') + '</select></label>'
      + '<label style="font-size:12px">De<br><input id="infDe" type="month" value="' + ST.de + '" min="' + ano + '-01" max="' + ano + '-12" style="padding:3px"></label>'
      + '<label style="font-size:12px">Até<br><input id="infAte" type="month" value="' + ST.ate + '" min="' + ano + '-01" max="' + ano + '-12" style="padding:3px"></label>'
      + '<button class="btn bo bsm" id="infRecalc">Puxar de novo do site</button><button class="btn bp" id="infPdf">Gerar PDF</button></div>'
      + aviso
      + '<div style="font-size:12px;margin:6px 0"><b>Natureza do rendimento:</b> <input id="infNat" value="' + esc(ST.nat) + '" style="width:340px;padding:3px 6px;font-size:12px"> <span style="color:var(--slate)">(pró-labore de sócio costuma ser "rendimento do trabalho sem vínculo"; ajuste se o contador entender diferente)</span></div>'
      + quadro('3. Rendimentos Tributáveis, Deduções e Imposto sobre a Renda Retido na Fonte', [campo('q3_1', '1. Total dos rendimentos (inclusive férias)'), campo('q3_2', '2. Contribuição previdenciária oficial'), campo('q3_3', '3. Previdência complementar / Fapi'), campo('q3_4', '4. Pensão alimentícia'), campo('q3_5', '5. Imposto sobre a Renda Retido na Fonte (IRRF)')])
      + quadro('4. Rendimentos Isentos e Não Tributáveis', [campo('q4_5', '5. Lucros e dividendos, apurados a partir de 1996, pagos por pessoa jurídica (lucro real, presumido ou arbitrado)'), campo('q4_6', '6. Valores pagos ao titular ou sócio da microempresa ou EPP, exceto pró-labore, aluguéis ou serviços prestados (Simples)'), campo('q4_9', '9. Outros (especificar no quadro 7)')])
      + quadro('5. Rendimentos Sujeitos a Tributação Exclusiva (rendimento líquido)', [campo('q5_1', '1. 13º (décimo terceiro) salário'), campo('q5_2', '2. IRRF sobre 13º salário'), campo('q5_3', '3. Outros')])
      + '<div style="font-weight:700;font-size:12px;margin:12px 0 4px;color:var(--teal)">7. Informações Complementares</div><textarea id="infInf" rows="3" style="width:100%;font-size:12px;padding:4px">' + esc(ST.inf) + '</textarea>'
      + '<div style="display:flex;gap:10px;margin-top:10px;align-items:end"><label style="font-size:12px">8. Responsável pelas informações (nome)<br><input id="infResp" value="' + esc(ST.resp) + '" style="width:320px;padding:3px 6px"></label><label style="font-size:12px">Data<br><input id="infDataResp" type="date" value="' + esc(ST.dataResp || new Date().toISOString().slice(0, 10)) + '" style="padding:3px"></label></div>'
      + '<div style="font-size:11.5px;color:var(--slate);margin-top:8px">Beneficiário: ' + esc(soc.nome || '') + ' · CPF ' + esc(mascCnpjCpf(soc.doc)) + ' · Fonte pagadora: ' + esc(emp.nome || '') + ' · CNPJ ' + esc(mascCnpjCpf(emp.cnpj)) + '</div></div>';
    const q = id => el.querySelector('#' + id);
    q('infEmp').onchange = () => { ST.eid = q('infEmp').value; ST.sid = ''; ST.v = {}; render(el); };
    q('infSoc').onchange = () => { ST.sid = q('infSoc').value; ST.v = {}; render(el); };
    q('infDe').onchange = () => { ST.de = q('infDe').value; ST.v = {}; render(el); };
    q('infAte').onchange = () => { ST.ate = q('infAte').value; ST.v = {}; render(el); };
    q('infRecalc').onclick = () => { ST.v = {}; render(el); };
    el.querySelectorAll('input[data-k]').forEach(i => { i.onchange = () => { ST.v[i.dataset.k] = num(i.value); i.value = fmt(ST.v[i.dataset.k]); }; });
    q('infPdf').onclick = () => { ST.nat = q('infNat').value; ST.inf = q('infInf').value; ST.resp = q('infResp').value; ST.dataResp = q('infDataResp').value; pdf(ano).catch(e => toast('Não consegui gerar o PDF: ' + (e && e.message || e), 'err')); };
  }

  async function pdf(ano) {
    if (!window.jspdf) { toast('PDF indisponível.', 'err'); return; }
    const emp = S.emps().find(x => String(x.eid) === String(ST.eid)) || {}, soc = lucSocGet(ST.eid).find(s => s.id === ST.sid) || {}, v = ST.v;
    const doc = new jspdf.jsPDF({ unit: 'mm', format: 'a4' }), L = 12, W = 186, F = x => fmt(x);
    const img = await brasao();
    doc.setLineWidth(0.2);
    // cabeçalho (igual ao modelo): brasão + Ministério/Secretaria à esquerda, título à direita
    doc.rect(L, 10, W, 26);
    doc.line(L + 108, 10, L + 108, 36);
    if (img) { try { doc.addImage(img, 'PNG', L + 2, 12, 18, 18); } catch (e) { /* imagem inválida: segue sem */ } }
    doc.setFont('helvetica', 'bold'); doc.setFontSize(9);
    doc.text(['MINISTÉRIO DA FAZENDA', 'SECRETARIA DA RECEITA FEDERAL DO BRASIL', 'IMPOSTO SOBRE A RENDA DA PESSOA FÍSICA'], L + 23, 16);
    doc.text('EXERCÍCIO: ' + (Number(ano) + 1), L + 23, 31);
    doc.text(['COMPROVANTE DE RENDIMENTOS PAGOS E DE', 'IMPOSTO SOBRE A RENDA RETIDO NA FONTE'], L + 111, 16);
    doc.text('ANO-CALENDÁRIO: ' + ano, L + 111, 31);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5);
    doc.text('Verifique as condições e o prazo para a apresentação da Declaração do Imposto sobre a Renda da Pessoa Física para este ano-calendário no site da Secretaria Especial da Receita Federal do Brasil, no endereço <https://www.gov.br/receitafederal/pt-br>', L, 40, { maxWidth: W });
    const tabela = (y, titulo, corpo, opts) => { doc.setFont('helvetica', 'bold'); doc.setFontSize(8.5); doc.text(titulo, L, y); doc.autoTable(Object.assign({ startY: y + 1.5, body: corpo, theme: 'grid', margin: { left: L, right: 210 - L - W }, styles: { fontSize: 8, cellPadding: 1.2, lineColor: [0, 0, 0], lineWidth: 0.2, textColor: [0, 0, 0] } }, opts || {})); return doc.lastAutoTable.finalY + 4; };
    const cabV = 'Valores em Reais', valCol = { 1: { cellWidth: 28, halign: 'right' } };
    let y = 48;
    y = tabela(y, '1. Fonte Pagadora Pessoa Jurídica ou Pessoa Física', [['CNPJ/CPF', 'Nome Empresarial / Nome Completo'], [mascCnpjCpf(emp.cnpj), emp.nome || '']], { columnStyles: { 0: { cellWidth: 40 } } });
    y = tabela(y, '2. Pessoa Física Beneficiária dos Rendimentos', [['CPF', 'Nome Completo'], [mascCnpjCpf(soc.doc), soc.nome || ''], [{ content: 'Natureza do Rendimento\n' + (ST.nat || ''), colSpan: 2 }]], { columnStyles: { 0: { cellWidth: 40 } } });
    const q = (t, linhas) => { y = tabela(y, t + '            ' + cabV, linhas.map(([r, k]) => [r, F(v[k])]), { columnStyles: valCol }); };
    q('3. Rendimentos Tributáveis, Deduções e Imposto sobre a Renda Retido na Fonte', [['1. Total dos rendimentos (inclusive férias).', 'q3_1'], ['2. Contribuição previdenciária oficial.', 'q3_2'], ['3. Contribuição a entidades de previdência complementar, pública ou privada, e a Fundo de Aposentadoria Programada Individual - (Fapi) (preencher também o Quadro 7).', 'q3_3'], ['4. Pensão alimentícia (preencher também o Quadro 7).', 'q3_4'], ['5. Imposto sobre a Renda Retido na Fonte (IRRF).', 'q3_5']]);
    y = tabela(y, '4. Rendimentos Isentos e Não Tributáveis            ' + cabV, [
      ['1. Parcela isenta dos proventos de aposentadoria, reserva remunerada, reforma e pensão (65 anos ou mais), exceto a parcela isenta do 13º (décimo terceiro) salário.', F(0)],
      ['2. Parcela isenta do 13º salário de aposentadoria, reserva remunerada, reforma e pensão (65 anos ou mais).', F(0)],
      ['3. Diárias e ajudas de custo.', F(0)],
      ['4. Pensão e proventos de aposentadoria ou reforma por moléstia grave; proventos de aposentadoria ou reforma por acidente em serviço.', F(0)],
      ['5. Lucros e dividendos, apurados a partir de 1996, pagos por pessoa jurídica (lucro real, presumido ou arbitrado).', F(v.q4_5)],
      ['6. Valores pagos ao titular ou sócio da microempresa ou empresa de pequeno porte, exceto pró-labore, aluguéis ou serviços prestados.', F(v.q4_6)],
      ['7. Indenizações por rescisão de contrato de trabalho, inclusive a título de PDV e por acidente de trabalho.', F(0)],
      ['8. Juros de mora recebidos, devidos pelo atraso no pagamento de remuneração por exercício de emprego, cargo ou função.', F(0)],
      ['9. Outros (especificar).', F(v.q4_9)]], { columnStyles: valCol });
    q('5. Rendimentos Sujeitos a Tributação Exclusiva (rendimento líquido)', [['1. 13º (décimo terceiro) salário.', 'q5_1'], ['2. Imposto sobre a Renda Retido na Fonte sobre 13º (décimo terceiro) salário.', 'q5_2'], ['3. Outros.', 'q5_3']]);
    y = tabela(y, '6. Rendimentos Recebidos Acumuladamente - Art. 12-A da Lei nº 7.713, de 1988 (sujeitos a tributação exclusiva)', [['']]);
    const per = mesesDoPeriodo(ano), txtPer = per.length ? 'Período: ' + MN[+per[0] - 1] + ' a ' + MN[+per[per.length - 1] - 1] + ' de ' + ano + '.' : '';
    y = tabela(y, '7. Informações Complementares', [[[txtPer, ST.inf].filter(Boolean).join(' ')]]);
    const d = ST.dataResp ? ST.dataResp.split('-').reverse().join('/') : '';
    y = tabela(y, '8. Responsável pelas Informações', [['Nome', 'Data', 'Assinatura'], [ST.resp || '', d, '']], { columnStyles: { 1: { cellWidth: 28 }, 2: { cellWidth: 60 } } });
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.text('Aprovado pela Instrução Normativa RFB nº 2.060, de 13 de dezembro de 2021.', L, Math.min(y + 2, 285));
    const slug = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_+|_+$/g, '');
    doc.save(slug(emp.nome) + '_Informe_de_Rendimentos_' + slug(soc.nome) + '_' + ano + '.pdf');
    toast('Informe gerado. Confira os valores antes de entregar ao cliente.', 'ok');
  }
  root.InformeRendimentos = { render };
})(window);
