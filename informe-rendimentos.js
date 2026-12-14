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
  const DC = { modo: 'informe', nome: '', cpf: '', end: '', cidade: 'São Paulo', data: '', v1: 0, v2: 0, v3: 0, texto: '', contador: 'João Theizi Mimura Junior', crc: 'CRC: 1SP177.672/O-6', manual: false };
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

  // valor por extenso em reais (ex.: "um milhão e duzentos reais e dez centavos")
  function extenso(v) {
    const U = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove'], D = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'], C = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'];
    const ate999 = n => { if (n === 100) return 'cem'; const c = Math.floor(n / 100), r = n % 100, p = []; if (c) p.push(C[c]); if (r) p.push(r < 20 ? U[r] : D[Math.floor(r / 10)] + (r % 10 ? ' e ' + U[r % 10] : '')); return p.join(' e '); };
    const inteiro = n => {
      if (n === 0) return 'zero';
      const gr = [[1e9, 'bilhão', 'bilhões'], [1e6, 'milhão', 'milhões'], [1e3, 'mil', 'mil']], p = []; let lv = 0;
      gr.forEach(([b, s, pl]) => { const q = Math.floor(n / b); n %= b; if (q) { lv = q; p.push(b === 1e3 && q === 1 ? 'mil' : ate999(q) + ' ' + (q === 1 ? s : pl)); } });
      if (n) { lv = n; p.push(ate999(n)); }
      return p.reduce((a, x, i) => i === 0 ? x : a + (i === p.length - 1 && (lv < 100 || lv % 100 === 0) ? ' e ' : ', ') + x, '');
    };
    v = Math.round(Math.abs(Number(v) || 0) * 100); const r = Math.floor(v / 100), c = v % 100, p = [];
    if (r) p.push(inteiro(r) + (r === 1 ? ' real' : (r % 1e6 === 0 ? ' de reais' : ' reais')));
    if (c) p.push(inteiro(c) + (c === 1 ? ' centavo' : ' centavos'));
    return p.length ? p.join(' e ') : 'zero real';
  }
  const rs = v => 'R$ ' + fmt(v);
  const DATA_EXT = d => { const [a, m, dd] = (d || '').split('-'); return a ? 'São Paulo, ' + (+dd) + ' de ' + MN[+m - 1].toLowerCase() + ' de ' + a : ''; };
  const periodoTxt = () => { const f = x => x ? x.slice(5, 7) + '/' + x.slice(0, 4) : ''; return ST.de && ST.ate ? f(ST.de) + ' a ' + f(ST.ate) : ''; };
  function montarTexto() {
    const emp = S.emps().find(x => String(x.eid) === String(ST.eid)) || {}, nome = (emp.nome || 'a sociedade empresarial').toUpperCase(), per = periodoTxt(), perT = per ? ', no período de ' + per : '', p = [];
    if (DC.v1) p.push('constam como pagos dividendos na quantia de ' + rs(DC.v1) + ' (' + extenso(DC.v1) + '), conforme lucro apurado na sociedade empresarial ' + nome + perT + '.');
    if (DC.v2) p.push((p.length ? 'Constam como pagos, também, dividendos' : 'constam como pagos dividendos') + ' na quantia de ' + rs(DC.v2) + ' (' + extenso(DC.v2) + '), conforme ações recebidas na sociedade empresarial ' + nome + perT + '.');
    if (DC.v3) p.push((p.length ? 'Constam como pagos, também, valores a título de pró-labore' : 'constam como pagos valores a título de pró-labore') + ' na quantia de ' + rs(DC.v3) + ' (' + extenso(DC.v3) + '), pela sociedade empresarial ' + nome + perT + '.');
    DC.texto = 'sob penas da lei, que ' + (p.join(' ') || 'constam como pagos dividendos na quantia de R$ 0,00.');
  }
  async function renderDecl(el, ano) {
    const lista = emps(), socios = ST.eid ? lucSocGet(ST.eid) : [], soc = socios.find(s => s.id === ST.sid) || {};
    if (!DC.data) DC.data = new Date().toISOString().slice(0, 10);
    if (!DC.manual) { DC.nome = soc.nome || ''; DC.cpf = mascCnpjCpf(soc.doc); DC.manual = true; await calcular(ano); DC.v1 = (ST.v.q4_5 || 0) + (ST.v.q4_6 || 0); DC.v3 = ST.v.q3_1 || 0; DC.data = new Date().toISOString().slice(0, 10); montarTexto(); }
    const inp = (id, rot, val, w, tp) => '<label style="font-size:12px">' + rot + '<br><input id="' + id + '" ' + (tp ? 'type="' + tp + '" ' : '') + 'value="' + esc(val) + '" style="width:' + w + ';padding:3px 6px"></label>';
    el.innerHTML = '<div style="color:var(--ink);max-width:980px">' + abas()
      + '<div style="font-size:12px;color:var(--slate);margin:6px 0 10px">Declaração do contador (timbre da JJR) de dividendos pagos a um sócio. Escolha a empresa, o sócio e o período (De / Até): o período sai escrito no PDF. Os valores vêm dos lucros creditados e do pró-labore do site, e o texto pode ser editado. A data é a de hoje e o campo da assinatura sai em branco.</div>'
      + '<div style="display:flex;flex-wrap:wrap;gap:10px;align-items:end">'
      + '<label style="font-size:12px">Empresa (sociedade)<br><select id="dcEmp" style="min-width:300px;padding:4px">' + lista.map(e => '<option value="' + esc(e.eid) + '"' + (String(e.eid) === String(ST.eid) ? ' selected' : '') + '>' + esc(e.eid + ' - ' + e.nome) + '</option>').join('') + '</select></label>'
      + '<label style="font-size:12px">Sócio<br><select id="dcSoc" style="min-width:240px;padding:4px">' + socios.map(s => '<option value="' + esc(s.id) + '"' + (s.id === ST.sid ? ' selected' : '') + '>' + esc(s.nome) + '</option>').join('') + '</select></label>'
      + '<label style="font-size:12px">De<br><input id="dcDe" type="month" value="' + ST.de + '" style="padding:3px"></label><label style="font-size:12px">Até<br><input id="dcAte" type="month" value="' + ST.ate + '" style="padding:3px"></label>'
      + '<button class="btn bo bsm" id="dcRecalc">Puxar de novo do site</button></div>'
      + '<div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:10px">' + inp('dcNome', 'Nome do declarante (Sr.)', DC.nome, '300px') + inp('dcCpf', 'CPF', DC.cpf, '150px') + inp('dcEnd', 'Endereço (domicílio e residência)', DC.end, '420px') + '</div>'
      + '<div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:10px">' + inp('dcV1', 'Dividendos conforme lucro apurado (R$)', fmt(DC.v1), '170px') + inp('dcV2', 'Dividendos conforme ações recebidas (R$, se houver)', fmt(DC.v2), '200px') + inp('dcV3', 'Pró-labore pago (R$)', fmt(DC.v3), '140px') + inp('dcData', 'Data', DC.data, '150px', 'date') + inp('dcCid', 'Cidade', DC.cidade, '130px') + '<button class="btn bo bsm" id="dcMontar" style="align-self:end">Refazer o texto</button></div>'
      + '<label style="font-size:12px;display:block;margin-top:10px">Texto após "DECLARO," (pode editar)<br><textarea id="dcTexto" rows="5" style="width:100%;padding:4px;font-size:12px">' + esc(DC.texto) + '</textarea></label>'
      + '<div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:10px;align-items:end">' + inp('dcCont', 'Contador responsável', DC.contador, '260px') + inp('dcCrc', 'CRC', DC.crc, '200px') + '<button class="btn bp" id="dcPdf">Gerar PDF</button></div></div>';
    const q = id => el.querySelector('#' + id), ler = () => { DC.nome = q('dcNome').value; DC.cpf = q('dcCpf').value; DC.end = q('dcEnd').value; DC.v1 = num(q('dcV1').value); DC.v2 = num(q('dcV2').value); DC.v3 = num(q('dcV3').value); DC.data = q('dcData').value; DC.cidade = q('dcCid').value; DC.texto = q('dcTexto').value; DC.contador = q('dcCont').value; DC.crc = q('dcCrc').value; };
    q('dcEmp').onchange = () => { ST.eid = q('dcEmp').value; ST.sid = ''; ST.v = {}; DC.manual = false; render(el); };
    q('dcSoc').onchange = () => { ST.sid = q('dcSoc').value; ST.v = {}; DC.manual = false; render(el); };
    q('dcDe').onchange = () => { ST.de = q('dcDe').value; ST.v = {}; DC.manual = false; render(el); };
    q('dcAte').onchange = () => { ST.ate = q('dcAte').value; ST.v = {}; DC.manual = false; render(el); };
    q('dcRecalc').onclick = () => { ST.v = {}; DC.manual = false; render(el); };
    q('dcMontar').onclick = () => { ler(); montarTexto(); render(el); };
    q('dcPdf').onclick = () => { ler(); pdfDecl().catch(e => toast('Não consegui gerar o PDF: ' + (e && e.message || e), 'err')); };
  }
  function abas() { return '<div style="display:flex;gap:8px;margin-bottom:10px"><button class="btn ' + (DC.modo === 'informe' ? 'bp' : 'bo') + '" id="rlInf">Informe de Rendimentos</button><button class="btn ' + (DC.modo === 'decl' ? 'bp' : 'bo') + '" id="rlDec">Declaração de Rendimentos</button></div>'; }
  let timbreImg;
  async function timbre() { if (timbreImg !== undefined) return timbreImg; try { const r = await fetch('jjr-timbre.png?v=1'); if (!r.ok) throw 0; const b = await r.blob(); timbreImg = await new Promise(res => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = () => res(null); fr.readAsDataURL(b); }); } catch (e) { timbreImg = null; } return timbreImg; }
  async function pdfDecl() {
    if (!window.jspdf) { toast('PDF indisponível.', 'err'); return; }
    const doc = new jspdf.jsPDF({ unit: 'mm', format: 'a4' }), img = await timbre(), AZ = [22, 33, 62], LJ = [31, 138, 112], PE = [214, 238, 228], L = 22, W = 166;
    // timbre da JJR no topo, nítido (imagem ampliada 4x)
    if (img) { try { doc.addImage(img, 'PNG', 20, 8, 46, 18.4, undefined, 'NONE'); } catch (e) { /* segue sem */ } }
    // faixa azul com a caixa branca do título
    doc.setFillColor(...AZ); doc.roundedRect(-10, 30, 150, 22, 4, 4, 'F');
    doc.setFillColor(255, 255, 255); doc.roundedRect(28, 35, 100, 12, 2, 2, 'F');
    doc.setTextColor(20, 20, 20); doc.setFont('helvetica', 'bold'); doc.setFontSize(14); doc.text('DECLARAÇÃO DE RENDIMENTOS', 78, 43, { align: 'center' });
    doc.setFontSize(10); doc.text(DATA_EXT(DC.data).replace(/^São Paulo/, DC.cidade || 'São Paulo'), 190, 62, { align: 'right' });
    if (periodoTxt()) { doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.text('Período: ' + periodoTxt(), 190, 68, { align: 'right' }); }
    // bloco "Eu," com barra verde
    doc.setFillColor(...LJ); doc.rect(L - 4, 74, 1.2, 40, 'F');
    doc.setFontSize(11); doc.text('Eu,', L, 79); doc.text((DC.contador || '').toUpperCase() + ',', L, 87);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10.5);
    const partes = [['Contador Responsável do ', 0], ['Sr. ' + (DC.nome || '').toUpperCase(), 1], [', CPF ', 0], [DC.cpf || '', 1], [(DC.end ? ', domiciliado e residente ' + DC.end : '') + ';', 0]];
    let x = L, y = 94; const lh = 5.4;
    partes.forEach(([tx, neg]) => { doc.setFont('helvetica', neg ? 'bold' : 'normal'); tx.split(/(\s+)/).forEach(w => { if (!w) return; const lw = doc.getTextWidth(w); if (x + lw > L + W && w.trim()) { x = L; y += lh; } if (!(x === L && !w.trim())) { doc.text(w, x, y); x += lw; } }); });
    // "DECLARO," e texto justificado
    doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.text('DECLARO,', L - 4, 132); doc.setDrawColor(...LJ); doc.setLineWidth(0.3); doc.line(L - 4, 134, L + W + 4, 134);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10.5); doc.text(doc.splitTextToSize(DC.texto || '', W), L - 4, 141, { align: 'justify', maxWidth: W + 8, lineHeightFactor: 1.5 });
    // assinatura (o contador assina digitalmente depois) e rodapé
    doc.setDrawColor(...LJ); doc.line(65, 247, 145, 247); doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); doc.text(DC.contador || '', 105, 253, { align: 'center' });
    doc.text('Contador', 105, 258, { align: 'center' }); doc.setFont('helvetica', 'normal'); doc.text((DC.crc || '').replace(/^CRC:\s*/, 'CRC:'), 105, 263, { align: 'center' });
    doc.setFillColor(...PE); doc.rect(0, 276, 210, 21, 'F'); doc.setFillColor(...LJ); doc.rect(198, 276, 12, 21, 'F');
    doc.setFontSize(7); doc.setTextColor(60, 60, 60);
    doc.text(['Rua das Clemates, 106 – Vila Lúcia,', 'CEP: 03144-070,', 'São Paulo - SP.'], 80, 283, { align: 'right' });
    doc.setDrawColor(60, 60, 60); doc.setLineWidth(0.2); doc.line(83, 280, 83, 293); doc.text(['(11) 3085-4990 | (11) 3085-5417', 'contato@jjrcontabil.com.br', 'jjrcontabil.com.br'], 86, 283);
    doc.line(130, 280, 130, 293); doc.setFont('helvetica', 'bold'); doc.text(DC.contador || '', 133, 283); doc.setFont('helvetica', 'normal'); doc.text(DC.crc || '', 133, 289);
    const slug = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_+|_+$/g, '');
    const emp = S.emps().find(x => String(x.eid) === String(ST.eid)) || {};
    doc.save(slug(emp.nome) + '_Declaracao_de_Rendimentos_' + slug(DC.nome) + '_' + (DC.data || '').slice(0, 4) + '.pdf');
    toast('Declaração gerada. Confira os dados antes de assinar.', 'ok');
  }
  async function render(el) {
    const ano = (typeof lucCurrentAno !== 'undefined' && lucCurrentAno) || '2026', n = ++pedido;
    const lista = emps();
    if (!ST.eid || !lista.some(e => String(e.eid) === String(ST.eid))) { const g = (typeof _empresaGlobal !== 'undefined' && _empresaGlobal) ? lista.find(e => String(e.eid) === String(_empresaGlobal)) : null; ST.eid = String((g || lista[0] || {}).eid || ''); ST.sid = ''; ST.v = {}; }
    const socios = ST.eid ? lucSocGet(ST.eid) : [];
    if (!ST.sid || !socios.some(s => s.id === ST.sid)) { ST.sid = (socios[0] || {}).id || ''; ST.v = {}; }
    if (!ST.de || ST.de.slice(0, 4) !== ano) { ST.de = ano + '-01'; ST.ate = ''; ST.v = {}; }
    if (!ST.ate || ST.ate.slice(0, 4) !== ano) { const f = String((typeof S.fechAtual === 'function' && S.fechAtual()) || ''); ST.ate = f.slice(0, 4) === ano ? f : ano + '-12'; ST.v = {}; }
    if (DC.modo === 'decl') { const eb = el; await renderDecl(el, ano); const a = eb.querySelector('#rlInf'), b2 = eb.querySelector('#rlDec'); if (a) a.onclick = () => { DC.modo = 'informe'; render(el); }; if (b2) b2.onclick = () => { DC.modo = 'decl'; render(el); }; return; }
    if (!Object.keys(ST.v).length && ST.eid && ST.sid) { el.innerHTML = '<div style="color:var(--slate);font-size:13px">Calculando…</div>'; await calcular(ano); if (n !== pedido) return; }
    const emp = S.emps().find(x => String(x.eid) === String(ST.eid)) || {}, soc = socios.find(s => s.id === ST.sid) || {};
    const campo = (k, rot, ro) => '<tr><td style="padding:4px 8px;font-size:12px">' + rot + '</td><td style="padding:4px 8px;width:150px"><input data-k="' + k + '" value="' + fmt(ST.v[k]) + '" style="width:100%;text-align:right;font-size:12px;padding:3px 6px"' + (ro ? ' disabled' : '') + '></td></tr>';
    const quadro = (t, linhas) => '<div style="font-weight:700;font-size:12px;margin:12px 0 4px;color:var(--teal)">' + t + '</div><table style="width:100%;border-collapse:collapse;border:1px solid var(--border)">' + linhas.join('') + '</table>';
    const aviso = '<div style="font-size:12px;color:var(--slate);border:1px solid var(--border);border-left:3px solid #d97706;border-radius:6px;padding:8px 10px;margin:10px 0">'
      + '<b>Confira antes de entregar.</b> Os valores vêm do pró-labore (bruto, INSS e IRRF) e dos lucros creditados ao sócio nos meses do período. Empresa do Simples Nacional leva o lucro no item 6 do quadro 4; as demais, no item 5. '
      + 'Desde 01/01/2026 (Lei 15.270/2025) pode haver retenção de IR sobre lucros e dividendos acima de R$ 50.000,00 por mês, de uma mesma empresa para a mesma pessoa; o lucro de resultado até 2025, aprovado até 31/12/2025, segue isento. Se houve retenção, informe no campo "Informações complementares".</div>';
    el.innerHTML = '<div style="color:var(--ink);max-width:980px">' + abas()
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
    q('rlInf').onclick = () => { DC.modo = 'informe'; render(el); }; q('rlDec').onclick = () => { DC.modo = 'decl'; DC.manual = false; render(el); };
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
