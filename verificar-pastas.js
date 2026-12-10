// Verificar pastas (03/12/2026): confere nas pastas da rede se os itens de "Documentação Recebida" chegaram e marca o ✓.
// Só LEITURA nas pastas. Só marca caixinha VAZIA (nunca desmarca nem mexe em N/A, S/M ou Modelo Errado) e só depois de confirmar na tela.
(function(){
  const PASTAS={raizClientes:'X:\\03 - CONTABIL\\CLIENTES', raizMister:'X:\\03 - CONTABIL\\Extratos Mister Contador'};
  const IGNORAR=/exercicios anteriores|nao utilizaveis|^@|zips|copias/;
  const norm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9@]+/g,' ').trim();
  const BANCOS=['itau','bradesco','brasil','c6','nubank','inter','sicoob','mercado pago','santander','cora','caixa','sicredi','safra','btg','stone','pagbank','asaas','infinitepay','banrisul','pagseguro','efi','unicred','cresol','banestes','banco do nordeste','original','neon','xp','sofisa','daycoval','pan','bmg','shopee pay'];
  const bancoDe=n=>{ const t=' '+String(n).replace(/infinite pay/g,'infinitepay').replace(/mercadopago/g,'mercado pago').replace(/shopeepay/g,'shopee pay')+' '; return BANCOS.find(b=>t.includes(' '+b+' '))||''; };
  const mesDe=nome=>{ const m=[...nome.matchAll(/(20\d\d)-(0[1-9]|1[0-2])(?!\d)/g)]; return m.length?m[0][1]+'-'+m[0][2]:''; };
  // sem mês no nome (ex.: weekly_report_20261102.pdf): vale a pasta do mês (…66-11)
  const mesDoArquivo=a=>mesDe(a.nome)||mesDe([...(a.pastas||[])].reverse().find(p=>mesDe(p))||''); // pasta do mês: "2026-11" ou "Docs. Suporte para Pagamentos_2026-11"
  const contaDoArquivo=nome=>{ const m=nome.match(/C-C\s*([\d.\-]+)/i); return m?m[1].replace(/\D/g,'').replace(/^0+/,''):''; };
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
      if(e.kind==='file'){ if(!/^~\$|^thumbs\.db$|\.lnk$|\.ini$/i.test(e.name)) saida.push({nome:e.name,pastas:caminho,h:e}); }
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
      const mister=doMister.filter(f=>norm(f.nome).startsWith(nomeEmp+' ')&&serve(f)).map(f=>Object.assign({onde:'Mister'},f));
      const cli=doCliente.filter(f=>f.pastas.some(p=>norm(p)==='extratos de contas correntes')&&serve(f));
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
    // pasta com o mesmo nome do item
    // "CT-e" = "CTe"; "Controle do Saldo Contas a Pagar" = pasta "Relação de Contas a Pagar" (Rufato, 07/12/2026)
    // também ignora o mês no fim da pasta ("…Receitas Recebidas_2026-11") e as palavras de/da/do/banco ("Fatura de Cartão de Crédito Sicoob" = "Fatura Cartão de Crédito Banco Sicoob") — Ibirité, 07/12/2026
    const sem=s=>norm(s).replace(/ 20\d\d \d\d$/,'').replace(/^(controle do saldo|relacao de) /,'').split(' ').filter(t=>!['de','da','das','do','dos','banco'].includes(t)).join(''), ns=sem(n);
    const mesma=doCliente.filter(f=>f.pastas.some(p=>sem(p)===ns||String(p).split(/\s+-\s+/).some(q=>sem(q)===ns))); // pasta com 2 itens no nome ("Arquivo de Juros Recebidos - Arquivo de Multas Recebidas")
    if(mesma.length) return {arquivos:mesma};
    // item com o banco no nome e pasta sem ("Fatura Cartão de Crédito Banco Itaú" × pasta "Fatura de Cartão de Crédito", arquivo "...Itaú...") — Peixoto Auto Peças, 07/12/2026
    if(banco){ const nsb=ns.replace(banco.replace(/ /g,''),''); const semBanco=doCliente.filter(f=>f.pastas.some(p=>sem(p)===nsb)&&norm(f.nome).includes(banco)); if(semBanco.length) return {arquivos:semBanco}; }
    if(/^aplic /.test(n)){
      const prod=n.replace(/^aplic /,'').split(' ').filter(t=>t&&t!==banco&&!['banco','de','do'].includes(t));
      const proprios=doCliente.filter(f=>{ const nf=norm(f.nome); return f.pastas.some(p=>norm(p).includes('aplicac'))&&prod.length&&prod.every(t=>(' '+nf+' ').includes(' '+t+' '))&&(!banco||!bancoDe(nf)||bancoDe(nf)===banco); });
      // Itaú: o extrato CONSOLIDADO da conta corrente já traz as aplicações (Fundos/Aut Mais etc.) — vale também para o item da aplicação (pedido do dono 09/12/2026)
      const consol=banco==='itau'?doCliente.filter(f=>f.pastas.some(p=>norm(p)==='extratos de contas correntes')&&bancoDe(norm(f.nome))===banco&&/ consolidado/.test(' '+norm(f.nome))):[];
      return {arquivos:proprios.concat(consol.filter(c=>!proprios.includes(c)))};
    }
    // pasta cujo nome está dentro do nome do item (ex.: "Comprovante Bancário Detalhado de Pagamento - Banco Itaú")
    const parecida=doCliente.filter(f=>f.pastas.some(p=>{ const np=norm(p); return np.length>12&&(' '+n+' ').includes(' '+np+' '); })&&(!banco||norm(f.nome).includes(banco)));
    if(parecida.length) return {arquivos:parecida};
    // arquivo cujo nome começa com o nome do item, em qualquer pasta do cliente (ex.: "Relatório de Investimentos XP C-C 123_2026-11.pdf")
    const porArquivo=doCliente.filter(f=>(norm(f.nome)+' ').startsWith(n+' '));
    if(porArquivo.length) return {arquivos:porArquivo};
    return {motivo:'não achei pasta/arquivo com este nome'};
  }

  let rodando=false;
  // cartão no canto: não bloqueia o site e pode ser minimizado
  function cartao(){
    const c=document.createElement('div');
    c.style.cssText='position:fixed;right:16px;bottom:16px;z-index:99999;background:var(--white);color:var(--ink);border:1px solid var(--border);border-radius:10px;box-shadow:0 8px 24px rgba(0,0,0,.35);padding:10px 14px;width:320px;font-size:12.5px';
    c.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b data-t>📁 Verificando pastas…</b><button class="btn bo bsm" data-min title="Minimizar">—</button></div><div data-corpo><div data-prog style="margin-top:6px"></div><button class="btn bp bsm" data-ver style="display:none;margin-top:8px">Ver resultado</button></div>';
    const corpo=c.querySelector('[data-corpo]'), b=c.querySelector('[data-min]');
    b.onclick=()=>{ const abrir=corpo.style.display==='none'; corpo.style.display=abrir?'':'none'; b.textContent=abrir?'—':'▢'; c.style.width=abrir?'320px':'auto'; };
    document.body.appendChild(c); return c;
  }
  async function verificar(eidUnico){
    if(rodando){ toast('A verificação já está rodando (cartão no canto da tela).','err'); return; }
    if(!window.showDirectoryPicker){ toast('Este navegador não permite ler pastas. Use o Chrome ou o Edge.','err'); return; }
    const clientes=await pasta('raizClientes'); if(!clientes) return;
    const mister=await pasta('raizMister'); if(!mister) return;
    rodando=true;
    const card=cartao(), prog=card.querySelector('[data-prog]');
    try{
      const doMister=await listar(mister,[],1,[]);
      const dirs={}; for await (const e of clientes.values()){ const m=e.kind==='directory'&&e.name.match(/(\d+)\s*$/); if(m) dirs[Number(m[1])]=e; }
      const {data:contas,error}=await _lancctbFetchTudo(()=>_supaClient.from('agencias_bancarias').select('id,empresa_eid,banco_nome,agencia,conta_corrente,doc_visao_geral_nome,ativo'));
      if(error) throw error;
      const fech=String(S.fechAtual()||''); // obedece o "Fechamento atual" do topo da tela (pedido do dono 03/12/2026)
      const emps=S.emps().filter(e=>eidUnico?String(e.eid)===String(eidUnico):(e.status!=='inativo'));
      const achados=[], faltas=[], conferidas=[];
      for(let i=0;i<emps.length;i++){
        const emp=emps[i], chk=S.chk(String(emp.eid)), itens=chk.documentos||[];
        prog.textContent=(i+1)+' de '+emps.length+' — '+emp.nome;
        const meses=S.meses().filter(m=>m===fech);
        const pend=itens.filter(it=>!it.fimAPartir&&meses.some(m=>!(it.meses||{})[m]));
        if(!pend.length) continue;
        conferidas.push(String(emp.eid));
        const doCliente=dirs[Number(emp.eid)]?await listar(dirs[Number(emp.eid)],[],1,[]):[];
        pend.forEach(it=>{
          const r=candidatos(it,emp,(contas||[]).filter(c=>String(c.empresa_eid)===String(emp.eid)),itens,doCliente,doMister);
          if(r.motivo){ faltas.push({emp,item:it.nome,motivo:r.motivo}); return; }
          meses.forEach(m=>{ if((it.meses||{})[m]) return; const f=r.arquivos.find(a=>mesDoArquivo(a)===m); if(f) achados.push({emp,item:it.nome,info:it.info||'',mes:m,arq:(f.onde?'[Mister] ':f.pastas.join(' / ')+' / ')+f.nome}); });
        });
      }
      if(window.AutomacaoTotal) AutomacaoTotal.verificou(fech,conferidas); // a Automação Total passa a mostrar "processada"
      card.querySelector('[data-t]').textContent='📁 Verificação concluída ✓ ('+brm(fech)+')';
      prog.textContent=achados.length+' caixinha(s) para marcar';
      const ver=card.querySelector('[data-ver]'); ver.style.display='';
      ver.onclick=()=>{ card.remove(); rodando=false; mostrar(janela(''),achados,faltas); };
    }catch(e){ console.error(e); card.remove(); rodando=false; alert('Erro ao verificar as pastas: '+(e.message||e)); }
  }
  function janela(html){
    const ov=document.createElement('div');
    ov.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:100000;display:flex;align-items:center;justify-content:center';
    ov.innerHTML='<div style="background:var(--white);color:var(--ink);border-radius:10px;padding:18px;width:min(1100px,94vw);max-height:88vh;overflow:auto;font-size:13px">'+html+'</div>';
    document.body.appendChild(ov); return ov;
  }
  const brm=m=>m.slice(5)+'/'+m.slice(0,4);
  function mostrar(ov,achados,faltas){
    const td='padding:3px 8px;border-bottom:1px solid var(--border);vertical-align:top';
    ov.firstChild.innerHTML='<div style="font-size:1.05rem;font-weight:700;margin-bottom:6px">📁 Verificar pastas — '+achados.length+' caixinha(s) para marcar</div>'
      +(achados.length?'<div style="margin-bottom:6px;color:var(--slate)">Desmarque o que não quiser. Nada é gravado antes de clicar em Marcar.</div><table style="width:100%;border-collapse:collapse"><tbody>'+achados.map((a,i)=>'<tr><td style="'+td+'"><input type="checkbox" checked data-i="'+i+'"></td><td style="'+td+'">'+esc(a.emp.nome)+'</td><td style="'+td+'">'+esc(a.item)+'</td><td style="'+td+'">'+brm(a.mes)+'</td><td style="'+td+';font-size:11px;color:var(--slate)">'+esc(a.arq)+'</td></tr>').join('')+'</tbody></table>':'<div>Nenhum arquivo novo encontrado.</div>')
      +(faltas.length?'<details style="margin-top:10px"><summary>Não deu para conferir ('+faltas.length+' item(ns)) — marque à mão</summary>'+faltas.map(f=>'<div style="font-size:12px">'+esc(f.emp.nome)+' — '+esc(f.item)+': '+esc(f.motivo)+'</div>').join('')+'</details>':'')
      +'<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px"><button class="btn bo" data-a="x">Fechar</button>'+(achados.length?'<button class="btn bp" data-a="ok">✔ Marcar</button>':'')+'</div>';
    ov.querySelector('[data-a=x]').onclick=()=>ov.remove();
    const ok=ov.querySelector('[data-a=ok]'); if(!ok) return;
    ok.onclick=()=>{
      const sel=[...ov.querySelectorAll('input[data-i]:checked')].map(c=>achados[+c.dataset.i]);
      const porEmp={}; sel.forEach(a=>(porEmp[a.emp.eid]=porEmp[a.emp.eid]||[]).push(a));
      let n=0;
      Object.keys(porEmp).forEach(eid=>{ const chk=S.chk(String(eid)); porEmp[eid].forEach(a=>{ const it=(chk.documentos||[]).find(x=>x.nome===a.item&&(x.info||'')===a.info); if(!it) return; it.meses=it.meses||{}; if(!it.meses[a.mes]){ it.meses[a.mes]='ok'; n++; } }); S.saveChk(String(eid),chk); });
      ov.remove(); toast(n+' caixinha(s) marcada(s) ✓','ok'); refreshCurrentPage();
      if(window.AutomacaoTotal) AutomacaoTotal.atualizar();
    };
  }
  window.VerificarPastas={verificar,_listar:listar,_pasta:pasta,_candidatos:candidatos,_mesDe:mesDe,_mesDoArquivo:mesDoArquivo};
})();
