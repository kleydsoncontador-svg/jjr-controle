// Verificar pastas (03/12/2026): confere nas pastas da rede se os itens de "Documentação Recebida" chegaram e marca o ✓.
// Só LEITURA nas pastas. Só marca caixinha VAZIA (nunca desmarca nem mexe em N/A, S/M ou Modelo Errado), e marca sozinho (pedido do dono 10/12/2026).
// Chamada pela automação ({quieto:true}): sem cartão nem aviso. Pelo botão: cartão de andamento que some no fim, com um aviso curto.
(function(){
  const PASTAS={raizClientes:'X:\\03 - CONTABIL\\CLIENTES', raizExtratosComAutomacao:'X:\\03 - CONTABIL\\Documentação Suporte para Conciliação\\Automação\\Extratos com Automação'};
  // “Outros Modelos” não vale como documento recebido (usuario, 11/12/2026: estoque da MD 2 é só o de Visão Financeira)
  // arquivo com “(modelo não usado)” no nome (ex.: fluxo de caixa da MD 2, 12/12/2026) também não vale como recebido — ver listar()
  const IGNORAR=/exercicios anteriores|nao utilizaveis|outros modelos|^@|zips|copias/;
  const norm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9@]+/g,' ').trim();
  const BANCOS=['itau','bradesco','brasil','c6','nubank','inter','sicoob','mercado pago','santander','cora','caixa','sicredi','safra','btg','stone','pagbank','asaas','infinitepay','banrisul','pagseguro','efi','unicred','cresol','banestes','banco do nordeste','original','neon','xp','sofisa','daycoval','pan','bmg','shopee pay'];
  const bancoDe=n=>{ const t=' '+String(n).replace(/infinite pay/g,'infinitepay').replace(/mercadopago/g,'mercado pago').replace(/shopeepay/g,'shopee pay')+' '; return BANCOS.find(b=>t.includes(' '+b+' '))||''; };
  const mesDe=nome=>{ const m=[...nome.matchAll(/(20\d\d)-(0[1-9]|1[0-2])(?!\d)/g)]; return m.length?m[0][1]+'-'+m[0][2]:''; };
  // sem mês no nome (ex.: weekly_report_20261102.pdf): vale a pasta do mês (…66-11)
  const mesDoArquivo=a=>mesDe(a.nome)||mesDe([...(a.pastas||[])].reverse().find(p=>mesDe(p))||''); // pasta do mês: "2026-11" ou "Docs. Suporte para Pagamentos_2026-11"
  // a pasta aparece como “Extratos de Contas Correntes” ou “Extratos de Conta Corrente” (MD 2, 11/12/2026)
  const ehPastaExtrato=p=>/^extratos? (de |das )?contas? correntes?$/.test(norm(p));
  // “C-C 123” ou “C-C MercadoPago 123” / “C-C ShopeePay 123”
  const contaDoArquivo=nome=>{ const m=nome.match(/C-C\s*(?:(?:MercadoPago|ShopeePay)\s*)?(\d[\d.\-]*)/i); return m?m[1].replace(/\D/g,'').replace(/^0+/,''):''; };
  const mesmaConta=(f,a)=>!!f&&!!a&&(f===a||f.slice(0,-1)===a||a.slice(0,-1)===f);

  async function pasta(chave){
    const db=await _lancctbAbrirDbHandles();
    let h=await new Promise((ok,no)=>{ const r=db.transaction('handles','readonly').objectStore('handles').get(chave); r.onsuccess=()=>ok(r.result||null); r.onerror=()=>no(r.error); });
    try{
      if(!h){
        alert('Na próxima janela, escolha a pasta:\n\n'+PASTAS[chave]);
        h=await window.showDirectoryPicker({mode:'read'});
        const esperado=norm(PASTAS[chave].split('\\').pop());
        if(norm(h.name)!==esperado){ alert('Pasta diferente da esperada. Escolha: '+PASTAS[chave]); return null; }
        await new Promise((ok,no)=>{ const tx=db.transaction('handles','readwrite'); tx.objectStore('handles').put(h,chave); tx.oncomplete=ok; tx.onerror=()=>no(tx.error); });
      }
      if(await h.queryPermission({mode:'read'})!=='granted' && await h.requestPermission({mode:'read'})!=='granted') return null;
      return h;
    }catch(e){ if(e.name!=='AbortError') alert('Para liberar o acesso, clique em "Verificar pastas" mais uma vez.'); return null; }
  }
  async function listar(dir,caminho,nivel,saida){
    for await (const e of dir.values()){
      if(e.kind==='file'){ if(!/^~\$|^thumbs\.db$|\.lnk$|\.ini$|\(modelo n[aã]o usado\)/i.test(e.name)) saida.push({nome:e.name,pastas:caminho,h:e}); }
      else if(nivel<4 && !IGNORAR.test(norm(e.name)||e.name)) await listar(e,caminho.concat(e.name),nivel+1,saida);
    }
    return saida;
  }
  // devolve {arquivos:[...]} ou {motivo:'...'} quando não dá para conferir com segurança
  function candidatos(item,emp,contas,itens,doCliente,doMister){
    const n=norm(item.nome), banco=bancoDe(n);
    if(/^c c /.test(n)){
      if(!banco) return {motivo:'banco não identificado pelo nome'};
      let cs=contas.filter(c=>bancoDe(norm(c.banco_nome))===banco).map(c=>String(c.conta_corrente||'').replace(/\D/g,'').replace(/^0+/,'')).filter(Boolean);
      // conta ligada ao item no cadastro de bancos (doc_visao_geral_nome) — é a que aparece embaixo do nome ("Ag. 1 / C-C 9354...")
      const vinc=contas.filter(c=>c.doc_visao_geral_nome&&c.doc_visao_geral_nome===item.nome&&c.ativo!==false).map(c=>String(c.conta_corrente||'').replace(/\D/g,'').replace(/^0+/,'')).filter(Boolean);
      const info=norm(item.info||'')+' '+n, porInfo=vinc.length?[...new Set(vinc)]:cs.filter(c=>info.replace(/ /g,'').includes(c));
      if(porInfo.length) cs=porInfo;
      cs=[...new Set(cs)];
      const mesmos=itens.filter(i=>/^c c /.test(norm(i.nome))&&bancoDe(norm(i.nome))===banco&&!i.fimAPartir).length;
      if(cs.length>1||(mesmos>1&&!porInfo.length)) return {motivo:'mais de uma conta deste banco (informe a conta no ⓘ do item)'};
      const serve=f=>{ const nf=norm(f.nome); if(bancoDe(nf)!==banco&&!(!cs.length&&nf.includes(banco))) return false; const cf=contaDoArquivo(f.nome); return cs.length&&cf?mesmaConta(cf,cs[0]):mesmos===1; };
      const nomeEmp=norm(emp.nome);
      const mister=doMister.filter(f=>norm(f.nome).startsWith(nomeEmp+' ')&&serve(f)).map(f=>Object.assign({onde:'Ottimizza'},f));
      const cli=doCliente.filter(f=>f.pastas.some(ehPastaExtrato)&&serve(f));
      return {arquivos:mister.concat(cli)};
    }
    // "Arquivo em TXT de Contas a Pagar (GSC)" × pasta "Lançamentos em txt\…_2026-10\Contas a Pagar.txt" (grupo GSC/LMA, 10/12/2026)
    const tipoTxt=(n.match(/^arquivo em txt de (contas a pagar|contas a receber|lancamentos diversos|w o)(?: |$)/)||[])[1];
    if(tipoTxt){
      const daPasta=doCliente.filter(f=>/^lancamentos (em )?txt/.test(norm(f.pastas[0]||''))&&/\.txt$/i.test(f.nome));
      if(!daPasta.length) return {motivo:'não achei a pasta "Lançamentos em txt" com arquivos'};
      // nome do arquivo sem o mês da frente ("2026-10 - Lançamentos.txt" = "Lançamentos")
      const re={'contas a pagar':/^contas a pagar /,'contas a receber':/^contas a receber /,'lancamentos diversos':/^lancamentos /,'w o':/^w o /}[tipoTxt];
      return {arquivos:daPasta.filter(f=>re.test(norm(f.nome).replace(/^20\d\d \d\d /,'')+' '))};
    }
    // "Docs. para Demais Pagtos. no Mês > EXCETO NOTAS FISCAIS" (Visão geral) = pasta "Docs. Suporte para Pagamentos\2026\…_AAAA-MM" (Taylu #203, 29/12/2026)
    if(/demais pagt/.test(n)){
      const dp=doCliente.filter(f=>f.pastas.some(p=>norm(p).startsWith('docs suporte para pagamentos')));
      if(dp.length) return {arquivos:dp};
    }
    // pasta com o mesmo nome do item
    // "CT-e" = "CTe"; "Controle do Saldo Contas a Pagar" = pasta "Relação de Contas a Pagar" (Rufato, 07/12/2026)
    // também ignora o mês no fim da pasta ("…Receitas Recebidas_2026-11") e as palavras de/da/do/banco ("Fatura de Cartão de Crédito Sicoob" = "Fatura Cartão de Crédito Banco Sicoob") — Ibirité, 07/12/2026
    const sem=s=>norm(s).replace(/ 20\d\d \d\d$/,'').replace(/^(controle do saldo|relacao de) /,'').split(' ').filter(t=>!['de','da','das','do','dos','banco'].includes(t)).join(''), ns=sem(n);
    const mesma=doCliente.filter(f=>f.pastas.some(p=>sem(p)===ns||String(p).split(/\s+-\s+/).some(q=>sem(q)===ns))); // pasta com 2 itens no nome ("Arquivo de Juros Recebidos - Arquivo de Multas Recebidas")
    if(mesma.length) return {arquivos:mesma};
    // item com o banco no nome e pasta sem ("Fatura Cartão de Crédito Banco Itaú" × pasta "Fatura de Cartão de Crédito", arquivo "...Itaú...") — Peixoto Auto Peças, 07/12/2026
    if(banco){ const nsb=ns.replace(banco.replace(/ /g,''),''); const semBanco=doCliente.filter(f=>f.pastas.some(p=>sem(p)===nsb)&&(norm(f.nome).includes(banco)||(/comprovante/.test(n)&&/pagamento/.test(n)&&/salario/.test(norm(f.nome))))); if(semBanco.length) return {arquivos:semBanco}; }
    if(/^aplic /.test(n)){
      // 29/12/2026 (Taylu): o item "Aplic. Mercado Pago (1)" traz o nº da conta em ⓘ (76687961526) e o arquivo se chama "MERCADO PAGO COFRINHO INVESTIMENTO 76687961526_2026-11.xls" — conta + pasta de aplicações bastam
      { const runs=s=>(String(s||'').match(/\d{6,}/g)||[]).map(x=>x.replace(/^0+/,'')); const contas=runs(item.info); /* só sequências longas: "Ag. 1 / C-C 766..." não junta agência com conta */ if(contas.length){ const porConta=doCliente.filter(f=>f.pastas.some(p=>norm(p).includes('aplicac'))&&runs(f.nome).some(r=>contas.includes(r))); if(porConta.length) return {arquivos:porConta}; } }
      const prod=n.replace(/^aplic /,'').split(' ').filter(t=>t&&t!==banco&&!['banco','de','do'].includes(t));
      // 21/12/2026 (SQ2, ContaMax): o arquivo "Posição Consolidada Trimestral ContaMax_AAAA-MM" não traz "CDB" nem "Empresarial" — palavras genéricas do produto não são exigidas (se sobrar ao menos uma palavra própria, ex.: "contamax")
      const proprias=prod.filter(t=>!['cdb','empresarial','empresa','fundo','fundos','investimento','investimentos','aplicacao','aplicacoes'].includes(t)); if(proprias.length) prod.splice(0,prod.length,...proprias);
      const proprios=doCliente.filter(f=>{ const nf=norm(f.nome); return f.pastas.some(p=>norm(p).includes('aplicac'))&&prod.length&&prod.every(t=>(' '+nf+' ').includes(' '+t+' '))&&(!banco||!bancoDe(nf)||bancoDe(nf)===banco); });
      // Itaú: o extrato CONSOLIDADO da conta corrente já traz as aplicações (Fundos/Aut Mais etc.) — vale também para o item da aplicação (pedido do dono 09/12/2026)
      const consol=banco==='itau'?doCliente.filter(f=>f.pastas.some(ehPastaExtrato)&&bancoDe(norm(f.nome))===banco&&/ consolidado/.test(' '+norm(f.nome))):[];
      return {arquivos:proprios.concat(consol.filter(c=>!proprios.includes(c)))};
    }
    // pasta cujo nome está dentro do nome do item (ex.: "Comprovante Bancário Detalhado de Pagamento - Banco Itaú")
    const parecida=doCliente.filter(f=>f.pastas.some(p=>{ const np=norm(p); return np.length>12&&(' '+n+' ').includes(' '+np+' '); })&&(!banco||norm(f.nome).includes(banco)||(/comprovante/.test(n)&&/pagamento/.test(n)&&/salario/.test(norm(f.nome)))||(/comprovante/.test(n)&&/recebimento/.test(n)&&/\.xlsx?$/i.test(f.nome)&&!bancoDe(norm(f.nome)))));   // 15/12/2026: "Comprovantes Bancários de Pagamentos de Salários_AAAA-MM" também é comprovante de pagamento (sem o nome do banco no arquivo)
    // 22/12/2026 (P.H. #254): planilha de recebimento SEM banco no nome ("Faturamento Recebido_2026-10.xlsx", "Desconto de Títulos_2026-10.xlsx" — relatórios personalizados lidos pelo DetPers) vale para o item de qualquer banco da pasta (ela traz os bancos dentro)
    if(parecida.length) return {arquivos:parecida};
    // arquivo cujo nome começa com o nome do item, em qualquer pasta do cliente (ex.: "Relatório de Investimentos XP C-C 123_2026-11.pdf")
    const porArquivo=doCliente.filter(f=>(norm(f.nome)+' ').startsWith(n+' '));
    if(porArquivo.length) return {arquivos:porArquivo};
    // Fluxo de caixa (12/12/2026, MD 2): o item pode dizer "Fluxo de Caixa em Excel - Pagamentos" e a pasta se chamar "Fluxo de Caixa - Pagamentos" ou
    // "Fluxo de Caixa - Pagamentos e Recebimentos". Item só de pagamentos → pasta que traz "pagamento"; só de recebimentos → pasta que traz "recebimento";
    // os dois → pasta que traz os dois. Arquivo "(modelo não usado)" já foi tirado em listar() (só vale o modelo usado).
    if(/^fluxo de caixa/.test(n)){
      const querPag=/pagamento/.test(n), querRec=/recebimento/.test(n);
      const fx=doCliente.filter(f=>f.pastas.some(p=>{ const np=norm(p); if(!/^fluxo de caixa/.test(np)) return false; const tp=/pagamento/.test(np), tr=/recebimento/.test(np); if(!tp&&!tr) return true; /* pasta só "Fluxo de Caixa em Excel" (sem dizer pagamentos/recebimentos): serve para os dois itens — Super Troca/RodaCentro, 15/12/2026 */ return querPag&&querRec?(tp&&tr):querPag?tp:querRec?tr:(tp||tr); }));
      if(fx.length) return {arquivos:fx};
    }
    return {motivo:'não achei pasta/arquivo com este nome'};
  }

  let rodando=false;
  // cartão no canto: não bloqueia o site e pode ser minimizado
  function cartao(){
    const c=document.createElement('div');
    c.style.cssText='position:fixed;right:16px;bottom:16px;z-index:99999;background:var(--white);color:var(--ink);border:1px solid var(--border);border-radius:10px;box-shadow:0 8px 24px rgba(0,0,0,.35);padding:10px 14px;width:320px;font-size:12.5px';
    c.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b data-t>📁 Verificando pastas…</b><button class="btn bo bsm" data-min title="Minimizar">—</button></div><div data-corpo><div data-prog style="margin-top:6px"></div></div>';
    const corpo=c.querySelector('[data-corpo]'), b=c.querySelector('[data-min]');
    b.onclick=()=>{ const abrir=corpo.style.display==='none'; corpo.style.display=abrir?'':'none'; b.textContent=abrir?'—':'▢'; c.style.width=abrir?'320px':'auto'; };
    document.body.appendChild(c); return c;
  }
  async function verificar(eidUnico,opts){
    const quieto=!!(opts&&opts.quieto);
    if(rodando){ if(!quieto) toast('A verificação já está rodando (cartão no canto da tela).','err'); return; }
    if(!window.showDirectoryPicker){ toast('Este navegador não permite ler pastas. Use o Chrome ou o Edge.','err'); return; }
    const clientes=await pasta('raizClientes'); if(!clientes) return;
    // 15/12/2026: sem pasta central de extratos — tudo vem da pasta do cliente
    rodando=true;
    const card=quieto?null:cartao(), prog=card&&card.querySelector('[data-prog]');
    try{
      const doMister=[];
      const dirs={}; for await (const e of clientes.values()){ const m=e.kind==='directory'&&e.name.match(/(\d+)\s*$/); if(m) dirs[Number(m[1])]=e; }
      const {data:contas,error}=await _lancctbFetchTudo(()=>_supaClient.from('agencias_bancarias').select('id,empresa_eid,banco_nome,agencia,conta_corrente,doc_visao_geral_nome,ativo'));
      if(error) throw error;
      const fech=String(S.fechAtual()||''); // obedece o "Fechamento atual" do topo da tela (pedido do dono 03/12/2026)
      // chamada pela automação (quieto): só quem ainda não tem balancete marcado; o botão da Visão geral confere todas
      const emps=S.emps().filter(e=>eidUnico?String(e.eid)===String(eidUnico):(e.status!=='inativo'&&(!quieto||typeof _empSemBalancete!=='function'||_empSemBalancete(e.eid,fech))));
      const achados=[], conferidas=[];
      for(let i=0;i<emps.length;i++){
        const emp=emps[i], chk=S.chk(String(emp.eid)), itens=chk.documentos||[];
        if(prog) prog.textContent=(i+1)+' de '+emps.length+' — '+emp.nome;
        const meses=S.meses().filter(m=>m===fech);
        const pend=itens.filter(it=>!it.fimAPartir&&meses.some(m=>!(it.meses||{})[m]));
        if(!pend.length) continue;
        conferidas.push(String(emp.eid));
        const doCliente=dirs[Number(emp.eid)]?await listar(dirs[Number(emp.eid)],[],1,[]):[];
        pend.forEach(it=>{
          const r=candidatos(it,emp,(contas||[]).filter(c=>String(c.empresa_eid)===String(emp.eid)),itens,doCliente,doMister);
          if(r.motivo) return; // não dá para conferir com segurança: fica para marcar à mão
          meses.forEach(m=>{ if((it.meses||{})[m]) return; const f=r.arquivos.find(a=>mesDoArquivo(a)===m); if(f) achados.push({emp,item:it.nome,info:it.info||'',mes:m,arq:(f.onde?'[Ottimizza] ':f.pastas.join(' / ')+' / ')+f.nome}); });
        });
      }
      if(window.AutomacaoTotal) AutomacaoTotal.verificou(fech,conferidas); // a Automação Total passa a mostrar "processada"
      const n=marcar(achados);
      if(!quieto) toast(n?'📁 '+n+' caixinha(s) marcada(s) ✓ ('+brm(fech)+')':'📁 Pastas conferidas: nada novo para marcar ('+brm(fech)+')','ok');
    }catch(e){ console.error(e); toast('Erro ao verificar as pastas: '+(e.message||e),'err'); }
    finally{ if(card) card.remove(); rodando=false; }
  }
  const brm=m=>m.slice(5)+'/'+m.slice(0,4);
  // marca só caixinha vazia, relendo a lista da empresa na hora de gravar
  function marcar(achados){
    const porEmp={}; achados.forEach(a=>(porEmp[a.emp.eid]=porEmp[a.emp.eid]||[]).push(a));
    let n=0;
    Object.keys(porEmp).forEach(eid=>{
      const chk=S.chk(String(eid)), antes=n;
      porEmp[eid].forEach(a=>{ const it=(chk.documentos||[]).find(x=>x.nome===a.item&&(x.info||'')===a.info); if(!it) return; it.meses=it.meses||{}; if(!it.meses[a.mes]){ it.meses[a.mes]='ok'; n++; } });
      if(n>antes) S.saveChk(String(eid),chk);
    });
    if(n){ refreshCurrentPage(); if(window.AutomacaoTotal) AutomacaoTotal.atualizar(); }
    return n;
  }
  window.VerificarPastas={verificar,_listar:listar,_pasta:pasta,_candidatos:candidatos,_mesDe:mesDe,_mesDoArquivo:mesDoArquivo,_ehPastaExtrato:ehPastaExtrato};
})();
