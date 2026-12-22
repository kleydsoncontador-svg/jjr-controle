/* Módulo "Cadastro de Sócios" (pedido do dono 22/12/2026).
   Cadastro ÚNICO das pessoas (e empresas) que são sócias dos clientes: dados pessoais, endereço, documentos e, no fim da ficha,
   a lista de empresas em que a pessoa é sócia, com o percentual de participação.
   De agora em diante as telas que precisam de dado de sócio (Cadastro de Empresas, Lucros / Dividendos, Declarações Pessoa Física/DIRPF)
   consultam este cadastro — ver Socios.achar / sugestoes / garantir / enderecoTexto.

   • Gravação: UMA chave por sócio no Supabase (tabela dados_app, chave "cadsocio_<id>"). Nunca uma lista única: assim, editar um
     sócio nunca regrava os demais (mesmo cuidado do incidente de 2026 com a chave única "emps").
   • Exclusão é só "marcar como excluído" (o registro continua no banco) e só vale para sócio sem empresa.
   • Importação do Domínio: planilha "Cadastro de Sócios" (relatório do Domínio em Excel). Re-importar nunca sobrescreve o que já está
     preenchido: só completa campo vazio e avisa a divergência.
   • A escrita é padronizada (nada em caixa alta) por titulo() — exceto o NOME de sócio PJ (empresa), que pode ficar em caixa alta (pedido do dono, 22/12/2026). */
(function (root) {
  'use strict';

  // ───────────────────────── utilitários ─────────────────────────
  const PREFIXO = 'cadsocio_';
  const norm = s => String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/\s+/g, ' ').trim();
  const dig = s => String(s == null ? '' : s).replace(/\D/g, '');
  // Chave para comparar NOMES entre telas: sem acento/caixa, sem pontuação, "S.A." = "S/A" = "SA", sem nome fantasia entre parênteses e sem o CPF mascarado que a Receita põe em nome de MEI ("***56833***")
  const nkey = s => norm(s).replace(/\([^)]*\)/g, ' ').replace(/\*+\s*\d*\s*\*+/g, ' ').replace(/[.,;:\/\\\-"'`]/g, ' ').replace(/\bS\s+A\b/g, 'SA').replace(/\bS\s+S\b/g, 'SS').replace(/\s+/g, ' ').trim();
  // CPF que perdeu o zero à esquerda (9 ou 10 dígitos) é reconhecido como o CPF de 11 dígitos (mesma regra do site: cpfDigitos)
  const cpfDig = s => { let d = dig(s); if (d.length >= 9 && d.length <= 10) d = d.padStart(11, '0'); else if (d.length === 12 || d.length === 13) d = d.padStart(14, '0'); return d; };
  const H = s => (typeof root.esc === 'function' ? root.esc(s) : String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'));
  const aviso = (m, t) => { if (typeof root.toast === 'function') root.toast(m, t || 'ok'); else if (typeof alert === 'function') alert(m); };
  const quem = () => { try { return (root.currentUser && (root.currentUser.nome || root.currentUser.login)) || ''; } catch (e) { return ''; } };
  const agoraIso = () => new Date().toISOString();

  // ── escrita padrão da língua portuguesa (pedido do dono: "não deixa tudo em caixa alta") ──
  const PART_PES = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'del', 'della', 'van', 'von', 'der', 'y']);
  const PART_END = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'na', 'no', 'nas', 'nos', 'ao', 'aos', 'em']);
  const SIGLAS = new Set(['LTDA', 'S/A', 'S.A.', 'S.A', 'S/S', 'EPP', 'EIRELI', 'MEI', 'ME', 'SPE', 'LLC', 'INC', 'CNPJ', 'CPF', 'RG', 'II', 'III', 'IV', 'VI', 'VII', 'VIII', 'IX', 'XI', 'XII']);
  const LETRA_UNICA_E = /^(bloco|bl|torre|quadra|qd|lote|lt|apto|ap|apt|apartamento|casa|sala|sl|conjunto|conj|cj|andar|ala|box|galpao|fundos)$/;
  const cap = w => (w ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : w);
  function _palavra(p, primeira, tudo, part, ant) {
    if (!p) return p;
    const nucleo = p.replace(/^[("'\[]+|[)"'\].,;:]+$/g, '');
    if (!nucleo) return p;
    const up = nucleo.toUpperCase(), lo = nucleo.toLowerCase();
    let novo;
    if (/\d/.test(nucleo)) novo = nucleo;                                   // tem número (1º, 2B, 106): não mexe
    else if (SIGLAS.has(up)) novo = up;                                     // Ltda, S/A, II, III...
    else if (!primeira && part.has(lo)) novo = (nucleo === 'E' && LETRA_UNICA_E.test(ant)) ? 'E' : lo; // de, da, do, das, dos, e ("Bloco E" fica)
    else if (nucleo.indexOf("'") > 0) {                                      // D'Ávila, O'Brien
      const [a, ...resto] = nucleo.split("'");
      novo = ((a.toLowerCase() === 'd' && !primeira) ? 'd' : cap(a)) + "'" + resto.map(cap).join("'");
    }
    else if (tudo) novo = cap(nucleo);                                      // texto todo em maiúsculas (ou todo minúsculo): padroniza
    else novo = (nucleo === lo) ? cap(nucleo) : nucleo;                     // texto misto: só corrige palavra minúscula; sigla (CLD) e McDonald ficam
    return p.replace(nucleo, novo);
  }
  function titulo(txt, opc) {
    opc = opc || {};
    const s = String(txt == null ? '' : txt).replace(/\s+/g, ' ').trim();
    if (!s) return '';
    const letras = s.replace(/[^A-Za-zÀ-ÖØ-öø-ÿ]/g, '');
    const tudo = letras === letras.toUpperCase() || letras === letras.toLowerCase();
    const part = opc.endereco ? PART_END : PART_PES;
    const palavras = s.split(' ');
    return palavras.map((w, i) => {
      const ant = i ? palavras[i - 1].normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]/g, '') : '';
      return w.split('-').map((p, j) => _palavra(p, i === 0 && j === 0, tudo, part, ant)).join('-');
    }).join(' ');
  }

  // Sócio PJ (empresa): o NOME dela pode ficar em CAIXA ALTA ("tudo em caixa alta pega mal, a não ser nome de empresa sócia PJ").
  // É PJ quem tem CNPJ (14 dígitos) ou, sem documento, quem traz a forma jurídica no nome (Ltda, S/A, Eireli, Participações...). CPF de 11 dígitos é sempre pessoa.
  const FORMA_PJ = /(^|[^A-Z0-9])(LTDA|LTD|S\/A|S\.A\.?U?|S\/S|S\.L\.U?|EIRELI|EPP|SPE|LLC|INC|CORP|GMBH|CIA|HOLDINGS?|PARTICIPACOES|PARTICIPACAO|EMPREENDIMENTOS|INVESTIMENTOS|ADMINISTRADORA|INCORPORADORA|COMERCIO|INDUSTRIA|SERVICOS)([^A-Z0-9]|$)/;
  function ehPJ(nome, doc) {
    const d = cpfDig(doc);
    if (d.length === 14) return true;
    if (d.length === 11) return false;
    const n = norm(nome);
    return FORMA_PJ.test(n) || / ME$/.test(n);
  }
  // razão social em caixa alta fica como está; só arruma se vier TUDO em minúsculas
  function nomePJ(txt) {
    const s = String(txt == null ? '' : txt).replace(/\s+/g, ' ').trim();
    const letras = s.replace(/[^A-Za-zÀ-ÖØ-öø-ÿ]/g, '');
    return letras && letras === letras.toLowerCase() ? titulo(s) : s;
  }
  const tratarNome = (txt, doc) => (ehPJ(txt, doc) ? nomePJ(txt) : titulo(txt));

  function cpfValido(c) {
    const d = dig(c); if (d.length !== 11 || /^(\d)\1+$/.test(d)) return false;
    for (let n = 9; n <= 10; n++) { let t = 0; for (let i = 0; i < n; i++) t += +d[i] * (n + 1 - i); if (((t * 10) % 11) % 10 !== +d[n]) return false; }
    return true;
  }
  function cnpjValido(c) {
    const d = dig(c); if (d.length !== 14 || /^(\d)\1+$/.test(d)) return false;
    const calc = n => { let t = 0, p = n - 7; for (let i = 0; i < n; i++) { t += +d[i] * p--; if (p < 2) p = 9; } const r = t % 11; return r < 2 ? 0 : 11 - r; };
    return calc(12) === +d[12] && calc(13) === +d[13];
  }
  const tipoDoc = d => { d = cpfDig(d); return d.length === 14 ? 'J' : d.length === 11 ? 'F' : ''; };
  function fmtDoc(v) {
    const d = cpfDig(v);
    if (d.length === 11) return d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
    if (d.length === 14) return d.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5');
    return String(v == null ? '' : v).trim();
  }
  // máscara enquanto digita: até 11 números é CPF, acima disso é CNPJ
  function maskDoc(d) {
    if (d.length <= 11) return d.replace(/^(\d{0,3})(\d{0,3})(\d{0,3})(\d{0,2}).*$/, (m, a, b, c, e) => a + (b ? '.' + b : '') + (c ? '.' + c : '') + (e ? '-' + e : ''));
    return d.replace(/^(\d{0,2})(\d{0,3})(\d{0,3})(\d{0,4})(\d{0,2}).*$/, (m, a, b, c, e, f) => a + (b ? '.' + b : '') + (c ? '.' + c : '') + (e ? '/' + e : '') + (f ? '-' + f : ''));
  }
  const fmtCep = v => { const d = dig(v); return d.length === 8 ? d.slice(0, 5) + '-' + d.slice(5) : String(v == null ? '' : v).trim(); };
  function fmtFone(v) {
    const d = dig(v);
    if (d.length === 11) return '(' + d.slice(0, 2) + ') ' + d.slice(2, 7) + '-' + d.slice(7);
    if (d.length === 10) return '(' + d.slice(0, 2) + ') ' + d.slice(2, 6) + '-' + d.slice(6);
    if (d.length === 9) return d.slice(0, 5) + '-' + d.slice(5);
    if (d.length === 8) return d.slice(0, 4) + '-' + d.slice(4);
    return String(v == null ? '' : v).trim();
  }
  const fmtData = iso => { const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? m[3] + '/' + m[2] + '/' + m[1] : ''; };
  function numPct(v) {
    if (v == null || v === '') return null;
    if (typeof v === 'number') return isNaN(v) ? null : v;
    let s = String(v).trim().replace('%', '').replace(/\s/g, '');
    if (s.indexOf(',') >= 0) s = s.replace(/\./g, '').replace(',', '.');
    const n = parseFloat(s); return isNaN(n) ? null : n;
  }
  const fmtPct = n => (n == null ? '—' : n.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 4 }) + '%');

  // ───────────────────────── campos do cadastro ─────────────────────────
  // [chave, rótulo, tipo, tratamento, largura(1|2|4)]  — tratamento: t=Título, e=Título de endereço, u=MAIÚSCULAS, l=minúsculas, d=CPF/CNPJ, c=CEP, f=telefone, n=valor
  const OPC_CIVIL = ['', 'Solteiro(a)', 'Casado(a)', 'Divorciado(a)', 'Separado(a)', 'Viúvo(a)', 'União Estável'];
  const OPC_REGIME = ['', 'Comunhão Parcial de Bens', 'Comunhão Universal de Bens', 'Separação de Bens', 'Participação Final nos Aquestos'];
  const OPC_ESCOL = ['', 'Analfabeto', 'Ensino Fundamental', 'Ensino Médio', 'Superior Incompleto', 'Superior Completo', 'Pós-Graduado', 'Mestrado', 'Doutorado'];
  const OPC_IMOVEL = ['', 'Próprio Quitado', 'Próprio Financiado', 'Alugado', 'Cedido', 'Outro'];
  const GRUPOS = [
    { id: 'ident', titulo: 'Identificação', campos: [
      ['nome', 'Nome completo *', 'text', 't', 2], ['doc', 'CPF / CNPJ', 'text', 'd', 1], ['nascimento', 'Data de nascimento', 'date', '', 1, 'pf'],
      ['sexo', 'Sexo', 'select', '', 1, 'pf', ['', 'Masculino', 'Feminino']], ['estadoCivil', 'Estado civil', 'select', '', 1, 'pf', OPC_CIVIL],
      ['regimeCasamento', 'Regime de casamento', 'select', '', 1, 'pf', OPC_REGIME], ['conjuge', 'Nome do cônjuge', 'text', 't', 2, 'pf'],
      ['cpfConjuge', 'CPF do cônjuge', 'text', 'd', 1, 'pf'], ['nacionalidade', 'Nacionalidade', 'text', 't', 1, 'pf'], ['naturalidade', 'Naturalidade', 'text', 't', 1, 'pf'],
      ['ufNaturalidade', 'UF de nascimento', 'text', 'u', 1, 'pf'], ['pai', 'Nome do pai', 'text', 't', 2, 'pf'], ['mae', 'Nome da mãe', 'text', 't', 2, 'pf'],
      ['emancipado', 'Emancipado', 'select', '', 1, 'pf', ['', 'Sim', 'Não']], ['formaEmancipacao', 'Forma de emancipação', 'text', 't', 1, 'pf'] ] },
    { id: 'end', titulo: 'Endereço', campos: [
      ['cep', 'CEP', 'cep', 'c', 1], ['endereco', 'Endereço (logradouro)', 'text', 'e', 2], ['numero', 'Número', 'text', '', 1],
      ['complemento', 'Complemento', 'text', 'e', 1], ['bairro', 'Bairro', 'text', 'e', 1], ['cidade', 'Cidade', 'text', 't', 1],
      ['uf', 'UF', 'text', 'u', 1], ['pais', 'País', 'text', 't', 1], ['tipoImovel', 'Tipo de imóvel', 'select', '', 1, 'pf', OPC_IMOVEL],
      ['valorAluguel', 'Valor do aluguel / financiamento (R$)', 'text', 'n', 1, 'pf'] ] },
    { id: 'contato', titulo: 'Contato', campos: [
      ['email', 'E-mail', 'text', 'l', 2], ['fone', 'Telefone', 'text', 'f', 1], ['celular', 'Celular', 'text', 'f', 1] ] },
    { id: 'docs', titulo: 'Documentos', pf: true, campos: [
      ['rg', 'Identidade (RG)', 'text', '', 1, 'pf'], ['orgaoEmissor', 'Órgão emissor', 'text', 'u', 1, 'pf'], ['ufEmissao', 'UF de emissão', 'text', 'u', 1, 'pf'],
      ['dataEmissao', 'Data de emissão', 'date', '', 1, 'pf'], ['tituloEleitoral', 'Título eleitoral', 'text', '', 1, 'pf'], ['zonaEleitoral', 'Zona eleitoral', 'text', '', 1, 'pf'],
      ['secaoEleitoral', 'Seção eleitoral', 'text', '', 1, 'pf'], ['cnh', 'CNH', 'text', '', 1, 'pf'], ['ctps', 'CTPS', 'text', '', 1, 'pf'],
      ['reservista', 'Certificado de reservista', 'text', '', 1, 'pf'] ] },
    { id: 'prof', titulo: 'Profissão e formação', pf: true, campos: [
      ['profissao', 'Profissão', 'text', 't', 1, 'pf'], ['identidadeProfissional', 'Identidade profissional', 'text', '', 1, 'pf'], ['escolaridade', 'Escolaridade', 'select', '', 1, 'pf', OPC_ESCOL],
      ['formacao', 'Formação acadêmica', 'text', 't', 1, 'pf'], ['nivelAcademico', 'Nível acadêmico', 'text', 't', 1, 'pf'] ] },
    { id: 'obs', titulo: 'Observações', campos: [['obs', 'Observações', 'textarea', '', 4]] },
  ];
  const TODOS_CAMPOS = [].concat(...GRUPOS.map(g => g.campos));
  const TRAT = {}; TODOS_CAMPOS.forEach(c => { TRAT[c[0]] = c[3]; });

  // Cidades cujo nome leva acento: o Domínio guarda sem ("SAO PAULO"); devolve a grafia correta quando o nome INTEIRO bate (nunca mexe em nome que não está na lista).
  const CIDADES_ACENTO = ['São Paulo', 'Santo André', 'São Caetano do Sul', 'São Bernardo do Campo', 'Mauá', 'Poá', 'Arujá', 'Ribeirão Pires', 'Rio Grande da Serra', 'Mogi das Cruzes', 'Mogi Guaçu', 'Itaquaquecetuba',
    'Taboão da Serra', 'Embu das Artes', 'Embu-Guaçu', 'Carapicuíba', 'Santana de Parnaíba', 'São Roque', 'Jundiaí', 'Várzea Paulista', 'Campo Limpo Paulista', 'Paulínia', 'Sumaré', 'Hortolândia', "Santa Bárbara d'Oeste", 'Jaguariúna',
    'Bragança Paulista', 'Mairiporã', 'São Vicente', 'Guarujá', 'Cubatão', 'Peruíbe', 'Itanhaém', 'São José dos Campos', 'Taubaté', 'Jacareí', 'Guaratinguetá', 'São Sebastião', 'Ribeirão Preto', 'Sertãozinho', 'São Carlos', 'Marília',
    'Araçatuba', 'São José do Rio Preto', 'Tatuí', 'Niterói', 'Uberlândia', 'Ibirité', 'Brasília', 'Goiânia', 'Cuiabá', 'Várzea Grande', 'Maringá', 'Florianópolis', 'Balneário Camboriú', 'Joaçaba', 'Itajaí', 'São Leopoldo', 'Gravataí',
    'Serafina Corrêa', 'Pratânia', 'Maceió', 'João Pessoa', 'São Luís', 'Belém', 'Macapá', 'Vitória', 'Ji-Paraná', 'Valparaíso de Goiás', 'Santa Luzia', 'Barão de Cocais', 'Poços de Caldas', 'São João da Boa Vista', 'Lençóis Paulista'];
  const _chaveCidade = s => norm(s).replace(/-/g, ' ').replace(/'/g, ' ').replace(/\s+/g, ' ').trim();
  const MAPA_CIDADE = new Map(CIDADES_ACENTO.map(c => [_chaveCidade(c), c]));
  const cidadeComAcento = v => MAPA_CIDADE.get(_chaveCidade(v)) || v;

  function tratar(k, v, doc) {
    const t = TRAT[k]; v = v == null ? '' : v;
    if (t === 'n') { const n = typeof v === 'number' ? v : parseFloat(String(v).replace(/[^\d,.-]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.')); return isNaN(n) || n === 0 ? '' : n; }
    v = String(v).trim();
    if (!v) return '';
    if (k === 'nome') return tratarNome(v, doc);
    if (t === 't') return (k === 'cidade' || k === 'naturalidade') ? cidadeComAcento(titulo(v)) : titulo(v);
    if (t === 'e') return titulo(v, { endereco: true });
    if (t === 'u') return v.toUpperCase();
    if (t === 'l') return v.toLowerCase();
    if (t === 'd') return cpfDig(v);
    if (t === 'c') return fmtCep(v);
    if (t === 'f') return fmtFone(v);
    return v;
  }
  function normalizar(rec) {
    const o = Object.assign({}, rec);
    TODOS_CAMPOS.forEach(c => { if (c[0] in o) o[c[0]] = tratar(c[0], o[c[0]], rec.doc); });
    return o;
  }

  // ───────────────────────── planilha do Domínio ─────────────────────────
  const ROT_ESQ = { 'Código': 'codigo', 'Inscrição': 'doc', 'Nome': 'nome', 'Endereço': 'endereco', 'Número': 'numero', 'Complemento': 'complemento', 'Bairro': 'bairro', 'Cidade': 'cidade',
    'UF': 'uf', 'País': 'pais', 'CEP': 'cep', 'E-mail': 'email', 'Fone': 'fone', 'Celular': 'celular', 'Tipo de Imóvel': 'tipoImovel', 'Valor do Aluguel/Financiamento': 'valorAluguel',
    'Data de nascimento': 'nascimento', 'Sexo': 'sexo', 'Estado Civil': 'estadoCivil', 'CNH': 'cnh', 'CTPS': 'ctps', 'Certificado de reservista': 'reservista' };
  const ROT_DIR = { 'Identidade': 'rg', 'Órgão emissor': 'orgaoEmissor', 'UF de emissão': 'ufEmissao', 'Data de emissão': 'dataEmissao', 'Título eleitoral': 'tituloEleitoral',
    'Zona eleitoral': 'zonaEleitoral', 'Seção eleitoral': 'secaoEleitoral', 'Nacionalidade': 'nacionalidade', 'Naturalidade': 'naturalidade', 'UF': 'ufNaturalidade',
    'Nome do pai': 'pai', 'Nome da mãe': 'mae', 'Emancipado': 'emancipado', 'Forma de emancipação': 'formaEmancipacao', 'Nome do cônjuge': 'conjuge', 'CPF do cônjuge': 'cpfConjuge',
    'Regime casamento': 'regimeCasamento', 'Profissão': 'profissao', 'Identidade Profissional': 'identidadeProfissional', 'Escolaridade': 'escolaridade',
    'Formação acadêmica': 'formacao', 'Nível acadêmico': 'nivelAcademico' };
  const MAPA_E = new Map(Object.keys(ROT_ESQ).map(k => [norm(k), ROT_ESQ[k]]));
  const MAPA_D = new Map(Object.keys(ROT_DIR).map(k => [norm(k), ROT_DIR[k]]));

  // Lê a matriz (linhas x colunas) do relatório "Cadastro de Sócios" do Domínio. Cada sócio é um bloco que começa em "Código:";
  // rótulos e valores são achados pela posição relativa na linha (aguenta mudança de coluna). "UF:" aparece dos dois lados: o 1º da linha é o do endereço.
  function parseDominio(matriz) {
    const regs = []; let atual = null;
    (matriz || []).forEach(linha => {
      const cel = (linha || []).map(c => (c == null ? '' : c));
      const rots = [];
      cel.forEach((c, i) => {
        if (typeof c !== 'string') return;
        const t = c.trim(), comDoisPontos = /:$/.test(t), n = norm(t.replace(/:\s*$/, ''));
        if ((comDoisPontos || n === 'PAIS') && (MAPA_E.has(n) || MAPA_D.has(n))) rots.push({ i, n });
      });
      rots.forEach((r, k) => {
        const e = MAPA_E.get(r.n), d = MAPA_D.get(r.n);
        const chave = (e && d) ? (k === 0 ? e : d) : (e || d);
        const fim = k + 1 < rots.length ? rots[k + 1].i : cel.length;
        const vals = cel.slice(r.i + 1, fim).filter(v => v !== '' && v != null);
        if (chave === 'codigo') { atual = { _linha: regs.length + 1 }; regs.push(atual); }
        if (!atual) return;
        atual[chave] = chave === 'fone' ? vals.map(v => String(v).trim()).join(' ') : (vals.length ? vals[0] : '');
      });
    });
    return regs;
  }
  const _t = v => { if (v == null) return ''; if (v instanceof Date) return _iso(v); return String(v).trim(); };
  function _iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function _data(v) {
    if (v == null || v === '') return '';
    if (v instanceof Date) return _iso(v);
    if (typeof v === 'number') { const dt = new Date(Date.UTC(1899, 11, 30) + Math.round(v) * 86400000); return dt.getUTCFullYear() + '-' + String(dt.getUTCMonth() + 1).padStart(2, '0') + '-' + String(dt.getUTCDate()).padStart(2, '0'); }
    const s = String(v).trim(); let m;
    if ((m = s.match(/^(\d{4})-(\d{2})-(\d{2})/))) return m[1] + '-' + m[2] + '-' + m[3];
    if ((m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/))) return m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0');
    return '';
  }
  // Valores que o Domínio grava sozinho quando ninguém preenche: não são dado real, ficam em branco aqui.
  const PADRAO_ESCOLARIDADE = 'ENSINO FUNDAMENTAL', PADRAO_IMOVEL = 'PROPRIO QUITADO';

  function registroDeDominio(raw, origem) {
    const avisos = [], cod = _t(raw.codigo).replace(/\.0+$/, '');
    const d = cpfDig(_t(raw.doc)), pj = d.length === 14;
    const nomeOriginal = _t(raw.nome);
    const r = { id: 'd' + cod, codDominio: Number(cod) || null, nome: tratarNome(nomeOriginal, d), doc: d };
    const put = (k, v) => { v = tratar(k, v); if (v !== '' && v != null) r[k] = v; };
    put('endereco', _t(raw.endereco)); put('numero', _t(raw.numero).replace(/\.0+$/, '')); put('complemento', _t(raw.complemento)); put('bairro', _t(raw.bairro));
    const cidDom = _t(raw.cidade);
    if (/^\d+$/.test(cidDom)) avisos.push('Cidade com só números ("' + cidDom + '") — parece um CEP digitado no campo errado'); else put('cidade', cidDom);
    put('uf', _t(raw.uf)); put('pais', _t(raw.pais)); put('cep', _t(raw.cep)); put('email', _t(raw.email));
    const fone = dig(_t(raw.fone)); if (fone.length >= 8) put('fone', fone); else if (fone) avisos.push('Telefone sem número (só "' + fone + '")');
    const cel = dig(_t(raw.celular)); if (cel.length >= 8) put('celular', cel);
    const alug = Number(String(_t(raw.valorAluguel)).replace(',', '.')) || 0; if (alug > 0) r.valorAluguel = alug;
    if (!pj) {
      put('nascimento', _data(raw.nascimento)); put('sexo', _t(raw.sexo)); put('estadoCivil', _t(raw.estadoCivil)); put('regimeCasamento', _t(raw.regimeCasamento));
      put('conjuge', _t(raw.conjuge)); put('cpfConjuge', _t(raw.cpfConjuge)); put('nacionalidade', _t(raw.nacionalidade)); put('naturalidade', _t(raw.naturalidade));
      put('ufNaturalidade', _t(raw.ufNaturalidade)); put('pai', _t(raw.pai)); put('mae', _t(raw.mae)); put('formaEmancipacao', _t(raw.formaEmancipacao));
      if (norm(_t(raw.emancipado)) === 'SIM') r.emancipado = 'Sim';
      put('rg', _t(raw.rg)); put('orgaoEmissor', _t(raw.orgaoEmissor)); put('ufEmissao', _t(raw.ufEmissao)); put('dataEmissao', _data(raw.dataEmissao));
      put('tituloEleitoral', _t(raw.tituloEleitoral)); put('zonaEleitoral', _t(raw.zonaEleitoral).replace(/\.0+$/, '')); put('secaoEleitoral', _t(raw.secaoEleitoral));
      put('cnh', _t(raw.cnh)); put('ctps', _t(raw.ctps)); put('reservista', _t(raw.reservista));
      put('profissao', _t(raw.profissao)); put('identidadeProfissional', _t(raw.identidadeProfissional)); put('formacao', _t(raw.formacao)); put('nivelAcademico', _t(raw.nivelAcademico));
      const escol = _t(raw.escolaridade); if (escol && norm(escol) !== PADRAO_ESCOLARIDADE) r.escolaridade = escol;
      const imo = _t(raw.tipoImovel); if (imo && (norm(imo) !== PADRAO_IMOVEL || alug > 0)) r.tipoImovel = imo;
    }
    r.origem = origem || 'dominio';
    // conferências de qualidade (só avisam; nada é corrigido às escondidas)
    if (!d) avisos.push('Sem CPF/CNPJ no Domínio');
    else if (d.length === 11 && !cpfValido(d)) avisos.push('CPF com dígito verificador inválido: ' + fmtDoc(d));
    else if (d.length === 14 && !cnpjValido(d)) avisos.push('CNPJ com dígito verificador inválido: ' + fmtDoc(d));
    else if (d.length !== 11 && d.length !== 14) avisos.push('CPF/CNPJ com ' + d.length + ' dígitos: ' + _t(raw.doc));
    const nac = _t(raw.nacionalidade); if (nac && /^(s[aã]o paulo|rio|minas)/i.test(nac)) avisos.push('Nacionalidade parece cidade: "' + nac + '"');
    const org = _t(raw.orgaoEmissor); if (org && /^\d+$/.test(org)) avisos.push('Órgão emissor só com número: "' + org + '"');
    const sx = norm(_t(raw.sexo)), p1 = norm(nomeOriginal).split(' ')[0] || '';
    if (!pj && sx === 'MASCULINO' && /A$/.test(p1) && !/^(LUCA|JOSHUA|ANDREA|NIKITA|SASHA|COSTA|GARCIA|BARNABE|JONAS|ELIAS|MATIAS|TOBIAS)$/.test(p1)) avisos.push('Nome parece feminino, mas o Domínio marca "Masculino" (padrão do sistema)');
    return { rec: r, avisos };
  }

  // Junta o registro vindo do Domínio com o já existente: só completa campo vazio; diferença em campo preenchido vira divergência (não sobrescreve).
  function mesclar(atual, novo) {
    const rec = Object.assign({}, atual), preenchidos = [], divergencias = [];
    TODOS_CAMPOS.concat([['doc'], ['codDominio']]).forEach(c => {
      const k = c[0], nv = novo[k], av = rec[k];
      const vazio = x => x == null || x === '' || x === 0;
      if (vazio(nv)) return;
      if (vazio(av)) { rec[k] = nv; preenchidos.push(k); }
      else if (norm(av) !== norm(nv) && String(av) !== String(nv)) divergencias.push({ campo: k, atual: av, dominio: nv });
    });
    if (!rec.codDominio && novo.codDominio) rec.codDominio = novo.codDominio;
    return { rec, preenchidos, divergencias };
  }

  // ───────────────────────── gravação ─────────────────────────
  const temCache = () => typeof cccCache !== 'undefined';
  function todos(incluirExcluidos) {
    if (!temCache()) return [];
    const out = [];
    Object.keys(cccCache).forEach(k => {
      if (k.indexOf(PREFIXO) !== 0) return;
      const r = cccCache[k];
      if (r && typeof r === 'object' && r.id && (incluirExcluidos || !r.excluido)) out.push(r);
    });
    return out;
  }
  function porId(id) { if (!id || !temCache()) return null; const r = cccCache[PREFIXO + id]; return r && !r.excluido ? r : null; }
  function novoId() { return 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }
  function novoRegistro(p) { const a = agoraIso(); return Object.assign({ id: novoId(), pais: 'Brasil', criadoEm: a, criadoPor: quem(), atualizadoEm: a, atualizadoPor: quem() }, p || {}); }
  function salvarReg(rec) { rec.atualizadoEm = agoraIso(); rec.atualizadoPor = quem(); S.s(PREFIXO + rec.id, rec); _limparIdx(); return rec; }
  // Várias gravações de uma vez (importação). Confirma no servidor antes de atualizar o cache; se falhar, para e avisa — nada fica "meio gravado" sem aviso.
  async function gravarLote(pares) {
    if (typeof _supaClient === 'undefined' || !_supaClient) throw new Error('Sem conexão com o Supabase — nada foi gravado.');
    const ts = agoraIso(); let gravados = 0;
    for (let i = 0; i < pares.length; i += 40) {
      const lote = pares.slice(i, i + 40);
      const r = await _supaClient.from('dados_app').upsert(lote.map(p => ({ key: p[0], value: p[1], updated_at: ts }))).select('key,updated_at');
      if (r.error) throw new Error((r.error.message || 'erro do Supabase') + ' (gravou ' + gravados + ' de ' + pares.length + ')');
      const ups = {}; (r.data || []).forEach(x => { ups[x.key] = x.updated_at; });
      lote.forEach(p => { cccCache[p[0]] = p[1]; cccIdbSet(p[0], p[1]); cccLocalUpdatedAt[p[0]] = ups[p[0]] || ts; });
      gravados += lote.length;
    }
    cccIdbSet(CCC_META_KEY, cccLocalUpdatedAt); _limparIdx();
    return gravados;
  }

  // ───────────────────────── busca / ligação com as telas ─────────────────────────
  // Acha o sócio no cadastro: por id; por CPF/CNPJ; ou, sem CPF, pelo nome (só se houver UM com esse nome).
  function achar(q, regs) {
    q = q || {}; regs = regs || todos();
    if (q.id) { const r = regs.find(x => x.id === q.id); if (r) return r; }
    let nome = q.nome, doc = q.doc;
    if (nome) { const m = String(nome).match(/\s[—-]\s([\d.\/-]{11,18})\s*$/); if (m) { doc = doc || m[1]; nome = String(nome).replace(m[0], ''); } }
    const d = cpfDig(doc);
    if (d) {
      const l = regs.filter(x => cpfDig(x.doc) === d);
      if (l.length === 1) return l[0];
      if (l.length > 1 && nome) { const l2 = l.filter(x => nkey(x.nome) === nkey(nome)); if (l2.length === 1) return l2[0]; }
      if (l.length) return null;
    }
    const n = nkey(nome);
    if (n) { const l = regs.filter(x => nkey(x.nome) === n); if (l.length === 1 && (!d || !cpfDig(l[0].doc))) return l[0]; }
    return null;
  }
  // Acha ou cria (nunca sobrescreve campo preenchido; só completa CPF/nascimento que estavam vazios).
  // Se já existe alguém com o mesmo nome e outro CPF (ou vários com o mesmo nome e a tela não tem CPF), NÃO cria: devolve { conflito } para a tela avisar.
  function garantir(dados) {
    dados = dados || {};
    const nomeN = nkey(dados.nome);
    if (!nomeN) return null;
    const d = cpfDig(dados.doc), nasc = _data(dados.nascimento);
    const r = achar({ doc: dados.doc, nome: dados.nome });
    if (r) {
      const novo = Object.assign({}, r); let mudou = false;
      if (!cpfDig(novo.doc) && d) { novo.doc = d; mudou = true; }
      if (!novo.nascimento && nasc) { novo.nascimento = nasc; mudou = true; }
      if (mudou) salvarReg(novo);
      return { rec: mudou ? novo : r, criado: false, preenchido: mudou };
    }
    const mesmoNome = todos().filter(x => nkey(x.nome) === nomeN);
    if (mesmoNome.length) {
      const x = mesmoNome[0];
      return { conflito: mesmoNome.length > 1 && !d ? 'há mais de um sócio chamado "' + x.nome + '" no Cadastro de Sócios e aqui não há CPF para saber qual é'
        : 'já existe "' + x.nome + '" no Cadastro de Sócios' + (cpfDig(x.doc) ? ' com outro CPF (' + fmtDoc(x.doc) + ')' : '') };
    }
    // foi excluído do cadastro e voltou a aparecer numa tela (ex.: salvo de novo no Lucros): recupera a ficha antiga em vez de criar outra
    const rx = achar({ doc: dados.doc, nome: dados.nome }, todos(true).filter(x => x.excluido));
    if (rx) { const rr = Object.assign({}, rx, { excluido: false }); delete rr.excluidoEm; delete rr.excluidoPor; salvarReg(rr); return { rec: rr, criado: false, restaurado: true }; }
    const rec = novoRegistro({ nome: tratarNome(dados.nome, d), doc: d, nascimento: nasc, origem: dados.origem || 'tela' });
    delete rec.pais;   // veio só de uma tela (nome/CPF): o país do endereço não é conhecido
    salvarReg(rec);
    return { rec, criado: true };
  }
  function sugestoes(txt, limite) {
    const q = norm(txt); if (q.length < 2) return [];
    const idx = indice(todos());
    return todos().filter(r => norm(r.nome).includes(q)).sort((a, b) => norm(a.nome).localeCompare(norm(b.nome), 'pt-BR')).slice(0, limite || 15)
      .map(r => ({ id: r.id, nome: r.nome, doc: fmtDoc(r.doc), empresas: (idx.vinc.get(r.id) || []).map(v => v.empresa) }));
  }
  const PREP_FEM = /^(rua|r\.?|avenida|av\.?|alameda|al\.?|travessa|tv\.?|trav\.?|pra[cç]a|p[cç]a\.?|estrada|estr\.?|rodovia|rod\.?|vila|via|ladeira|marginal)$/i;
  function enderecoTexto(r) {
    if (!r || !r.endereco) return '';
    const prim = String(r.endereco).split(' ')[0];
    const partes = [r.endereco + (r.numero ? ', nº ' + r.numero : '') + (r.complemento ? ', ' + r.complemento : ''), r.bairro, (r.cidade || '') + (r.uf ? '/' + r.uf : ''), r.cep ? 'CEP ' + fmtCep(r.cep) : ''].filter(x => x && String(x).trim() && String(x).trim() !== '/');
    return (PREP_FEM.test(prim) ? 'na ' : 'no ') + partes.join(', ');
  }

  // Quais campos faltam para o cadastro ficar completo (usado na lista)
  function faltas(r) {
    const f = [], pj = tipoDoc(r.doc) === 'J';
    if (!cpfDig(r.doc)) f.push('CPF/CNPJ');
    if (!r.cep) f.push('CEP'); if (!r.endereco) f.push('Endereço'); if (!r.numero) f.push('Número'); if (!r.cidade) f.push('Cidade'); if (!r.uf) f.push('UF');
    if (!pj) { if (!r.nascimento) f.push('Nascimento'); if (!r.estadoCivil) f.push('Estado civil'); }
    return f;
  }

  // Nome que não dá para cadastrar sozinho: ilegível ("??????"), só iniciais ("D. S. DE O. FRANCA") ou sem letras
  function nomeInvalido(nome) {
    const s = String(nome == null ? '' : nome).trim();
    if (!/[A-Za-zÀ-ÿ]{2}/.test(s.replace(/\*/g, ''))) return 'sem nome legível';
    if (/[?]{2,}/.test(s)) return 'nome ilegível';
    const iniciais = s.split(/\s+/).filter(t => !/^(de|da|do|das|dos|e)$/i.test(t) && /^[A-Za-zÀ-ÿ]\.?$/.test(t)).length;
    return iniciais >= 2 ? 'nome abreviado (só iniciais)' : '';
  }
  // Quantos dígitos diferem entre dois CPF/CNPJ do mesmo tamanho (99 = não comparável)
  const digDif = (a, b) => { a = cpfDig(a); b = cpfDig(b); if (!a || !b || a.length !== b.length) return 99; let n = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) n++; return n; };

  // Nomes parecidos (mesmas palavras, ignorando "de/da/do/e" e letras soltas): evita criar de novo quem já está no cadastro com o nome escrito um pouco diferente
  const _STOP = new Set(['DE', 'DA', 'DO', 'DAS', 'DOS', 'E', 'DEL', 'DELLA', 'VAN', 'VON', 'DER', 'Y']);
  const _tok = t => norm(t).replace(/[^A-Z0-9 ]/g, ' ').split(' ').filter(x => x.length > 1 && !_STOP.has(x));
  function nomesParecidos(nome, regs) {
    const a = _tok(nome); if (a.length < 2) return [];
    const na = nkey(nome);
    return regs.filter(r => {
      if (nkey(r.nome) === na) return false;
      const b = _tok(r.nome); if (b.length < 2) return false;
      const sb = new Set(b); let inter = 0; a.forEach(x => { if (sb.has(x)) inter++; });
      return inter >= 2 && inter / Math.min(a.length, b.length) >= 0.66;
    }).slice(0, 3);
  }

  // ───────────────────────── vínculos com as empresas ─────────────────────────
  function empresasTodas() { try { return (typeof S.empsRaw === 'function' ? S.empsRaw() : (S.g('emps') || [])) || []; } catch (e) { return []; } }
  function lucRows(eid) { try { return (typeof root.lucSocGet === 'function' ? root.lucSocGet(eid) : (S.g('luc_soc2_' + eid) || [])) || []; } catch (e) { return []; } }
  function pctLuc(soc) {
    const pct = soc && soc.pct;
    if (!pct || typeof pct !== 'object') return soc && soc.pct_ant != null ? numPct(soc.pct_ant) : null;
    const ano = String((typeof root.lucCurrentAno !== 'undefined' && root.lucCurrentAno) || new Date().getFullYear());
    const f = String((typeof S.fechAtual === 'function' && S.fechAtual()) || '').slice(0, 7);
    if (f && pct[f] != null) return numPct(pct[f]);
    const ks = Object.keys(pct).filter(k => k.indexOf(ano) === 0).sort();
    for (let i = ks.length - 1; i >= 0; i--) if (pct[ks[i]] != null) return numPct(pct[ks[i]]);
    const all = Object.keys(pct).sort();
    return all.length ? numPct(pct[all[all.length - 1]]) : null;
  }
  const situacaoEmp = e => { const t = (e.fechamentoStatus && e.fechamentoStatus.tipo) || 'ativo'; return { ativo: 'Ativa', saida: 'Saída', extincao: 'Extinta', bloqueio: 'Bloqueada' }[t] || t; };
  // Monta, de uma vez só, a ligação de cada sócio do cadastro com as empresas (Cadastro de Empresas + Lucros / Dividendos).
  // O resultado fica guardado por 1,5 s (a lista, a ficha e as sugestões pedem várias vezes seguidas); salvar ou abrir a tela limpa.
  let _idxC = { t: 0, n: -1, v: null };
  const _limparIdx = () => { _idxC = { t: 0, n: -1, v: null }; };
  function indice(regs) {
    regs = regs || todos();
    const t = Date.now();
    if (_idxC.v && t - _idxC.t < 1500 && _idxC.n === regs.length) return _idxC.v;
    const v = _indice(regs); _idxC = { t, n: regs.length, v }; return v;
  }
  function _indice(regs) {
    const porIdM = new Map(regs.map(r => [r.id, r])), porDoc = new Map(), porNome = new Map();
    regs.forEach(r => {
      const d = cpfDig(r.doc); if (d) { if (!porDoc.has(d)) porDoc.set(d, []); porDoc.get(d).push(r); }
      const n = nkey(r.nome); if (n) { if (!porNome.has(n)) porNome.set(n, []); porNome.get(n).push(r); }
    });
    const quemE = (id, doc, nome) => {
      if (id && porIdM.has(id)) return porIdM.get(id);
      const d = cpfDig(doc);
      if (d) { const l = porDoc.get(d); if (l && l.length === 1) return l[0]; if (l && l.length > 1) { const n = nkey(nome); const l2 = l.filter(x => nkey(x.nome) === n); return l2.length === 1 ? l2[0] : null; } }
      const l = porNome.get(nkey(nome));
      if (l && l.length === 1 && (!d || !cpfDig(l[0].doc))) return l[0];
      return null;
    };
    const vinc = new Map(), naoLigados = [];
    const pega = (reg, emp) => {
      if (!vinc.has(reg.id)) vinc.set(reg.id, []);
      const lista = vinc.get(reg.id); let v = lista.find(x => x.eid === emp.eid);
      if (!v) { v = { eid: emp.eid, empresa: emp.nome, cnpj: emp.cnpj || '', situacao: situacaoEmp(emp), qualificacao: '', entrada: '', pctRfb: null, pctLuc: null, fontes: [] }; lista.push(v); }
      return v;
    };
    empresasTodas().forEach(emp => {
      (emp.sociosRfb || []).forEach(r => {
        const reg = quemE(r.socioId, '', r.nome);
        if (!reg) { naoLigados.push({ fonte: 'rfb', emp, nome: r.nome, doc: '', pct: numPct(r.percentual) }); return; }
        const v = pega(reg, emp); v.fontes.push('Cadastro de Empresas'); v.qualificacao = v.qualificacao || r.qualificacao || ''; v.entrada = v.entrada || r.entrada || ''; v.pctRfb = numPct(r.percentual);
      });
      lucRows(emp.eid).forEach(l => {
        if (/tesouraria/i.test(String(l.nome || ''))) return;
        const reg = quemE('', l.doc, l.nome);
        if (!reg) { naoLigados.push({ fonte: 'lucros', emp, nome: l.nome, doc: l.doc || '', pct: pctLuc(l) }); return; }
        const v = pega(reg, emp); v.fontes.push('Lucros / Dividendos'); v.pctLuc = pctLuc(l);
      });
    });
    return { vinc, naoLigados, quemE };
  }
  const pctExibido = v => (v.pctRfb != null ? v.pctRfb : v.pctLuc);
  const pctDiverge = v => v.pctRfb != null && v.pctLuc != null && Math.abs(v.pctRfb - v.pctLuc) > 0.01;

  // ───────────────────────── tela ─────────────────────────
  const COL0 = () => ({ nome: '', doc: '', docV: '', cid: '', cidV: '', email: '', emailV: '', cel: '', celV: '', emp: '', empSel: '', cad: '' });
  const ST = { view: 'lista', id: null, rec: null, novo: false, sujo: false, busca: '', filtro: 'todos', pendente: '', cepUlt: '', deFora: false, col: COL0(), vars: [], padrao: null };
  const raiz = () => document.getElementById('sociosRoot');
  function estilo() {
    if (document.getElementById('sociosCss')) return;
    const s = document.createElement('style'); s.id = 'sociosCss';
    s.textContent = '#sociosRoot .sg{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px 14px}#sociosRoot .s2{grid-column:span 2}#sociosRoot .s4{grid-column:1/-1}'
      + '@media(max-width:1100px){#sociosRoot .sg{grid-template-columns:repeat(2,minmax(0,1fr))}#sociosRoot .s4{grid-column:1/-1}}'
      + '#sociosRoot .sg .fg{margin:0}#sociosRoot tr.slin{cursor:pointer}#sociosRoot tr.slin:hover td{background:var(--bg)}'
      + '#sociosRoot .sbadge{display:inline-block;padding:1px 7px;border-radius:9px;font-size:10.5px;font-weight:700;letter-spacing:.02em}';
    document.head.appendChild(s);
  }

  function abrir() {
    const el = raiz(); if (!el) return;
    estilo(); _limparIdx();
    if (ST.pendente) { const id = ST.pendente; ST.pendente = ''; ST.deFora = true; abrirFicha(id); return; }
    ST.deFora = false; ST.view = 'lista'; renderLista();
  }
  function irPara(id) { ST.pendente = id; if (typeof root.goPage === 'function') root.goPage('socios'); else abrir(); }
  function voltar() { if (typeof root._navVoltar === 'function') root._navVoltar(); else if (typeof root.goPage === 'function') root.goPage('home'); }

  // ── lista ──
  const OPC_CAD = [['', 'Todos'], ['ok', 'Completo'], ['inc', 'Incompleto'], ['f:CPF/CNPJ', 'Falta CPF/CNPJ'], ['f:CEP', 'Falta CEP'], ['f:Endereço', 'Falta endereço'], ['f:Número', 'Falta número'], ['f:Cidade', 'Falta cidade'], ['f:UF', 'Falta UF'], ['f:Nascimento', 'Falta nascimento'], ['f:Estado civil', 'Falta estado civil']];
  const OPC_TIPO = [['todos', 'Todos'], ['pf', 'Só pessoas (CPF)'], ['pj', 'Só empresas (CNPJ)'], ['exc', 'Excluídos (para recuperar)']];
  const OPC_V = [['', 'Todos'], ['v', 'Vazios'], ['p', 'Preenchidos']];
  const OPC_VC = [['', 'Todos'], ['v', 'Cidade vazia'], ['u', 'UF vazia'], ['p', 'Preenchidos']];
  function renderLista() {
    const el = raiz(); if (!el) return;
    ST.view = 'lista';
    const C = ST.col;
    let lote = null; try { lote = podeExcluir() ? planejarLote() : null; } catch (e) { console.warn('Padronizar nomes', e); }
    const opts = (lista, atual) => lista.map(o => '<option value="' + H(o[0]) + '"' + (atual === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('');
    // Filtro embaixo de cada título (padrão do site: todas as colunas têm filtro, sempre abaixo dos títulos)
    const caixa = (k, ph, estilo, off) => '<input class="si" id="socF_' + k + '" placeholder="' + ph + '" value="' + H(C[k]) + '" oninput="Socios._col(\'' + k + '\',this.value)" style="' + (estilo || 'width:100%') + ';font-size:11px"' + (off ? ' disabled' : '') + '>';
    const th = (corpo, extra) => '<th style="background:var(--ink2);padding:3px 4px;text-transform:none;font-weight:400;' + (extra || '') + '">' + corpo + '</th>';
    // coluna com seletor "Todos / Vazios / Preenchidos" ao lado do campo de busca (mesmo jeito da coluna Empresas)
    const par = (k, vk, opc, dica) => th('<div style="display:flex;gap:4px"><select class="si" id="socF_' + vk + '" title="' + dica + '" onchange="Socios._col(\'' + vk + '\',this.value)" style="width:88px;font-size:11px">' + opts(opc, C[vk]) + '</select>' + caixa(k, '🔎', 'flex:1;min-width:60px;width:auto', C[vk] === 'v') + '</div>');
    const filtros = '<tr class="pdf-pular">' + th(caixa('nome', '🔎'))
      + par('doc', 'docV', OPC_V, 'Mostrar só quem está com o CPF/CNPJ vazio ou só quem tem preenchido')
      + par('cid', 'cidV', OPC_VC, 'Mostrar só quem está com a cidade (ou a UF) vazia ou só quem tem preenchido')
      + par('email', 'emailV', OPC_V, 'Mostrar só quem está com o e-mail vazio ou só quem tem preenchido')
      + par('cel', 'celV', OPC_V, 'Mostrar só quem está com o celular vazio ou só quem tem preenchido')
      + th('<div style="display:flex;gap:4px"><select class="si" id="socF_empSel" onchange="Socios._col(\'empSel\',this.value)" style="width:auto;font-size:11px">' + opts([['', 'Todas'], ['com', 'Com empresa'], ['sem', 'Sem empresa']], C.empSel) + '</select>' + caixa('emp', '🔎 empresa', 'flex:1;min-width:90px;width:auto') + '</div>')
      + th('<select class="si" id="socF_cad" onchange="Socios._col(\'cad\',this.value)" style="width:100%;font-size:11px">' + opts(OPC_CAD, C.cad) + '</select>')
      + th('<button type="button" class="btn bo bsm" style="padding:2px 8px;font-size:11px" title="Limpar todos os filtros" onclick="Socios._limpar()">✕</button>', 'text-align:center') + '</tr>';
    el.innerHTML = '<div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:6px;padding-right:72px">'
      + '<button class="btn bo bsm" onclick="Socios.voltar()">‹ Voltar</button>'
      + '<div class="ptitle" style="margin:0">Cadastro de Sócios</div><span id="socContador" style="font-size:12px;color:var(--slate)"></span></div>'
      + '<div class="psub">Clique em um sócio para ver e editar a ficha completa. Aqui ficam os dados pessoais; a participação em cada empresa aparece no fim da ficha. Use os campos embaixo de cada título para filtrar.</div>'
      + '<div style="margin:10px 0 12px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">'
      + '<input class="si" id="socBusca" placeholder="🔎 Buscar nome, CPF/CNPJ, cidade ou empresa..." style="width:320px" value="' + H(ST.busca) + '" oninput="Socios._busca(this.value)">'
      + '<select class="fi" id="socFiltro" style="width:auto" onchange="Socios._filtro(this.value)">' + opts(OPC_TIPO, ST.filtro) + '</select>'
      + '<button class="btn bp bsm" onclick="Socios.novo()">＋ Novo sócio</button>'
      + '<button class="btn bo bsm" onclick="Socios.importarDominio()" title="Importa a planilha Cadastro de Sócios do Domínio (Excel)">Importar do Domínio</button>'
      + '<button class="btn bo bsm" onclick="Socios.conferir()" title="Compara o cadastro com os sócios que já estão nas telas de Empresas, Lucros e DIRPF">Conferir com as telas</button>'
      + (lote && lote.socios ? '<button class="btn bo bsm" onclick="Socios.padronizarLote()" title="Coloca em todas as telas a escrita do Cadastro de Sócios nos nomes que só diferem em maiúscula, acento ou pontuação">Padronizar nomes (' + lote.socios + ')</button>' : '')
      + '<input type="file" id="socArquivo" accept=".xlsx,.xls" style="display:none" onchange="Socios._arquivo(this)"></div>'
      + '<div class="tw" style="overflow-x:auto;max-height:calc(100vh - 250px);overflow-y:auto"><table class="data" style="width:100%"><thead style="position:sticky;top:0;z-index:4"><tr style="background:var(--ink2)">'
      + ['Nome', 'CPF / CNPJ', 'Cidade / UF', 'E-mail', 'Celular', 'Empresas', 'Cadastro', ''].map(h => '<th style="background:var(--ink2);color:#fff;white-space:nowrap">' + h + '</th>').join('')
      + '</tr>' + filtros + '</thead><tbody id="socCorpo"></tbody></table></div>';
    renderCorpo();
  }
  function renderCorpo() {
    const corpo = document.getElementById('socCorpo'); if (!corpo) return;
    const exc = ST.filtro === 'exc', C = ST.col;
    const regs = todos(), idx = indice(regs), q = norm(ST.busca), qd = dig(ST.busca);
    let lista = (exc ? todos(true).filter(r => r.excluido) : regs).map(r => ({ r, v: idx.vinc.get(r.id) || [], f: faltas(r) }));
    lista = lista.filter(x => {
      const pj = tipoDoc(x.r.doc) === 'J';
      switch (ST.filtro) { case 'pf': return !pj; case 'pj': return pj; case 'com': return x.v.length > 0; case 'sem': return x.v.length === 0; case 'inc': return x.f.length > 0; default: return true; }
    });
    if (q) lista = lista.filter(x => norm([x.r.nome, x.r.cidade, x.r.email, x.v.map(v => v.empresa).join(' ')].join(' ')).includes(q) || (qd.length >= 3 && cpfDig(x.r.doc).includes(qd)));
    // filtros de cada coluna (valem todos juntos)
    const F = { nome: norm(C.nome), doc: norm(C.doc), docD: dig(C.doc), cid: norm(C.cid), email: norm(C.email), cel: norm(C.cel), celD: dig(C.cel), emp: norm(C.emp) };
    lista = lista.filter(x => {
      const r = x.r;
      if (F.nome && !norm(r.nome).includes(F.nome)) return false;
      if (F.doc && !(F.docD ? cpfDig(r.doc).includes(F.docD) : norm(fmtDoc(r.doc)).includes(F.doc))) return false;
      if (F.cid && !norm([r.cidade, r.uf].filter(Boolean).join(' / ')).includes(F.cid)) return false;
      if (F.email && !norm(r.email).includes(F.email)) return false;
      if (F.cel && !(F.celD ? dig(r.celular).includes(F.celD) : norm(r.celular).includes(F.cel))) return false;
      if (C.empSel === 'com' && !x.v.length) return false;
      if (C.empSel === 'sem' && x.v.length) return false;
      if (F.emp && !norm(x.v.map(v => v.empresa).join(' ')).includes(F.emp)) return false;
      // vazios / preenchidos (campo sem nada, sem contar espaços)
      const vz = { doc: !dig(r.doc), cid: !String(r.cidade || '').trim(), uf: !String(r.uf || '').trim(), email: !String(r.email || '').trim(), cel: !dig(r.celular) };
      if ((C.docV === 'v' && !vz.doc) || (C.docV === 'p' && vz.doc)) return false;
      if ((C.cidV === 'v' && !vz.cid) || (C.cidV === 'u' && !vz.uf) || (C.cidV === 'p' && (vz.cid || vz.uf))) return false;
      if ((C.emailV === 'v' && !vz.email) || (C.emailV === 'p' && vz.email)) return false;
      if ((C.celV === 'v' && !vz.cel) || (C.celV === 'p' && vz.cel)) return false;
      if (C.cad === 'ok' && x.f.length) return false;
      if (C.cad === 'inc' && !x.f.length) return false;
      if (C.cad.indexOf('f:') === 0 && x.f.indexOf(C.cad.slice(2)) < 0) return false;
      return true;
    });
    lista.sort((a, b) => norm(a.r.nome).localeCompare(norm(b.r.nome), 'pt-BR'));
    const c = document.getElementById('socContador');
    if (c) c.textContent = exc ? lista.length + ' sócio(s) excluído(s) — use “Restaurar” para recuperar' : lista.length + ' de ' + regs.length + ' sócios · ' + regs.filter(r => (idx.vinc.get(r.id) || []).length).length + ' com empresa';
    if (!lista.length) { corpo.innerHTML = '<tr><td colspan="8" style="padding:22px;text-align:center;color:var(--slate)">' + (exc ? 'Nenhum sócio excluído.' : regs.length ? 'Nenhum sócio encontrado com esse filtro.' : 'Nenhum sócio cadastrado ainda. Use “Importar do Domínio” ou “＋ Novo sócio”.') + '</td></tr>'; return; }
    corpo.innerHTML = lista.map(x => {
      const r = x.r, pj = tipoDoc(r.doc) === 'J', n = x.v.length;
      const emps = n ? x.v.slice(0, 2).map(v => v.empresa).join(' · ') + (n > 2 ? ' · +' + (n - 2) : '') : '<span style="color:var(--slate)">—</span>';
      const cad = exc ? '<span class="sbadge" style="background:#FEE2E2;color:#991B1B" title="Excluído por ' + H(r.excluidoPor || '—') + '">excluído ' + H(fmtData(String(r.excluidoEm || '').slice(0, 10)) || '') + '</span>'
        : x.f.length ? '<span class="sbadge" style="background:#FEF3C7;color:#92400E" title="Falta: ' + H(x.f.join(', ')) + '">faltam ' + x.f.length + '</span>' : '<span class="sbadge" style="background:#DCFCE7;color:#166534">completo</span>';
      const acao = exc ? '<button type="button" class="btn bo bsm" title="Recuperar este sócio" onclick="event.stopPropagation();Socios.restaurar(\'' + H(r.id) + '\')">Restaurar</button>'
        : '<button type="button" class="btn bd bsm" title="Excluir este sócio do cadastro" onclick="event.stopPropagation();Socios.pedirExclusao(\'' + H(r.id) + '\')">🗑</button>';
      return '<tr' + (exc ? '' : ' class="slin" onclick="Socios.abrirFicha(\'' + H(r.id) + '\')"') + '><td style="font-weight:600">' + H(r.nome) + (pj ? ' <span class="sbadge" style="background:#E0E7FF;color:#3730A3">empresa</span>' : '') + '</td>'
        + '<td style="font-family:var(--mono);font-size:12px;white-space:nowrap">' + H(fmtDoc(r.doc) || '—') + '</td>'
        + '<td>' + H([r.cidade, r.uf].filter(Boolean).join(' / ') || '—') + '</td><td>' + H(r.email || '—') + '</td><td style="white-space:nowrap">' + H(r.celular || '—') + '</td>'
        + '<td style="font-size:12px" title="' + H(x.v.map(v => v.empresa).join('\n')) + '">' + (n ? '<b>' + n + '</b> · ' : '') + emps + '</td><td>' + cad + '</td><td style="text-align:center;white-space:nowrap">' + acao + '</td></tr>';
    }).join('');
  }
  const _busca = v => { ST.busca = v; renderCorpo(); };
  const _filtro = v => { ST.filtro = v; renderCorpo(); };
  const _col = (k, v) => {
    ST.col[k] = v;
    // "Vazios" não combina com texto digitado no mesmo campo: limpa e desliga o campo de busca daquela coluna
    if (/V$/.test(k)) { const base = k.slice(0, -1), inp = document.getElementById('socF_' + base); if (inp) { if (v === 'v') { inp.value = ''; ST.col[base] = ''; } inp.disabled = v === 'v'; } }
    renderCorpo();
  };
  const _limpar = () => { ST.col = COL0(); ST.busca = ''; ST.filtro = 'todos'; renderLista(); };

  // ── ficha ──
  function novo() { ST.novo = true; ST.id = null; ST.rec = novoRegistro({}); ST.sujo = false; ST.cepUlt = ''; renderFicha(); }
  function abrirFicha(id) {
    const r = porId(id); if (!r) { aviso('Sócio não encontrado.', 'err'); renderLista(); return; }
    ST.novo = false; ST.id = id; ST.rec = JSON.parse(JSON.stringify(r)); ST.sujo = false; ST.cepUlt = dig(r.cep);
    estilo(); renderFicha();
  }
  function campoHtml(c, rec) {
    const k = c[0], rot = c[1], tipo = c[2], larg = c[4], pf = c[5] === 'pf';
    const opcoes = Array.isArray(c[5]) ? c[5] : c[6];
    let v = rec[k] == null ? '' : rec[k];
    if (k === 'doc' || k === 'cpfConjuge') v = fmtDoc(v);
    const cls = 'fg' + (larg === 2 ? ' s2' : larg === 4 ? ' s4' : '') + (pf ? ' spf' : '');
    let inp;
    if (tipo === 'select') {
      const lista = opcoes.slice(); if (v && lista.indexOf(v) < 0) lista.push(v);
      inp = '<select class="fi" data-k="' + k + '">' + lista.map(o => '<option value="' + H(o) + '"' + (o === v ? ' selected' : '') + '>' + (o || '— selecione —') + '</option>').join('') + '</select>';
    } else if (tipo === 'textarea') inp = '<textarea class="fi" data-k="' + k + '" rows="3" style="width:100%;resize:vertical"></textarea>';
    else if (tipo === 'date') inp = '<input class="fi" type="date" data-k="' + k + '" value="' + H(v) + '">';
    else if (tipo === 'cep') inp = '<div style="display:flex;gap:6px"><input class="fi" id="socCep" data-k="cep" maxlength="9" inputmode="numeric" placeholder="00000-000" value="' + H(v) + '" style="flex:1;min-width:0">'
      + '<button type="button" class="btn bp bsm" onclick="Socios.buscarCep()" style="white-space:nowrap" title="Preenche endereço, bairro, cidade e UF pelo CEP">Buscar endereço</button></div><div id="socCepStatus" style="font-size:11.5px;min-height:16px;margin-top:3px"></div>';
    else inp = '<input class="fi" data-k="' + k + '" value="' + H(k === 'valorAluguel' && v !== '' ? Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2 }) : v) + '"' + (k === 'doc' || k === 'cpfConjuge' ? ' inputmode="numeric" maxlength="18" placeholder="000.000.000-00"' : '') + '>';
    return '<div class="' + cls + '"><label class="fl">' + H(rot) + '</label>' + inp + (k === 'doc' ? '<div id="socDocStatus" style="font-size:11.5px;min-height:16px;margin-top:3px"></div>' : '') + '</div>';
  }
  function renderFicha() {
    const el = raiz(); if (!el) return;
    ST.view = 'ficha';
    const rec = ST.rec, pj = tipoDoc(rec.doc) === 'J';
    const vin = ST.novo ? [] : ((indice(todos()).vinc.get(rec.id)) || []);
    el.innerHTML = '<div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:14px;padding-right:72px">'
      + '<button class="btn bo bsm" onclick="Socios.fechar()">' + (ST.deFora ? '‹ Voltar' : '‹ Voltar à lista de sócios') + '</button>'
      + '<div class="ptitle" style="margin:0" id="socTitulo">' + H(ST.novo ? 'Novo sócio' : rec.nome) + '</div>'
      + '<span id="socTipo" class="sbadge" style="background:#E0E7FF;color:#3730A3;display:' + (pj ? 'inline-block' : 'none') + '">empresa (CNPJ)</span>'
      + '<span style="flex:1"></span><button class="btn bp" onclick="Socios.salvarFicha()">Salvar</button>'
      + (ST.novo ? '' : '<button class="btn bd" onclick="Socios.excluir()" title="Excluir este sócio do Cadastro de Sócios (avisa antes se ele está em outras telas)">🗑 Excluir</button>') + '</div>'
      + '<div style="background:var(--white);border:0.5px solid var(--border);border-radius:var(--r2);padding:20px 24px;box-shadow:var(--shadow)">'
      + GRUPOS.map((g, i) => '<div class="sh"' + (i === 0 ? ' style="margin-top:0;padding-top:0;border-top:none"' : '') + '>' + g.titulo + '</div><div class="sg' + (g.pf ? ' spf' : '') + '">' + g.campos.map(c => campoHtml(c, rec)).join('') + '</div>').join('')
      + '<div class="sh">Empresas em que é sócio</div>' + vinculosHtml(vin, ST.novo)
      + '<div class="sh">Nome em cada tela</div>' + nomesHtml(rec, ST.novo) + '</div>';
    const ta = el.querySelector('textarea[data-k="obs"]'); if (ta) ta.value = rec.obs || '';
    aplicarPJ();
    if (!el._socL) {
      el._socL = true;
      el.addEventListener('input', e => { const k = e.target && e.target.dataset && e.target.dataset.k; if (!k) return; ST.sujo = true; mascara(e.target, k); });
      el.addEventListener('change', e => {
        const k = e.target && e.target.dataset && e.target.dataset.k; if (!k) return; ST.sujo = true;
        if (e.target.tagName === 'SELECT' || e.target.type === 'date') return;
        const v = tratar(k, e.target.value, k === 'nome' ? cpfDig((el.querySelector('[data-k="doc"]') || {}).value) : undefined);
        e.target.value = (k === 'doc' || k === 'cpfConjuge') ? fmtDoc(v) : (k === 'valorAluguel' && v !== '' ? Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2 }) : v);
        if (k === 'doc') { statusDoc(); aplicarPJ(); }
      });
    }
    statusDoc();
  }
  function vinculosHtml(vin, novo) {
    if (novo) return '<div style="color:var(--slate);font-size:13px">Salve o sócio primeiro. A participação aparece aqui quando a pessoa é ligada a uma empresa (no Cadastro de Empresas, escolhendo o sócio na lista).</div>';
    if (!vin.length) return '<div style="color:var(--slate);font-size:13px">Este sócio não aparece em nenhuma empresa. Para ligar, abra o Cadastro de Empresas e escolha o nome dele na lista de sócios da empresa.</div>';
    const linhas = vin.slice().sort((a, b) => norm(a.empresa).localeCompare(norm(b.empresa), 'pt-BR')).map(v => {
      const p = pctExibido(v), div = pctDiverge(v);
      return '<tr><td style="font-weight:600"><a href="#" onclick="Socios.abrirEmpresa(\'' + H(v.eid) + '\');return false" style="color:var(--teal)">' + H(v.empresa) + '</a></td>'
        + '<td style="font-family:var(--mono);font-size:12px;white-space:nowrap">' + H(fmtDoc(v.cnpj)) + '</td><td>' + H(v.qualificacao || '—') + '</td>'
        + '<td style="text-align:right;font-family:var(--mono)"><b>' + fmtPct(p) + '</b>' + (div ? ' <span title="Cadastro de Empresas: ' + fmtPct(v.pctRfb) + ' · Lucros / Dividendos: ' + fmtPct(v.pctLuc) + '" style="color:#B45309;cursor:help">⚠ diverge</span>' : '') + '</td>'
        + '<td>' + H(fmtData(v.entrada) || '—') + '</td><td>' + H(v.situacao) + '</td><td style="font-size:12px;color:var(--slate)">' + H(v.fontes.join(' · ')) + '</td></tr>';
    }).join('');
    return '<div class="tw" style="overflow-x:auto"><table class="data" style="width:100%"><thead><tr style="background:var(--ink2)">'
      + ['Empresa', 'CNPJ', 'Qualificação', 'Participação', 'Entrada', 'Situação', 'Cadastrado em'].map((h, i) => '<th style="background:var(--ink2);color:#fff;white-space:nowrap' + (i === 3 ? ';text-align:right' : '') + '">' + h + '</th>').join('')
      + '</tr></thead><tbody>' + linhas + '</tbody></table></div>';
  }
  function aplicarPJ() {
    const el = raiz(); if (!el) return;
    const d = el.querySelector('[data-k="doc"]'), pj = tipoDoc(d ? d.value : ST.rec.doc) === 'J';
    el.querySelectorAll('.spf').forEach(x => { x.style.display = pj ? 'none' : ''; });
    el.querySelectorAll('.sh').forEach(h => { const nx = h.nextElementSibling; if (nx && nx.classList.contains('spf') && nx.classList.contains('sg')) h.style.display = pj ? 'none' : ''; });
    const b = document.getElementById('socTipo'); if (b) b.style.display = pj ? 'inline-block' : 'none';
  }
  function statusDoc() {
    const el = document.getElementById('socDocStatus'), d = document.querySelector('#sociosRoot [data-k="doc"]'); if (!el || !d) return;
    const x = cpfDig(d.value);
    if (!x) { el.textContent = ''; return; }
    const ok = x.length === 11 ? cpfValido(x) : x.length === 14 ? cnpjValido(x) : false;
    el.style.color = ok ? '#16a34a' : '#dc2626';
    el.textContent = ok ? (x.length === 11 ? '✓ CPF válido' : '✓ CNPJ válido') : (x.length === 11 ? 'CPF inválido — confira os números' : x.length === 14 ? 'CNPJ inválido — confira os números' : 'Faltam números');
  }
  function mascara(inp, k) {
    if (k === 'doc' || k === 'cpfConjuge') {
      inp.value = maskDoc(dig(inp.value).slice(0, k === 'doc' ? 14 : 11));
      if (k === 'doc') { statusDoc(); aplicarPJ(); }
    } else if (k === 'cep') {
      const d = dig(inp.value).slice(0, 8); inp.value = d.length > 5 ? d.slice(0, 5) + '-' + d.slice(5) : d;
      if (d.length === 8 && d !== ST.cepUlt) { ST.cepUlt = d; buscarCep(); }   // CEP completo digitado: busca o endereço sozinho
    }
  }
  async function buscarCep() {
    const el = document.getElementById('socCep'), st = document.getElementById('socCepStatus'); if (!el) return;
    const msg = (t, cor) => { if (st) { st.textContent = t; st.style.color = cor || 'var(--slate)'; } };
    const cep = dig(el.value);
    if (cep.length !== 8) { msg('O CEP precisa ter 8 números.', '#dc2626'); return; }
    ST.cepUlt = cep; msg('Buscando endereço…');
    try {
      const r = await fetch('https://viacep.com.br/ws/' + cep + '/json/');
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const d = await r.json();
      if (d.erro) { msg('CEP não encontrado. Confira os números ou preencha o endereço à mão.', '#dc2626'); return; }
      const set = (k, v) => { const f = document.querySelector('#sociosRoot [data-k="' + k + '"]'); if (f && v) f.value = v; };
      set('endereco', titulo(d.logradouro, { endereco: true })); set('bairro', titulo(d.bairro, { endereco: true })); set('cidade', titulo(d.localidade)); set('uf', String(d.uf || '').toUpperCase());
      const pais = document.querySelector('#sociosRoot [data-k="pais"]'); if (pais && !pais.value) pais.value = 'Brasil';
      el.value = fmtCep(cep); ST.sujo = true;
      msg('✓ Endereço encontrado. Confira e preencha o número e o complemento.', '#16a34a');
      const nu = document.querySelector('#sociosRoot [data-k="numero"]'); if (nu) nu.focus();
    } catch (e) { msg('Não consegui consultar o CEP agora (' + (e.message || e) + '). Preencha o endereço à mão.', '#dc2626'); }
  }
  function lerFicha() {
    const el = raiz(), rec = Object.assign({}, ST.rec);
    const doc = cpfDig((el.querySelector('[data-k="doc"]') || {}).value);
    el.querySelectorAll('[data-k]').forEach(f => { const k = f.dataset.k; rec[k] = tratar(k, f.value, doc); });
    return rec;
  }
  function salvarFicha() {
    if (ST.view !== 'ficha') return;
    const rec = lerFicha();
    if (!norm(rec.nome)) { aviso('Informe o nome do sócio.', 'err'); return; }
    const d = cpfDig(rec.doc), outros = todos().filter(x => x.id !== rec.id);
    if (d) {
      const dup = outros.find(x => cpfDig(x.doc) === d);
      if (dup) { aviso('Já existe um sócio com este CPF/CNPJ: ' + dup.nome + '. Abra a ficha dele em vez de cadastrar de novo.', 'err'); return; }
    }
    const homonimo = outros.find(x => nkey(x.nome) === nkey(rec.nome));
    if (homonimo && !confirm('Já existe outro sócio com o nome "' + homonimo.nome + '". Salvar mesmo assim?')) return;
    if (d && !(d.length === 11 ? cpfValido(d) : d.length === 14 ? cnpjValido(d) : false) && !confirm('O CPF/CNPJ informado parece inválido. Salvar mesmo assim?')) return;
    if (tipoDoc(d) === 'J') { ['sexo', 'estadoCivil', 'regimeCasamento'].forEach(k => { rec[k] = ''; }); }
    if (ST.novo) { rec.origem = rec.origem || 'manual'; }
    salvarReg(rec);
    ST.rec = JSON.parse(JSON.stringify(rec)); ST.novo = false; ST.id = rec.id; ST.sujo = false;
    aviso('Sócio salvo com sucesso!', 'ok');
    renderFicha();
  }
  function fechar() {
    if (ST.sujo && !confirm('Há alterações que ainda não foram salvas. Sair sem salvar?')) return;
    ST.sujo = false;
    if (ST.deFora) { ST.deFora = false; voltar(); return; }   // ficha aberta a partir de outra tela (ex.: Cadastro de Empresas): volta para ela
    renderLista();
  }
  // ── exclusão (só o Kleydson: o site esconde toda lixeira dos demais) ──
  const podeExcluir = () => { try { return typeof root._ehKleydson === 'function' ? !!root._ehKleydson(root.currentUser) : true; } catch (e) { return true; } };
  // Onde este sócio aparece nas outras telas (para avisar antes de excluir)
  function ondeEsta(id) {
    const r = porId(id); if (!r) return null;
    const idx = indice(todos()), vin = idx.vinc.get(id) || [], dirpf = [];
    try { (S.g('dirpf_pessoas') || []).forEach(p => { const q = p && idx.quemE('', p.cpf, p.nome); if (q && q.id === id) dirpf.push(p); }); } catch (e) { /* sem DIRPF */ }
    return { rec: r, rfb: vin.filter(v => v.fontes.indexOf('Cadastro de Empresas') >= 0), luc: vin.filter(v => v.fontes.indexOf('Lucros / Dividendos') >= 0), dirpf };
  }
  function pedirExclusao(id) {
    if (!podeExcluir()) { aviso('A exclusão de sócios é só do Kleydson.', 'err'); return; }
    const o = ondeEsta(id); if (!o) { aviso('Sócio não encontrado.', 'err'); return; }
    const lim = (arr, f) => '<ul style="margin:4px 0 8px 20px;padding:0">' + arr.slice(0, 12).map(f).join('') + (arr.length > 12 ? '<li>… e mais ' + (arr.length - 12) + '</li>' : '') + '</ul>';
    const pct = p => (p == null ? '' : ' — participação ' + fmtPct(p));
    const blocos = (o.rfb.length ? '<div><b>Cadastro de Empresas</b> (sócio da empresa)' + lim(o.rfb, v => '<li>' + H(v.empresa + pct(v.pctRfb)) + '</li>') + '</div>' : '')
      + (o.luc.length ? '<div><b>Lucros / Dividendos</b>' + lim(o.luc, v => '<li>' + H(v.empresa + pct(v.pctLuc)) + '</li>') + '</div>' : '')
      + (o.dirpf.length ? '<div><b>DIRPF</b> (pessoa física cadastrada)' + lim(o.dirpf, p => '<li>' + H(p.nome) + '</li>') + '</div>' : '');
    const nome = '<b>' + H(o.rec.nome) + '</b>';
    const html = '<div style="font-size:13.5px;line-height:1.55">'
      + (blocos
        ? '⚠ ' + nome + ' está cadastrado em outras telas:<div style="margin:6px 0 10px;padding:8px 12px;background:#FEF3C7;color:#451A03;border-radius:6px">' + blocos + '</div>'
          + 'Se você excluir, o sócio <b>sai do Cadastro de Sócios</b>. Nessas telas as linhas dele <b>continuam como estão</b> (nada é apagado de lá), mas deixam de estar ligadas à ficha do Cadastro de Sócios. Para tirá-lo de uma empresa, retire a linha dele na tela da própria empresa.'
          + '<div style="margin-top:6px;font-size:12.5px;color:var(--slate)">Enquanto ele continuar nessas telas, o botão “Conferir com as telas” vai apontá-lo como faltando no cadastro.</div>'
        : nome + ' não aparece em nenhuma empresa nem no DIRPF. Ao excluir, ele sai do Cadastro de Sócios.')
      + '<div style="margin-top:8px;font-size:12.5px;color:var(--slate)">A ficha fica guardada e pode ser recuperada depois, pelo filtro “Excluídos”.</div></div>'
      + '<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:14px"><button class="btn bo" onclick="closeModal(\'sociosExcModal\')">Cancelar</button>'
      + '<button class="btn bd" onclick="Socios._excluirConfirmado(\'' + H(id) + '\')">🗑 Excluir mesmo</button></div>';
    janela('sociosExcModal', blocos ? 'Este sócio está em outras telas' : 'Excluir sócio', html, 640);
  }
  function _excluirConfirmado(id) {
    if (!podeExcluir()) return;
    closeModal('sociosExcModal');
    const r = porId(id); if (!r) { if (ST.view === 'lista') renderCorpo(); return; }
    salvarReg(Object.assign({}, r, { excluido: true, excluidoEm: agoraIso(), excluidoPor: quem() }));
    ST.sujo = false;
    aviso('“' + r.nome + '” saiu do Cadastro de Sócios. Para recuperar, use o filtro “Excluídos”.', 'ok');
    if (ST.view === 'ficha' && ST.deFora) { ST.deFora = false; voltar(); return; }
    renderLista();
  }
  function excluir() { if (ST.novo || !ST.rec) return; pedirExclusao(ST.rec.id); }
  function restaurar(id) {
    const r = temCache() ? cccCache[PREFIXO + id] : null; if (!r || !r.excluido) return;
    const d = cpfDig(r.doc), dup = d && todos().find(x => cpfDig(x.doc) === d);
    if (dup) { aviso('Não dá para recuperar: já existe outro sócio com o mesmo CPF/CNPJ (' + dup.nome + ').', 'err'); return; }
    const rec = Object.assign({}, r, { excluido: false }); delete rec.excluidoEm; delete rec.excluidoPor;
    salvarReg(rec); aviso('“' + r.nome + '” voltou para o Cadastro de Sócios.', 'ok'); renderCorpo();
  }
  function abrirEmpresa(eid) {
    if (ST.sujo && !confirm('Há alterações que ainda não foram salvas. Sair sem salvar?')) return;
    ST.sujo = false;
    if (typeof root.goPage === 'function') root.goPage('empresas');
    if (typeof root.abrirCadastroEmpresa === 'function') root.abrirCadastroEmpresa(eid);
  }

  // ───────────────────────── importar do Domínio ─────────────────────────
  function janela(id, titulo, corpo, largura) {
    let m = document.getElementById(id); if (m) m.remove();
    m = document.createElement('div'); m.id = id; m.className = 'mb'; m.style.display = 'none';
    m.innerHTML = '<div class="modal" style="max-width:' + (largura || 760) + 'px;width:94vw"><div class="mt"><h3>' + H(titulo) + '</h3><button onclick="closeModal(\'' + id + '\')">&#x2715;</button></div><div class="mc" id="' + id + 'Corpo" style="max-height:72vh;overflow:auto">' + corpo + '</div></div>';
    document.body.appendChild(m); if (typeof root.openModal === 'function') root.openModal(id); else m.style.display = 'flex';
    return m;
  }
  function importarDominio() { const f = document.getElementById('socArquivo'); if (f) { f.value = ''; f.click(); } }
  async function _arquivo(inp) {
    const arq = inp.files && inp.files[0]; if (!arq) return;
    try {
      if (!root.XLSX) throw new Error('A biblioteca de planilhas não carregou. Atualize a página (Ctrl+F5).');
      const buf = await arq.arrayBuffer();
      const wb = root.XLSX.read(buf, { type: 'array' });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const matriz = root.XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: '' });
      const brutos = parseDominio(matriz);
      if (!brutos.length) { aviso('Não achei sócios nesta planilha. Ela precisa ser o relatório "Cadastro de Sócios" do Domínio.', 'err'); return; }
      planejar(brutos, arq.name);
    } catch (e) { console.error(e); aviso('Não consegui ler a planilha: ' + (e.message || e), 'err'); }
  }
  // Prepara (sem gravar nada) o que a importação faria: novos, completados, iguais e divergências.
  function montarPlano(brutos) {
    const atuais = todos(true), plano = { novos: [], completar: [], iguais: 0, avisos: [], divergencias: [], restaurar: 0 };
    const seen = new Set();
    brutos.forEach(b => {
      const { rec, avisos } = registroDeDominio(b, 'dominio-' + new Date().toISOString().slice(0, 10));
      if (!norm(rec.nome)) return;
      avisos.forEach(a => plano.avisos.push({ nome: rec.nome, aviso: a }));
      const ex = atuais.find(x => x.id === rec.id) || (rec.doc ? atuais.find(x => cpfDig(x.doc) === rec.doc) : null);
      if (!ex) { plano.novos.push(rec); seen.add(rec.id); return; }
      const m = mesclar(ex, rec);
      if (ex.excluido) { m.rec.excluido = false; plano.restaurar++; }
      m.divergencias.forEach(d => plano.divergencias.push({ nome: ex.nome, campo: d.campo, atual: d.atual, dominio: d.dominio }));
      if (m.preenchidos.length || ex.excluido) plano.completar.push({ rec: m.rec, campos: m.preenchidos }); else plano.iguais++;
    });
    return plano;
  }
  let _plano = null;
  function planejar(brutos, nomeArq) {
    const p = montarPlano(brutos); _plano = p;
    const rotulo = k => (TODOS_CAMPOS.find(c => c[0] === k) || [k, k])[1].replace(' *', '');
    const lista = (arr, f, max) => arr.slice(0, max || 40).map(f).join('') + (arr.length > (max || 40) ? '<li style="color:var(--slate)">… e mais ' + (arr.length - (max || 40)) + '</li>' : '');
    const html = '<div style="font-size:13px;line-height:1.55">Arquivo: <b>' + H(nomeArq) + '</b> — ' + brutos.length + ' sócios lidos.<br>'
      + '<b style="color:#166534">' + p.novos.length + ' novos</b> serão cadastrados · <b>' + p.completar.length + '</b> já existem e serão completados (só campo vazio) · ' + p.iguais + ' já estão iguais.'
      + (p.divergencias.length ? '<br><b style="color:#B45309">' + p.divergencias.length + ' dados diferentes</b> do que já está no cadastro — <b>não serão alterados</b>.' : '')
      + '<div style="margin-top:8px;padding:8px 10px;background:var(--bg);border-radius:6px;font-size:12px">A escrita é padronizada (nada em caixa alta). Valores que o Domínio preenche sozinho quando ninguém digita (escolaridade “Ensino Fundamental”, imóvel “Próprio Quitado”, emancipado “Não”) ficam em branco. Nada é apagado.</div>'
      + (p.avisos.length ? '<details style="margin-top:8px"><summary style="cursor:pointer;color:#B45309"><b>' + p.avisos.length + ' pontos para conferir no Domínio</b></summary><ul style="margin:6px 0 0 18px;font-size:12px">' + lista(p.avisos, a => '<li><b>' + H(a.nome) + '</b>: ' + H(a.aviso) + '</li>', 60) + '</ul></details>' : '')
      + (p.divergencias.length ? '<details style="margin-top:6px"><summary style="cursor:pointer"><b>Dados diferentes (não alterados)</b></summary><ul style="margin:6px 0 0 18px;font-size:12px">' + lista(p.divergencias, d => '<li><b>' + H(d.nome) + '</b> — ' + H(rotulo(d.campo)) + ': cadastro “' + H(d.atual) + '” × Domínio “' + H(d.dominio) + '”</li>') + '</ul></details>' : '')
      + '</div><div style="display:flex;gap:8px;justify-content:flex-end;margin-top:14px"><button class="btn bo" onclick="closeModal(\'sociosImpModal\')">Cancelar</button>'
      + '<button class="btn bp" id="socImpOk" onclick="Socios._confirmarImportacao()"' + (p.novos.length || p.completar.length ? '' : ' disabled') + '>Importar ' + (p.novos.length + p.completar.length) + ' sócios</button></div>';
    janela('sociosImpModal', 'Importar sócios do Domínio', html, 820);
  }
  async function _confirmarImportacao() {
    const p = _plano; if (!p) return;
    const b = document.getElementById('socImpOk'); if (b) { b.disabled = true; b.textContent = 'Gravando…'; }
    try {
      const ts = agoraIso(), q = quem(), pares = [];
      p.novos.forEach(r => { const o = Object.assign({ criadoEm: ts, criadoPor: q, atualizadoEm: ts, atualizadoPor: q }, r); pares.push([PREFIXO + o.id, o]); });
      p.completar.forEach(c => { const o = Object.assign({}, c.rec, { atualizadoEm: ts, atualizadoPor: q }); pares.push([PREFIXO + o.id, o]); });
      const n = await gravarLote(pares);
      _plano = null; closeModal('sociosImpModal');
      aviso('Importação concluída: ' + n + ' sócios gravados.', 'ok');
      if (ST.view === 'lista') renderLista();
    } catch (e) { console.error(e); aviso('A importação parou: ' + (e.message || e) + ' O que já tinha sido gravado fica; rode de novo para completar.', 'err'); if (b) { b.disabled = false; b.textContent = 'Tentar de novo'; } }
  }

  // ───────────────────────── conferência com as telas ─────────────────────────
  // Reúne quem aparece em Cadastro de Empresas (sócios da Receita), Lucros / Dividendos e DIRPF e compara com este cadastro. Não grava nada.
  function diagnostico() {
    const regs = todos(), idx = indice(regs), cands = new Map(), porNome = new Map();
    const chaveDoc = d => { d = cpfDig(d); return d.length === 11 || d.length === 14 ? d : ''; };
    const ensure = (nome, doc) => {
      const d = chaveDoc(doc), n = nkey(nome); if (!n) return null;
      let c = d ? cands.get('c' + d) : null;
      if (!c && d) { const sem = porNome.get(n); if (sem && !sem.doc) { c = sem; c.doc = d; cands.delete('n' + n); cands.set('c' + d, c); porNome.set(n, c); } }
      if (!c && !d) { c = cands.get('n' + n) || (() => { for (const v of cands.values()) if (nkey(v.nome) === n) return v; return null; })(); }
      if (!c) { c = { nome: nome, doc: d, nascimento: '', fontes: [] }; cands.set(d ? 'c' + d : 'n' + n, c); if (!porNome.has(n)) porNome.set(n, c); }
      return c;
    };
    empresasTodas().forEach(emp => {
      (emp.sociosRfb || []).forEach(r => { const c = ensure(r.nome, ''); if (c) c.fontes.push({ tipo: 'Cadastro de Empresas', emp: emp.nome, eid: emp.eid, nome: r.nome, doc: '', pct: numPct(r.percentual), qual: r.qualificacao || '' }); });
      lucRows(emp.eid).forEach(l => { if (/tesouraria/i.test(String(l.nome || ''))) return; const c = ensure(l.nome, l.doc); if (c) c.fontes.push({ tipo: 'Lucros / Dividendos', emp: emp.nome, eid: emp.eid, nome: l.nome, doc: l.doc || '', pct: pctLuc(l) }); });
    });
    try { (S.g('dirpf_pessoas') || []).forEach(p => { const c = ensure(p.nome, p.cpf); if (c) { const nasc = _data(p.dataNascimento); if (nasc && !c.nascimento) c.nascimento = nasc; c.fontes.push({ tipo: 'DIRPF', emp: '', eid: '', nome: p.nome, doc: p.cpf || '', pct: null }); } }); } catch (e) { /* sem DIRPF */ }
    const rel = { registro: regs.length, candidatos: cands.size, docInvalido: [], faltando: [], docPreencher: [], nascPreencher: [], nomeDiferente: [], docDiferente: [], nascDiferente: [], pctDiferente: [], semCpfNasTelas: [], semEmpresa: 0, avisos: [] };
    cands.forEach(c => {
      if (c.doc && !(c.doc.length === 11 ? cpfValido(c.doc) : cnpjValido(c.doc))) rel.docInvalido.push({ nome: c.nome, doc: fmtDoc(c.doc), onde: c.fontes.map(f => f.tipo + (f.emp ? ' (' + f.emp + ')' : '')).filter((x, i, a) => a.indexOf(x) === i).slice(0, 3).join('; '), noCadastro: (() => { const r2 = regs.filter(x => nkey(x.nome) === nkey(c.nome)); return r2.length === 1 ? fmtDoc(r2[0].doc) : ''; })() });
      const reg = achar({ doc: c.doc, nome: c.nome }, regs);
      const onde = c.fontes.map(f => f.tipo + (f.emp ? ' (' + f.emp + ')' : '')).filter((x, i, a) => a.indexOf(x) === i).slice(0, 4).join('; ');
      if (!reg) {
        const mesmoNome = regs.filter(x => nkey(x.nome) === nkey(c.nome));
        if (mesmoNome.length && c.doc) { rel.docDiferente.push({ id: mesmoNome[0].id, nome: mesmoNome[0].nome, cadastro: fmtDoc(mesmoNome[0].doc) || '(vazio)', tela: fmtDoc(c.doc), onde }); return; } // mesmo nome, CPF diferente: só avisa, não duplica
        if (mesmoNome.length) { rel.avisos.push({ nome: c.nome, motivo: 'há mais de um sócio com este nome no cadastro e a tela não tem CPF', onde }); return; }
        const inval = nomeInvalido(c.nome);
        if (inval) { rel.avisos.push({ nome: c.nome, motivo: inval + ' — não foi cadastrado; veja na empresa', onde }); return; }
        rel.faltando.push({ nome: c.nome, doc: c.doc, nascimento: c.nascimento, fontes: c.fontes.map(f => f.tipo).filter((x, i, a) => a.indexOf(x) === i), onde, parecidos: nomesParecidos(c.nome, regs).map(r => ({ id: r.id, nome: r.nome, doc: fmtDoc(r.doc) })) });
        return;
      }
      if (c.fontes.some(f => nkey(f.nome) !== nkey(reg.nome))) rel.nomeDiferente.push({ id: reg.id, cadastro: reg.nome, tela: c.fontes.map(f => f.nome).filter((x, i, a) => nkey(x) !== nkey(reg.nome) && a.indexOf(x) === i).join(' / '), doc: fmtDoc(reg.doc), onde });
      if (c.doc && !cpfDig(reg.doc)) rel.docPreencher.push({ id: reg.id, nome: reg.nome, doc: c.doc });
      if (c.doc && cpfDig(reg.doc) && cpfDig(reg.doc) !== c.doc) rel.docDiferente.push({ id: reg.id, nome: reg.nome, cadastro: fmtDoc(reg.doc), tela: fmtDoc(c.doc), onde });
      if (c.nascimento) { if (!reg.nascimento) rel.nascPreencher.push({ id: reg.id, nome: reg.nome, nascimento: c.nascimento }); else if (reg.nascimento !== c.nascimento) rel.nascDiferente.push({ id: reg.id, nome: reg.nome, cadastro: fmtData(reg.nascimento), tela: fmtData(c.nascimento) }); }
    });
    idx.vinc.forEach((lista, id) => { const r = porId(id); lista.forEach(v => { if (pctDiverge(v)) rel.pctDiferente.push({ nome: r ? r.nome : id, empresa: v.empresa, cadastroEmpresas: v.pctRfb, lucros: v.pctLuc }); }); });
    // Lucros / Dividendos: linha sem CPF (uma por empresa); mostra o CPF que o Cadastro de Sócios já tem para aquela pessoa, se tiver
    empresasTodas().forEach(emp => lucRows(emp.eid).forEach(l => {
      if (/tesouraria/i.test(String(l.nome || '')) || !norm(l.nome) || cpfDig(l.doc)) return;
      const reg = achar({ nome: l.nome }, regs);
      rel.semCpfNasTelas.push({ nome: l.nome, empresa: emp.nome, cadastro: reg && cpfDig(reg.doc) ? fmtDoc(reg.doc) : '' });
    }));
    rel.semEmpresa = regs.filter(r => !(idx.vinc.get(r.id) || []).length).length;
    return rel;
  }
  // Só cria quem não se parece com ninguém do cadastro. Nome parecido sem CPF: só o dono sabe se é a mesma pessoa. Nome parecido com CPF quase igual (até 2 dígitos): é a mesma pessoa com um CPF digitado errado.
  const criavel = f => { if (!f.parecidos.length) return true; const d = cpfDig(f.doc); return !!d && !f.parecidos.some(x => digDif(x.doc, d) <= 2); };
  const motivoNaoCria = f => { const d = cpfDig(f.doc), q = f.parecidos.find(x => d && digDif(x.doc, d) <= 2); return q ? 'CPF quase igual ao de "' + q.nome + '" (' + q.doc + '): um dos dois está com dígito errado' : 'nome parecido com ' + f.parecidos.map(x => '"' + x.nome + '"').join(' / ') + ': confira se é a mesma pessoa'; };
  function conferir() {
    const rel = diagnostico(), criaveis = rel.faltando.filter(criavel), parados = rel.faltando.filter(f => !criavel(f));
    const tab = (cols, linhas) => linhas.length ? '<div class="tw" style="overflow-x:auto;max-height:240px;overflow-y:auto;margin:6px 0 12px"><table class="data" style="width:100%"><thead><tr>' + cols.map(c => '<th style="background:var(--ink2);color:#fff">' + c + '</th>').join('') + '</tr></thead><tbody>' + linhas.map(l => '<tr>' + l.map(c => '<td style="font-size:12px">' + H(c) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>' : '';
    const sec = (t, n, corpo, cor) => '<div style="margin-top:10px"><b style="color:' + (cor || 'var(--ink)') + '">' + t + ': ' + n + '</b>' + (n ? corpo : '') + '</div>';
    const html = '<div style="font-size:13px;line-height:1.5">Cadastro de Sócios: <b>' + rel.registro + '</b> sócios · nas telas de Empresas, Lucros e DIRPF: <b>' + rel.candidatos + '</b> pessoas/empresas diferentes · sem empresa ligada: ' + rel.semEmpresa + '.'
      + sec('Estão nas telas e faltam no cadastro (serão cadastrados)', criaveis.length, tab(['Nome', 'CPF/CNPJ', 'Onde está'], criaveis.map(f => [tratarNome(f.nome, f.doc), fmtDoc(f.doc) || '—', f.onde])), '#166534')
      + sec('Estão nas telas e NÃO serão cadastrados — confira', parados.length + rel.avisos.length, tab(['Nome na tela', 'CPF/CNPJ', 'Onde está', 'Motivo'], parados.map(f => [f.nome, fmtDoc(f.doc) || '—', f.onde, motivoNaoCria(f)]).concat(rel.avisos.map(a => [a.nome, '—', a.onde, a.motivo]))), '#B45309')
      + sec('CPF/CNPJ com dígito verificador inválido nas telas', rel.docInvalido.length, tab(['Nome', 'Documento na tela', 'No Cadastro de Sócios', 'Onde'], rel.docInvalido.map(f => [f.nome, f.doc, f.noCadastro || '—', f.onde])), '#B45309')
      + sec('CPF/CNPJ preenchido nas telas e vazio no cadastro', rel.docPreencher.length, tab(['Nome', 'CPF/CNPJ'], rel.docPreencher.map(f => [f.nome, fmtDoc(f.doc)])), '#166534')
      + sec('Nome diferente com o mesmo CPF', rel.nomeDiferente.length, tab(['No cadastro', 'Na tela', 'CPF/CNPJ', 'Onde'], rel.nomeDiferente.map(f => [f.cadastro, f.tela, f.doc, f.onde])), '#B45309')
      + sec('CPF diferente para o mesmo nome', rel.docDiferente.length, tab(['Nome', 'No cadastro', 'Na tela', 'Onde'], rel.docDiferente.map(f => [f.nome, f.cadastro, f.tela, f.onde])), '#B45309')
      + sec('Data de nascimento diferente (DIRPF)', rel.nascDiferente.length, tab(['Nome', 'No cadastro', 'No DIRPF'], rel.nascDiferente.map(f => [f.nome, f.cadastro, f.tela])), '#B45309')
      + sec('Percentual diferente entre Cadastro de Empresas e Lucros', rel.pctDiferente.length, tab(['Sócio', 'Empresa', 'Cad. Empresas', 'Lucros'], rel.pctDiferente.map(f => [f.nome, f.empresa, fmtPct(f.cadastroEmpresas), fmtPct(f.lucros)])), '#B45309')
      + sec('Sócios do Lucros / Dividendos sem CPF (nada é alterado lá)', rel.semCpfNasTelas.length, tab(['Nome no Lucros', 'Empresa', 'CPF que o Cadastro de Sócios já tem'], rel.semCpfNasTelas.map(f => [f.nome, f.empresa, f.cadastro || 'não tem'])), '#B45309')
      + '</div><div style="display:flex;gap:8px;justify-content:flex-end;margin-top:14px"><button class="btn bo" onclick="closeModal(\'sociosConfModal\')">Fechar</button>'
      + '<button class="btn bp" id="socConfOk" onclick="Socios._complementar()"' + (criaveis.length || rel.docPreencher.length || rel.nascPreencher.length ? '' : ' disabled') + '>Completar o cadastro (' + (criaveis.length + rel.docPreencher.length + rel.nascPreencher.length) + ')</button></div>';
    janela('sociosConfModal', 'Conferência com as telas', html, 900);
    return rel;
  }
  // Cria quem falta e completa CPF/nascimento vazios. Nunca altera dado já preenchido, nem as telas de origem.
  async function complementar() {
    const rel = diagnostico(), ts = agoraIso(), q = quem(), pares = [], regs = todos();
    const criaveis = rel.faltando.filter(criavel), excluidos = todos(true).filter(x => x.excluido); let restaurados = 0;
    criaveis.forEach(f => {
      const rx = achar({ doc: f.doc, nome: f.nome }, excluidos);   // já esteve no cadastro e foi excluído: volta a mesma ficha
      if (rx) { const rr = Object.assign({}, rx, { excluido: false, atualizadoEm: ts, atualizadoPor: q }); delete rr.excluidoEm; delete rr.excluidoPor; pares.push([PREFIXO + rr.id, rr]); restaurados++; return; }
      const o = novoRegistro({ nome: tratarNome(f.nome, f.doc), doc: cpfDig(f.doc), nascimento: f.nascimento || '', origem: 'telas-' + ts.slice(0, 10) + ' (' + f.fontes.join(', ') + ')' });
      delete o.pais;   // veio só das telas: o país do endereço não é conhecido (há sócios estrangeiros), não presume "Brasil"
      pares.push([PREFIXO + o.id, o]);
    });
    const ja = {};
    rel.docPreencher.forEach(d => { const r = regs.find(x => x.id === d.id); if (r) { const o = ja[d.id] || (ja[d.id] = Object.assign({}, r)); o.doc = cpfDig(d.doc); o.atualizadoEm = ts; o.atualizadoPor = q; } });
    rel.nascPreencher.forEach(d => { const r = regs.find(x => x.id === d.id); if (r) { const o = ja[d.id] || (ja[d.id] = Object.assign({}, r)); o.nascimento = d.nascimento; o.atualizadoEm = ts; o.atualizadoPor = q; } });
    Object.keys(ja).forEach(id => pares.push([PREFIXO + id, ja[id]]));
    const n = pares.length ? await gravarLote(pares) : 0;
    return { criados: criaveis.length - restaurados, restaurados, completados: Object.keys(ja).length, gravados: n, naoCriados: rel.faltando.length - criaveis.length };
  }
  async function _complementar() {
    const b = document.getElementById('socConfOk'); if (b) { b.disabled = true; b.textContent = 'Gravando…'; }
    try {
      const r = await complementar();
      aviso('Cadastro completado: ' + r.criados + ' sócios novos' + (r.restaurados ? ', ' + r.restaurados + ' recuperados dos excluídos' : '') + ' e ' + r.completados + ' completados.' + (r.naoCriados ? ' ' + r.naoCriados + ' com nome parecido ficaram de fora para você conferir.' : ''), 'ok');
      closeModal('sociosConfModal'); if (ST.view === 'lista') renderLista();
    } catch (e) { console.error(e); aviso('Não deu para completar: ' + (e.message || e), 'err'); if (b) { b.disabled = false; b.textContent = 'Tentar de novo'; } }
  }

  // Lista para <datalist> nas outras telas: o nome vale pelo nome; homônimos aparecem com o CPF para dar para distinguir
  function opcoesLista() {
    const regs = todos().sort((a, b) => norm(a.nome).localeCompare(norm(b.nome), 'pt-BR')), cont = {};
    regs.forEach(r => { const n = norm(r.nome); cont[n] = (cont[n] || 0) + 1; });
    return regs.map(r => ({ valor: cont[norm(r.nome)] > 1 && r.doc ? r.nome + ' — ' + fmtDoc(r.doc) : r.nome, rotulo: fmtDoc(r.doc) || 'sem CPF' }));
  }

  // ───────────────────────── nome em cada tela ─────────────────────────
  // Onde este sócio aparece nas telas (Cadastro de Empresas, Lucros / Dividendos, DIRPF), com o nome do jeito que está escrito em cada uma.
  function ocorrencias(id) {
    const r = porId(id); if (!r) return [];
    const idx = indice(todos());
    const eh = (sid, doc, nome) => { const q = idx.quemE(sid, doc, nome); return !!q && q.id === id; };
    const out = [{ tipo: 'cad', tela: 'Cadastro de Sócios', onde: '', nome: r.nome }];
    empresasTodas().forEach(emp => {
      (emp.sociosRfb || []).forEach(s => { if (s && eh(s.socioId, '', s.nome)) out.push({ tipo: 'rfb', tela: 'Cadastro de Empresas', onde: emp.nome, eid: emp.eid, nome: s.nome }); });
      lucRows(emp.eid).forEach(l => { if (l && !/tesouraria/i.test(String(l.nome || '')) && eh('', l.doc, l.nome)) out.push({ tipo: 'luc', tela: 'Lucros / Dividendos', onde: emp.nome, eid: emp.eid, nome: l.nome }); });
    });
    try { (S.g('dirpf_pessoas') || []).forEach(p => { if (p && eh('', p.cpf, p.nome)) out.push({ tipo: 'dirpf', tela: 'DIRPF', onde: '', nome: p.nome }); }); } catch (e) { /* sem DIRPF */ }
    return out;
  }
  // mesmos nomes (letra por letra) ficam juntos; o do cadastro vem primeiro
  function variantesNome(oc) {
    const v = [];
    oc.forEach(o => { let x = v.find(y => y.nome === o.nome); if (!x) { x = { nome: o.nome, locais: [] }; v.push(x); } x.locais.push(o); });
    return v;
  }
  const localTxt = o => o.tipo === 'cad' ? 'Cadastro de Sócios' : o.tela + (o.onde ? ' — ' + o.onde : '');
  function nomesHtml(rec, novo) {
    if (novo) { ST.vars = []; return '<div style="color:var(--slate);font-size:13px">Salve o sócio primeiro. Depois você vê aqui como o nome dele está escrito em cada tela e escolhe o padrão.</div>'; }
    const vars = variantesNome(ocorrencias(rec.id)), igual = vars.length === 1;
    ST.vars = vars.map(x => x.nome);
    const linhas = vars.map((x, i) => {
      const atual = x.nome === rec.nome;
      const onde = x.locais.slice(0, 6).map(o => H(localTxt(o))).join('<br>') + (x.locais.length > 6 ? '<br><span style="color:var(--slate)">… e mais ' + (x.locais.length - 6) + '</span>' : '');
      const acao = atual && igual ? '<span style="color:#16a34a;font-weight:600;white-space:nowrap">✓ igual em todas as telas</span>'
        : '<button type="button" class="btn ' + (atual ? 'bo' : 'bp') + ' bsm" onclick="Socios.padronizar(' + i + ')">Usar este nome em todas as telas</button>';
      return '<tr><td style="font-weight:600">' + H(x.nome) + (atual ? ' <span class="sbadge" style="background:#DCFCE7;color:#166534">padrão atual</span>' : '') + '</td><td style="font-size:12px">' + onde + '</td><td style="text-align:right">' + acao + '</td></tr>';
    }).join('');
    return '<div style="font-size:13px;color:var(--slate);margin-bottom:8px">' + (igual ? 'O nome está escrito igual em todas as telas onde este sócio aparece.' : 'O nome está escrito de jeitos diferentes. Clique em “Usar este nome em todas as telas” no que será o padrão: ele passa a valer em todos os módulos.') + '</div>'
      + '<div class="tw" style="overflow-x:auto"><table class="data" style="width:100%"><thead><tr style="background:var(--ink2)">' + ['Como está escrito', 'Onde está escrito assim', ''].map(h => '<th style="background:var(--ink2);color:#fff;white-space:nowrap">' + h + '</th>').join('') + '</tr></thead><tbody>' + linhas + '</tbody></table></div>'
      + '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:10px"><b style="font-size:12.5px">Outro nome:</b><input class="fi" id="socNomeOutro" placeholder="Digite o nome que será o padrão" style="flex:1;min-width:240px" onchange="Socios._nomeOutro(this)"><button type="button" class="btn bo bsm" onclick="Socios.padronizar(-1)">Usar este nome em todas as telas</button></div>';
  }
  const _nomeOutro = inp => { inp.value = tratarNome(inp.value, cpfDig(ST.rec && ST.rec.doc)); };
  function planejarPadrao(id, nome) {
    const oc = ocorrencias(id);
    return { oc, mudancas: oc.filter(o => o.nome !== nome), diferente: !oc.some(o => nkey(o.nome) === nkey(nome)) };
  }
  function padronizar(i) {
    if (ST.view !== 'ficha' || ST.novo || !ST.id) return;
    if (ST.sujo) { aviso('Salve as alterações da ficha antes de padronizar o nome.', 'err'); return; }
    let nome;
    if (i < 0) { const f = document.getElementById('socNomeOutro'); nome = tratarNome((f && f.value) || '', cpfDig(ST.rec.doc)); if (f) f.value = nome; }
    else nome = ST.vars[i];
    nome = String(nome == null ? '' : nome).trim().replace(/\s+/g, ' ');
    if (!nkey(nome)) { aviso('Digite o nome que será o padrão.', 'err'); return; }
    const plano = planejarPadrao(ST.id, nome);
    if (!plano.mudancas.length) { aviso('O nome já está escrito assim em todas as telas.', 'ok'); return; }
    ST.padrao = { id: ST.id, nome };
    const linhas = plano.mudancas.map(m => '<tr><td style="font-size:12px">' + H(localTxt(m)) + '</td><td style="font-size:12px">' + H(m.nome) + '</td><td style="font-size:12px;font-weight:600">' + H(nome) + '</td></tr>').join('');
    const html = '<div style="font-size:13.5px;line-height:1.55">O nome vai ficar <b>' + H(nome) + '</b> em todas as telas. Isto troca o nome em <b>' + plano.mudancas.length + '</b> lugar(es):'
      + '<div class="tw" style="overflow:auto;max-height:260px;margin:8px 0"><table class="data" style="width:100%"><thead><tr>' + ['Onde', 'Era', 'Fica'].map(h => '<th style="background:var(--ink2);color:#fff">' + h + '</th>').join('') + '</tr></thead><tbody>' + linhas + '</tbody></table></div>'
      + (plano.diferente ? '<div style="margin:6px 0;padding:8px 10px;background:#FEE2E2;color:#7F1D1D;border-radius:6px;font-size:12.5px">Atenção: este nome é diferente de todos os que já estão nas telas (não é só caixa alta ou acento). Confira se é a mesma pessoa/empresa.</div>' : '')
      + '<div style="font-size:12.5px;color:var(--slate)">Só o nome muda: percentuais, valores, contas e demais dados não são mexidos. No Cadastro de Empresas, o que o site guarda pelo nome do sócio (integralização de capital) acompanha a troca.</div></div>'
      + '<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:14px"><button class="btn bo" onclick="closeModal(\'sociosPadModal\')">Cancelar</button><button class="btn bp" id="socPadOk" onclick="Socios._padraoConfirmar()">Trocar o nome em todas as telas</button></div>';
    janela('sociosPadModal', 'Padronizar o nome', html, 760);
  }
  // Troca o nome em todas as telas. Cada tela é gravada de forma "atômica" (lê o dado mais novo do banco, troca só o nome e só grava se ninguém mexeu no meio); nada além do nome é alterado.
  // `io` existe só para teste: { gravar(chave, montarNovoValor), gravarCad(pares) }.
  async function aplicarPadrao(id, nome, io) {
    const r0 = porId(id); if (!r0) throw new Error('Sócio não encontrado.');
    io = io || {};
    const gravar = io.gravar || root.ccGravarAtomico;
    if (typeof gravar !== 'function') throw new Error('A gravação segura não está disponível — atualize a página (Ctrl+F5).');
    const gravarCad = io.gravarCad || (pares => gravarLote(pares));
    const idx = indice(todos()), ts = agoraIso(), qm = quem(), oc = ocorrencias(id), falhas = [], log = [];
    const eh = (sid, doc, n) => { const x = idx.quemE(sid, doc, n); return !!x && x.id === id; };
    let trocados = 0;
    // 1) o próprio cadastro
    if (r0.nome !== nome) {
      await gravarCad([[PREFIXO + id, Object.assign({}, r0, { nome, atualizadoEm: ts, atualizadoPor: qm })]]);
      trocados++; log.push({ tela: 'Cadastro de Sócios', de: r0.nome, para: nome });
    }
    // 2) Cadastro de Empresas (o capital integralizado é guardado pelo NOME do sócio: a chave acompanha a troca)
    if (oc.some(o => o.tipo === 'rfb' && o.nome !== nome)) {
      const mud = [];
      try {
        await gravar('emps', cur => {
          if (!Array.isArray(cur)) throw new Error('lista de empresas não encontrada no banco');
          mud.length = 0;
          return cur.map(emp => {
            if (!emp || !Array.isArray(emp.sociosRfb)) return emp;
            let mudou = false;
            const lista = emp.sociosRfb.map(s => {
              if (!s || s.nome === nome || !eh(s.socioId, '', s.nome)) return s;
              mudou = true; mud.push({ eid: emp.eid, empresa: emp.nome, de: s.nome });
              return Object.assign({}, s, { nome, socioId: id });
            });
            return mudou ? Object.assign({}, emp, { sociosRfb: lista }) : emp;
          });
        });
        mud.forEach(m => { trocados++; log.push({ tela: 'Cadastro de Empresas', onde: m.empresa, de: m.de, para: nome }); });
        for (const m of mud) {
          const k = 'capintegr_' + m.eid; if (S.g(k) == null) continue;
          try {
            await gravar(k, cur => {
              if (!cur || typeof cur !== 'object' || !cur.integ || typeof cur.integ !== 'object') return cur;
              const integ = Object.assign({}, cur.integ);
              Object.keys(integ).forEach(kn => { if ((kn === m.de || nkey(kn) === nkey(m.de)) && kn !== nome && !(nome in integ)) { integ[nome] = integ[kn]; delete integ[kn]; } });
              return Object.assign({}, cur, { integ });
            });
          } catch (e) { falhas.push('capital integralizado de ' + m.empresa + ' (' + (e.message || e) + ')'); }
        }
      } catch (e) { falhas.push('Cadastro de Empresas (' + (e.message || e) + ')'); }
    }
    // 3) Lucros / Dividendos (uma chave por empresa; a ordem dos sócios não muda, pois as marcações de pagamento usam a posição)
    const lucEids = oc.filter(o => o.tipo === 'luc' && o.nome !== nome).map(o => o.eid).filter((e, i, a) => a.indexOf(e) === i);
    for (const eid of lucEids) {
      const emp = empresasTodas().find(e => String(e.eid) === String(eid)), mud = [];
      try {
        await gravar('luc_soc2_' + eid, cur => {
          if (!Array.isArray(cur)) throw new Error('lista de sócios não encontrada no banco');
          mud.length = 0;
          return cur.map(l => { if (!l || l.nome === nome || /tesouraria/i.test(String(l.nome || '')) || !eh('', l.doc, l.nome)) return l; mud.push(l.nome); return Object.assign({}, l, { nome }); });
        });
        mud.forEach(de => { trocados++; log.push({ tela: 'Lucros / Dividendos', onde: emp ? emp.nome : String(eid), de, para: nome }); });
      } catch (e) { falhas.push('Lucros / Dividendos de ' + (emp ? emp.nome : eid) + ' (' + (e.message || e) + ')'); }
    }
    try { if (typeof _lucCalcCache !== 'undefined') _lucCalcCache = {}; } catch (e) { /* cache do Lucros não existe */ }
    // 4) DIRPF
    if (oc.some(o => o.tipo === 'dirpf' && o.nome !== nome)) {
      const mud = [];
      try {
        await gravar('dirpf_pessoas', cur => {
          if (!Array.isArray(cur)) throw new Error('lista de pessoas não encontrada no banco');
          mud.length = 0;
          return cur.map(p => { if (!p || p.nome === nome || !eh('', p.cpf, p.nome)) return p; mud.push(p.nome); return Object.assign({}, p, { nome }); });
        });
        mud.forEach(de => { trocados++; log.push({ tela: 'DIRPF', de, para: nome }); });
      } catch (e) { falhas.push('DIRPF (' + (e.message || e) + ')'); }
    }
    // 5) registro do que foi trocado (para conferir ou desfazer depois)
    if (log.length) { try { await gravar('cadsociolog_nomes', cur => (Array.isArray(cur) ? cur : []).concat([{ em: ts, por: qm, socioId: id, para: nome, trocas: log }]).slice(-300)); } catch (e) { console.warn('Registro de trocas de nome', e); } }
    _limparIdx();
    return { trocados, falhas, log };
  }
  async function _padraoConfirmar() {
    const p = ST.padrao; if (!p) return;
    const b = document.getElementById('socPadOk'); if (b) { b.disabled = true; b.textContent = 'Trocando…'; }
    try {
      const r = await aplicarPadrao(p.id, p.nome);
      closeModal('sociosPadModal'); ST.padrao = null;
      aviso(r.falhas.length ? 'Nome trocado em ' + r.trocados + ' lugar(es), mas não deu em: ' + r.falhas.join('; ') + '. Clique de novo para completar.' : 'Pronto: o nome ficou “' + p.nome + '” em todas as telas (' + r.trocados + ' lugar(es)).', r.falhas.length ? 'err' : 'ok');
      const f = porId(p.id);
      if (ST.view === 'ficha' && ST.id === p.id && f) { ST.rec = JSON.parse(JSON.stringify(f)); ST.sujo = false; renderFicha(); }
    } catch (e) { console.error(e); aviso('Não deu para trocar o nome: ' + (e.message || e), 'err'); if (b) { b.disabled = false; b.textContent = 'Tentar de novo'; } }
  }

  // ───────────────────────── padronizar em lote ─────────────────────────
  // Coloca, em todas as telas, a escrita do Cadastro de Sócios nos nomes que só diferem em maiúscula, acento ou pontuação (pedido do dono 22/12/2026).
  // Fica de fora, para ele escolher um a um na ficha: quem tem nome de verdade diferente em alguma tela e quem PERDERIA acento com a troca (a tela tem um acento que o cadastro não tem).
  const nAcento = s => (String(s == null ? '' : s).normalize('NFD').match(/[\u0300-\u036f]/g) || []).length;
  // Onde cada sócio aparece nas telas (uma passada só): id do sócio → [{ tipo, tela, onde, eid, nome }]
  function mapaOcorrencias() {
    const idx = indice(todos()), m = new Map();
    const add = (sid, doc, nome, o) => { const q = idx.quemE(sid, doc, nome); if (!q) return; o.nome = nome; if (!m.has(q.id)) m.set(q.id, []); m.get(q.id).push(o); };
    empresasTodas().forEach(emp => {
      (emp.sociosRfb || []).forEach(s => { if (s) add(s.socioId, '', s.nome, { tipo: 'rfb', tela: 'Cadastro de Empresas', onde: emp.nome, eid: emp.eid }); });
      lucRows(emp.eid).forEach(l => { if (l && !/tesouraria/i.test(String(l.nome || ''))) add('', l.doc, l.nome, { tipo: 'luc', tela: 'Lucros / Dividendos', onde: emp.nome, eid: emp.eid }); });
    });
    try { (S.g('dirpf_pessoas') || []).forEach(p => { if (p) add('', p.cpf, p.nome, { tipo: 'dirpf', tela: 'DIRPF', onde: '' }); }); } catch (e) { /* sem DIRPF */ }
    return m;
  }
  function planejarLote() {
    const mapa = mapaOcorrencias(), alvo = new Map(), diferentes = [], perderiaAcento = [], lugares = { rfb: 0, luc: 0, dirpf: 0 };
    todos().forEach(r => {
      const oc = (mapa.get(r.id) || []).filter(o => o.nome !== r.nome);
      if (!oc.length) return;
      if (oc.some(o => nkey(o.nome) !== nkey(r.nome))) { diferentes.push({ id: r.id, nome: r.nome }); return; }
      if (oc.some(o => nAcento(o.nome) > nAcento(r.nome))) { perderiaAcento.push({ id: r.id, nome: r.nome, escritas: oc.map(o => o.nome).filter((n, i, a) => a.indexOf(n) === i) }); return; }
      alvo.set(r.id, { nome: r.nome, oc });
      oc.forEach(o => { lugares[o.tipo]++; });
    });
    return { alvo, diferentes, perderiaAcento, lugares, socios: alvo.size, total: lugares.rfb + lugares.luc + lugares.dirpf };
  }
  // Grava com UMA gravação segura por chave (emps; uma por empresa no Lucros; DIRPF; registro), sempre em cima do dado mais novo do banco; só o nome muda.
  // `io` existe só para teste: { gravar(chave, montarNovoValor) }.
  async function aplicarLote(plano, io) {
    io = io || {};
    const gravar = io.gravar || root.ccGravarAtomico;
    if (typeof gravar !== 'function') throw new Error('A gravação segura não está disponível — atualize a página (Ctrl+F5).');
    if (!plano || !plano.alvo || !plano.alvo.size) return { trocados: 0, falhas: [], log: [] };
    const idx = indice(todos()), ts = agoraIso(), qm = quem(), falhas = [], log = new Map();
    const marca = (id, t) => { if (!log.has(id)) log.set(id, []); log.get(id).push(t); };
    // a linha só é trocada se for do sócio, se só difere em maiúscula/acento/pontuação e se a troca não tira acento
    const alvoDe = (sid, doc, nome) => {
      const q = idx.quemE(sid, doc, nome), a = q && plano.alvo.get(q.id);
      if (!a || nome === a.nome || nkey(nome) !== nkey(a.nome) || nAcento(nome) > nAcento(a.nome)) return null;
      return { id: q.id, pad: a.nome };
    };
    let trocados = 0;
    // 1) Cadastro de Empresas: uma gravação para todos os sócios
    const mudE = [];
    if (plano.lugares.rfb > 0) {
      let okE = false;
      try {
        await gravar('emps', cur => {
          if (!Array.isArray(cur)) throw new Error('lista de empresas não encontrada no banco');
          mudE.length = 0;
          return cur.map(emp => {
            if (!emp || !Array.isArray(emp.sociosRfb)) return emp;
            let mudou = false;
            const lista = emp.sociosRfb.map(s => {
              const a = s && alvoDe(s.socioId, '', s.nome); if (!a) return s;
              mudou = true; mudE.push({ eid: emp.eid, empresa: emp.nome, id: a.id, de: s.nome, para: a.pad });
              return Object.assign({}, s, { nome: a.pad, socioId: a.id });
            });
            return mudou ? Object.assign({}, emp, { sociosRfb: lista }) : emp;
          });
        });
        okE = true;
      } catch (e) { mudE.length = 0; falhas.push('Cadastro de Empresas (' + (e.message || e) + ')'); }
      if (okE) {
        mudE.forEach(m => { trocados++; marca(m.id, { tela: 'Cadastro de Empresas', onde: m.empresa, de: m.de, para: m.para }); });
        // o capital integralizado é guardado pelo NOME do sócio na empresa: a chave acompanha a troca (só onde já existe)
        const porEmp = new Map();
        mudE.forEach(m => { if (!porEmp.has(m.eid)) porEmp.set(m.eid, []); porEmp.get(m.eid).push(m); });
        for (const [eid, ms] of porEmp) {
          const k = 'capintegr_' + eid; if (S.g(k) == null) continue;
          try {
            await gravar(k, cur => {
              if (!cur || typeof cur !== 'object' || !cur.integ || typeof cur.integ !== 'object') return cur;
              const integ = Object.assign({}, cur.integ);
              ms.forEach(m => Object.keys(integ).forEach(kn => { if ((kn === m.de || nkey(kn) === nkey(m.de)) && kn !== m.para && !(m.para in integ)) { integ[m.para] = integ[kn]; delete integ[kn]; } }));
              return Object.assign({}, cur, { integ });
            });
          } catch (e) { falhas.push('capital integralizado da empresa ' + eid + ' (' + (e.message || e) + ')'); }
        }
      }
    }
    // 2) Lucros / Dividendos: uma gravação por empresa (a ordem dos sócios não muda: as marcações de pagamento usam a posição)
    const lucEids = [];
    plano.alvo.forEach(a => a.oc.forEach(o => { if (o.tipo === 'luc' && lucEids.indexOf(o.eid) < 0) lucEids.push(o.eid); }));
    for (const eid of lucEids) {
      const emp = empresasTodas().find(e => String(e.eid) === String(eid)), mud = [];
      try {
        await gravar('luc_soc2_' + eid, cur => {
          if (!Array.isArray(cur)) throw new Error('lista de sócios não encontrada no banco');
          mud.length = 0;
          return cur.map(l => {
            if (!l || /tesouraria/i.test(String(l.nome || ''))) return l;
            const a = alvoDe('', l.doc, l.nome); if (!a) return l;
            mud.push({ id: a.id, de: l.nome, para: a.pad });
            return Object.assign({}, l, { nome: a.pad });
          });
        });
        mud.forEach(m => { trocados++; marca(m.id, { tela: 'Lucros / Dividendos', onde: emp ? emp.nome : String(eid), de: m.de, para: m.para }); });
      } catch (e) { falhas.push('Lucros / Dividendos de ' + (emp ? emp.nome : eid) + ' (' + (e.message || e) + ')'); }
    }
    try { if (typeof _lucCalcCache !== 'undefined') _lucCalcCache = {}; } catch (e) { /* cache do Lucros não existe */ }
    // 3) DIRPF: uma gravação
    if (plano.lugares.dirpf > 0) {
      const mudD = [];
      try {
        await gravar('dirpf_pessoas', cur => {
          if (!Array.isArray(cur)) throw new Error('lista de pessoas não encontrada no banco');
          mudD.length = 0;
          return cur.map(p => { const a = p && alvoDe('', p.cpf, p.nome); if (!a) return p; mudD.push({ id: a.id, de: p.nome, para: a.pad }); return Object.assign({}, p, { nome: a.pad }); });
        });
        mudD.forEach(m => { trocados++; marca(m.id, { tela: 'DIRPF', de: m.de, para: m.para }); });
      } catch (e) { falhas.push('DIRPF (' + (e.message || e) + ')'); }
    }
    // 4) registro do que foi trocado (um por sócio), para conferir ou desfazer depois
    if (log.size) {
      const entradas = []; log.forEach((trocas, id) => entradas.push({ em: ts, por: qm, socioId: id, para: plano.alvo.get(id).nome, lote: true, trocas }));
      try { await gravar('cadsociolog_nomes', cur => (Array.isArray(cur) ? cur : []).concat(entradas).slice(-300)); } catch (e) { console.warn('Registro de trocas de nome', e); falhas.push('registro das trocas (' + (e.message || e) + ')'); }
    }
    _limparIdx();
    return { trocados, falhas, log: Array.from(log.entries()) };
  }
  function padronizarLote() {
    if (!podeExcluir()) { aviso('A padronização dos nomes é só do Kleydson.', 'err'); return; }
    const p = planejarLote(); ST.lote = p;
    if (!p.socios) { aviso('Nenhum nome para padronizar: os que ainda diferem precisam da sua escolha, um a um, na ficha.', 'ok'); return; }
    const exemplos = Array.from(p.alvo.values()).slice(0, 6).map(a => '<tr><td style="font-size:12px">' + H(a.oc[0].nome) + '</td><td style="font-size:12px;font-weight:600">' + H(a.nome) + '</td></tr>').join('');
    const lista = arr => arr.slice(0, 8).map(x => H(x.nome)).join(', ') + (arr.length > 8 ? ' … e mais ' + (arr.length - 8) : '');
    const html = '<div style="font-size:13.5px;line-height:1.55">Vou colocar, em <b>todas as telas</b>, o nome escrito como está no Cadastro de Sócios, nos sócios em que a diferença é só de <b>maiúscula, acento ou pontuação</b>:'
      + '<ul style="margin:6px 0 6px 20px;padding:0"><li><b>' + p.socios + '</b> sócios</li><li><b>' + p.total + '</b> lugares: ' + p.lugares.rfb + ' no Cadastro de Empresas, ' + p.lugares.luc + ' no Lucros / Dividendos e ' + p.lugares.dirpf + ' no DIRPF</li></ul>'
      + '<div class="tw" style="overflow:auto;max-height:200px;margin:8px 0"><table class="data" style="width:100%"><thead><tr><th style="background:var(--ink2);color:#fff">Hoje nas telas (exemplos)</th><th style="background:var(--ink2);color:#fff">Fica</th></tr></thead><tbody>' + exemplos + '</tbody></table></div>'
      + 'Só o nome muda: percentuais, valores, contas e demais dados não são mexidos. O que o site guarda pelo nome do sócio (integralização de capital) acompanha a troca, e fica um registro de tudo que foi trocado.'
      + (p.diferentes.length ? '<div style="margin-top:8px;font-size:12.5px;color:var(--slate)">Ficam de fora, para você escolher um a um na ficha: <b>' + p.diferentes.length + '</b> sócio(s) com o nome realmente diferente em alguma tela (' + lista(p.diferentes) + ').</div>' : '')
      + (p.perderiaAcento.length ? '<div style="margin-top:6px;font-size:12.5px;color:var(--slate)">Ficam de fora também: <b>' + p.perderiaAcento.length + '</b> sócio(s) em que a troca tiraria um acento (a tela tem um acento que o cadastro não tem): ' + lista(p.perderiaAcento) + '.</div>' : '')
      + '</div><div style="display:flex;gap:8px;justify-content:flex-end;margin-top:14px"><button class="btn bo" onclick="closeModal(\'sociosLoteModal\')">Cancelar</button><button class="btn bp" id="socLoteOk" onclick="Socios._loteConfirmar()">Padronizar todos</button></div>';
    janela('sociosLoteModal', 'Padronizar os nomes', html, 720);
  }
  async function _loteConfirmar() {
    if (!podeExcluir()) return;
    const b = document.getElementById('socLoteOk'); if (b) { b.disabled = true; b.textContent = 'Padronizando…'; }
    try {
      const p = planejarLote();   // planeja de novo agora, em cima do dado mais novo
      const r = await aplicarLote(p);
      closeModal('sociosLoteModal');
      aviso(r.falhas.length ? 'Nome trocado em ' + r.trocados + ' lugar(es), mas não deu em: ' + r.falhas.join('; ') + '. Clique em “Padronizar nomes” de novo para completar.' : 'Pronto: ' + p.socios + ' sócios padronizados em ' + r.trocados + ' lugar(es).', r.falhas.length ? 'err' : 'ok');
      if (ST.view === 'lista') renderLista();
    } catch (e) { console.error(e); aviso('Não deu para padronizar: ' + (e.message || e), 'err'); if (b) { b.disabled = false; b.textContent = 'Tentar de novo'; } }
  }

  // Nome a MOSTRAR numa tela que guarda o nome do jeito da Receita (caixa alta, sem acento): se o cadastro tem a mesma pessoa/empresa (mesmo nome, mudando só caixa, acento ou pontuação), mostra a escrita do cadastro.
  // É só para exibir: quem chama continua guardando o nome original. Nome que difere de verdade (sobrenome a mais ou a menos, erro de digitação) aparece como está.
  function nomeParaTela(nome, id) {
    const r = id ? porId(id) : null;
    return r && r.nome && nkey(r.nome) === nkey(nome) ? r.nome : nome;
  }

  const API = { abrir, irPara, voltar, novo, abrirFicha, fechar, salvarFicha, excluir, abrirEmpresa, buscarCep, importarDominio, conferir, diagnostico, complementar,
    _busca, _filtro, _col, _limpar, _arquivo, _confirmarImportacao, _complementar,
    pedirExclusao, _excluirConfirmado, restaurar, ondeEsta, padronizar, _nomeOutro, _padraoConfirmar, ocorrencias, planejarPadrao, aplicarPadrao,
    padronizarLote, _loteConfirmar, planejarLote, aplicarLote, mapaOcorrencias,
    todos, porId, achar, garantir, nomeParaTela, nkey, sugestoes, indice, enderecoTexto, opcoesLista, docFmt: fmtDoc, fmtData, dataIso: _data, titulo, tipoDoc, cpfDig, faltas, montarPlano, parseDominio, registroDeDominio };
  root.Socios = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = { nkey, nomeInvalido, digDif, ehPJ, nomePJ, tratarNome, nomesParecidos, cpfDig, titulo, parseDominio, registroDeDominio, mesclar, cpfValido, cnpjValido, fmtDoc, fmtCep, fmtFone, fmtData, achar, norm, tratar, normalizar, enderecoTexto, numPct, montarPlano };
})(typeof window !== 'undefined' ? window : globalThis);
