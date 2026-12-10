// Backup automático de dados_app (Supabase) — roda via GitHub Actions a cada
// 6h, sem depender de nenhum PC ligado. Usa a service_role key (bypassa RLS,
// lê tudo) e grava em <pastaDestino>/AAAA-MM/backup_AAAA-MM-DD_HHh.json — um
// arquivo por execução, nunca sobrescreve os anteriores.
//
// Variáveis de ambiente necessárias:
//   SUPABASE_URL              (opcional — usa o projeto real da JJR por padrão)
//   SUPABASE_SERVICE_ROLE_KEY (obrigatória — Supabase Dashboard → Project Settings → API)
//   BACKUP_DEST_DIR           (opcional — pasta onde salvar; padrão: ./backups)

const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://hzotkhxmvausugzfkgbf.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const DEST_DIR = process.env.BACKUP_DEST_DIR || path.join(__dirname, '..', 'backups');
const ESPERAS = [5000, 15000, 30000, 60000, 120000, 180000]; // pausas entre tentativas

async function main() {
  if (!SUPABASE_SERVICE_ROLE_KEY) {
    console.error('❌ SUPABASE_SERVICE_ROLE_KEY não configurada.');
    process.exit(1);
  }

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

  console.log('🔄 Buscando todos os registros de dados_app...');
  // O Supabase limita a 1000 linhas por request (PostgREST). Sem paginação
  // explícita, bancos com mais de 1000 registros tinham o backup silenciosamente
  // truncado — descoberto em 18/08/2026 quando a restauração pós-incidente
  // revelou que só 1000 de 1815 registros reais estavam nos backups diários.
  // 10/12/2026: o backup das 18h falhou porque uma página estourou o tempo do banco (erro 500) e o script desistia na 1ª falha.
  // Agora: lê em páginas menores, continua a partir da última chave (sem "pular N linhas", que fica mais lento a cada página)
  // e, se uma página falhar, espera e tenta de novo com menos linhas. Só falha se não conseguir mesmo — nunca grava backup incompleto.
  let tamanho = 200, tentativas = 0, ultima = null;
  const data = [];
  for (;;) {
    let q = supabase.from('dados_app').select('*').order('key', { ascending: true }).limit(tamanho);
    if (ultima !== null) q = q.gt('key', ultima);
    const { data: page, error } = await q;
    if (error) {
      if (++tentativas > ESPERAS.length) {
        console.error('❌ Erro ao buscar dados:', error);
        process.exit(1);
      }
      tamanho = Math.max(10, Math.floor(tamanho / 2));
      console.warn(`  ⚠ falhou (${error.message || error.code}); tentativa ${tentativas} em ${ESPERAS[tentativas - 1] / 1000}s com ${tamanho} linha(s)`);
      await new Promise(r => setTimeout(r, ESPERAS[tentativas - 1]));
      continue;
    }
    tentativas = 0;
    if (!page.length) break; // só termina quando não vem mais nada
    data.push(...page);
    ultima = page[page.length - 1].key;
    console.log(`  … ${data.length} registros lidos até agora`);
  }

  const agora = new Date();
  const ano = agora.getUTCFullYear();
  const mes = String(agora.getUTCMonth() + 1).padStart(2, '0');
  const dia = String(agora.getUTCDate()).padStart(2, '0');
  const hora = String(agora.getUTCHours()).padStart(2, '0');

  const pastaMes = path.join(DEST_DIR, `${ano}-${mes}`);
  fs.mkdirSync(pastaMes, { recursive: true });
  const arquivo = path.join(pastaMes, `backup_${ano}-${mes}-${dia}_${hora}h.json`);

  const backup = {
    timestamp: agora.toISOString(),
    total_registros: data.length,
    dados: data,
  };
  fs.writeFileSync(arquivo, JSON.stringify(backup, null, 2), 'utf8');

  const kb = (fs.statSync(arquivo).size / 1024).toFixed(2);
  console.log(`✅ Backup criado: ${arquivo} (${kb} KB, ${data.length} registros)`);
}

main();
