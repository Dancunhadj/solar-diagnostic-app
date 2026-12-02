/**
 * SolarAI Efficiency — Backend & Servidor com Armazenamento SQLite e Notificações
 */

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { DatabaseSync } = require('node:sqlite');

const PORT = process.env.PORT || 3056;
const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'diagnosticos.db');
const LOG_PATH = process.env.LOG_PATH || path.join(__dirname, 'emails_sent.log');
const EMAIL_RECIPIENT = process.env.NOTIFICATION_EMAIL || 'dancunha@me.com';

// Garantir que o diretório do banco de dados exista
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
fs.mkdirSync(path.dirname(LOG_PATH), { recursive: true });

// Inicializar banco de dados SQLite
const db = new DatabaseSync(DB_PATH);
db.exec(`
  CREATE TABLE IF NOT EXISTS diagnosticos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    empresa TEXT NOT NULL,
    responsavel TEXT NOT NULL,
    cargo TEXT,
    whatsapp TEXT NOT NULL,
    email TEXT NOT NULL,
    cidade_estado TEXT,
    autorizacao_contato TEXT,
    respostas_json TEXT NOT NULL,
    analise_problemas_json TEXT NOT NULL,
    solucoes_recomendadas_json TEXT NOT NULL,
    tempo_recuperavel TEXT,
    nivel_risco_operacional TEXT,
    faixa_investimento TEXT,
    principal_gargalo TEXT,
    email_status TEXT,
    email_log TEXT
  );
`);

/**
 * Motor de Análise Aprofundada dos Gargalos e Soluções com Agentes de IA
 */
function analyzeDiagnostic(data) {
  const company = data.company_name || 'Não informada';
  const responsavel = data.contact_name || 'Não informado';
  const cargo = data.contact_role || 'Não informado';
  const whatsapp = data.contact_whatsapp || '';
  const email = data.contact_email || '';
  const cidade = data.contact_location || '';
  const autorizacao = data.autorizacao_contato ? 'Autorizado' : 'Não informado';

  // Cálculos de Risco e Tempo
  const horasMap = {
    'Até 5 horas': '5h a 8h/semana',
    'De 5 a 10 horas': '10h a 15h/semana',
    'De 10 a 20 horas': '15h a 25h/semana',
    'De 20 a 40 horas': '25h a 40h/semana',
    'Mais de 40 horas': '40h+/semana'
  };
  const tempoRecuperavel = horasMap[data.horas_repetitivas] || '15h a 25h/semana';

  let nivelRisco = 'Moderado';
  if (data.dependencia_funcionarios === 'Sim, muitas' || data.processos_padronizados === 'Não') {
    nivelRisco = 'Crítico / Alto';
  } else if (data.dependencia_funcionarios === 'Não' && data.processos_padronizados === 'Sim, todos') {
    nivelRisco = 'Baixo';
  }

  // Análise detalhada por pilar
  const problemasIdentificados = [];
  const solucoesRecomendadas = [];

  const desafiosColab = Array.isArray(data.desafios_colaboradores) ? data.desafios_colaboradores : (data.desafios_colaboradores ? [data.desafios_colaboradores] : []);
  const desafiosCom = Array.isArray(data.desafios_comercial) ? data.desafios_comercial : (data.desafios_comercial ? [data.desafios_comercial] : []);
  const difOp = Array.isArray(data.dificuldade_operacional) ? data.dificuldade_operacional : (data.dificuldade_operacional ? [data.dificuldade_operacional] : []);
  const desafiosPos = Array.isArray(data.desafios_posvenda) ? data.desafios_posvenda : (data.desafios_posvenda ? [data.desafios_posvenda] : []);
  const ativAdm = Array.isArray(data.atividades_administrativas) ? data.atividades_administrativas : (data.atividades_administrativas ? [data.atividades_administrativas] : []);

  // 1. Comercial & Vendas
  if (data.perda_oportunidades === 'Frequentemente' || data.perda_oportunidades === 'Eventualmente' || data.atendimento_fora_horario === 'Não' || desafiosCom.includes('Demora no atendimento') || desafiosCom.includes('Captação de novos clientes')) {
    problemasIdentificados.push({
      pilar: 'Comercial',
      problema: 'Perda de Leads & Demora no Atendimento',
      impacto: 'A empresa perde oportunidades qualificadas por não responder com agilidade (especialmente fora do horário comercial) ou demorar a qualificar o lead.'
    });
    solucoesRecomendadas.push({
      agente: 'Agente de Atendimento e Qualificação',
      problemaAlvo: 'Perda de leads',
      comoFunciona: 'Atendimento instantâneo 24/7 no WhatsApp, recepciona faturas de energia, analisa consumo e agenda reuniões diretamente na agenda dos vendedores.'
    });
  }

  if (desafiosCom.includes('Follow-up comercial') || desafiosCom.includes('Recuperação de clientes inativos') || desafiosCom.includes('Baixa conversão de vendas')) {
    problemasIdentificados.push({
      pilar: 'Comercial',
      problema: 'Falta de Follow-up Estruturado e Leads Inativos',
      impacto: 'Orçamentos enviados ficam sem contato cadenciado, derrubando a taxa de conversão final da equipe de vendas.'
    });
    solucoesRecomendadas.push({
      agente: 'Agente Comercial',
      problemaAlvo: 'Falta de follow-up',
      comoFunciona: 'Nutre propostas com mensagens personalizadas, tira dúvidas técnicas e reativa contatos antigos com ofertas sazonais de forma automática.'
    });
  }

  if (data.elaboracao_propostas === 'Manualmente' || data.elaboracao_propostas === 'Por planilhas' || desafiosCom.includes('Elaboração de propostas')) {
    problemasIdentificados.push({
      pilar: 'Comercial & Engenharia',
      problema: 'Demora e Ineficiência na Elaboração de Propostas',
      impacto: 'Dimensionamento manual gera atrasos de horas ou dias para entregar uma estimativa ao cliente, esfriando o interesse de compra.'
    });
    solucoesRecomendadas.push({
      agente: 'Agente de Orçamentação',
      problemaAlvo: 'Demora nas propostas',
      comoFunciona: 'Lê dados da conta de energia (kWp, tarifação, histórico), calcula potência requerida e gera a pré-proposta comercial em menos de 2 minutos.'
    });
  }

  // 2. Gestão de Pessoas & Conhecimento
  if (data.dependencia_funcionarios === 'Sim, muitas' || data.dependencia_funcionarios === 'Sim, algumas' || desafiosColab.includes('Treinamento de novos funcionários') || desafiosColab.includes('Dependência de funcionários específicos')) {
    problemasIdentificados.push({
      pilar: 'Pessoas & Operações',
      problema: 'Dependência de Funcionários-Chave & Treinamento Lento',
      impacto: 'Conhecimento operacional e técnico concentrado em poucas pessoas. Se um colaborador sai ou falta, a operação trava.'
    });
    solucoesRecomendadas.push({
      agente: 'Agente de Conhecimento Interno',
      problemaAlvo: 'Dificuldade de treinamento',
      comoFunciona: 'Centraliza procedimentos operacionais, manuais técnicos de inversores/módulos e normas de segurança em uma base inteligente para consulta instantânea da equipe.'
    });
  }

  // 3. Engenharia & Homologação
  if (difOp.includes('Homologação junto às concessionárias') || difOp.includes('Elaboração de projetos elétricos') || difOp.includes('Controle de documentação') || data.frequencia_retrabalhos === 'Diariamente' || data.frequencia_retrabalhos === 'Semanalmente') {
    problemasIdentificados.push({
      pilar: 'Engenharia',
      problema: 'Falhas na Homologação & Retrabalhos Técnicos',
      impacto: 'Pendências com concessionárias geram notas de devolução, atrasam o cronograma de ligação e aumentam custos da empresa.'
    });
    solucoesRecomendadas.push({
      agente: 'Agente de Engenharia',
      problemaAlvo: 'Falhas na homologação',
      comoFunciona: 'Audita conformidade documental, formulários de acesso e dados do inversor/módulos antes do envio à distribuidora, eliminando reprovações por erros simples.'
    });
  }

  // 4. Operações & Instalação
  if (data.acompanhamento_instalacoes === 'WhatsApp' || data.acompanhamento_instalacoes === 'Não existe acompanhamento estruturado' || difOp.includes('Gestão das equipes de instalação') || difOp.includes('Acompanhamento de obras') || difOp.includes('Agendamento de instalações')) {
    problemasIdentificados.push({
      pilar: 'Operações',
      problema: 'Desorganização e Falta de Padronização das Instalações',
      impacto: 'Comunicação fragmentada no WhatsApp perde histórico de checklists, gera visitas técnicas extras e prejudica a experiência do cliente.'
    });
    solucoesRecomendadas.push({
      agente: 'Agente de Gestão Operacional',
      problemaAlvo: 'Desorganização das instalações',
      comoFunciona: 'Coordena checklists fotográficos de instalação, status de entrega dos kits e envia atualizações automáticas de status para o cliente final.'
    });
  }

  // 5. Pós-Venda & Monitoramento
  if (data.monitoramento_ativo !== 'Sim, todas' || desafiosPos.includes('Monitoramento das usinas instaladas') || desafiosPos.includes('Identificação de falhas de geração')) {
    problemasIdentificados.push({
      pilar: 'Pós-Venda',
      problema: 'Falta de Monitoramento Ativo das Usinas',
      impacto: 'Inversores desarmados ou falhas de sombreamento passam despercebidos até o cliente reclamar da conta, gerando atrito e arranhando a reputação.'
    });
    solucoesRecomendadas.push({
      agente: 'Agente de Monitoramento',
      problemaAlvo: 'Falhas de geração',
      comoFunciona: 'Varre portais de inversores via API (Growatt, Deye, Huawei, Sungrow, etc.), identifica anomalias de geração e alerta o integrador proativamente.'
    });
  }

  if (desafiosPos.includes('Atendimento de chamados') || desafiosPos.includes('Comunicação com clientes') || desafiosPos.includes('Gestão de garantias')) {
    problemasIdentificados.push({
      pilar: 'Pós-Venda',
      problema: 'Sobrecarga de Atendimento no Pós-Venda',
      impacto: 'Equipe perde muito tempo respondendo dúvidas corriqueiras de faturas, créditos de compensação e orientações de Wi-Fi de inversores.'
    });
    solucoesRecomendadas.push({
      agente: 'Agente de Suporte Técnico',
      problemaAlvo: 'Sobrecarga no pós-venda',
      comoFunciona: 'Atende clientes para esclarecimento de créditos nas contas, passo a passo de reconexão de Wi-Fi e abertura de chamados técnicos organizados.'
    });
  }

  // 6. Financeiro & Inadimplência
  if (ativAdm.includes('Cobrança de clientes') || ativAdm.includes('Contas a pagar e receber') || ativAdm.includes('Conciliação financeira')) {
    problemasIdentificados.push({
      pilar: 'Financeiro',
      problema: 'Cobrança Manual & Risco de Inadimplência',
      impacto: 'Esforço manual de envio de boletos e cobrança de etapas de obra consome horas da equipe e afeta a previsibilidade de caixa.'
    });
    solucoesRecomendadas.push({
      agente: 'Agente Financeiro',
      problemaAlvo: 'Inadimplência',
      comoFunciona: 'Executa régua automática de avisos pré-vencimento, cobrança amigável por WhatsApp/e-mail e conciliação por etapas de projeto.'
    });
  }

  // 7. Inteligência Gerencial
  if (data.acompanhamento_indicadores !== 'Sim, integralmente' || ativAdm.includes('Gestão de indicadores') || ativAdm.includes('Alimentação de planilhas e sistemas')) {
    problemasIdentificados.push({
      pilar: 'Gestão & Estratégia',
      problema: 'Falta de Indicadores em Tempo Hábil & Decisões no Escuro',
      impacto: 'Gestores não têm visão instantânea de margem real por projeto, tempo médio de instalação ou eficiência do funil comercial.'
    });
    solucoesRecomendadas.push({
      agente: 'Agente de Inteligência Gerencial',
      problemaAlvo: 'Falta de indicadores',
      comoFunciona: 'Consolida dados operacionais e financeiros, enviando resumos executivos diários no WhatsApp dos sócios com alertas de desvio de margem.'
    });
  }

  // Se nenhum problema específico foi selecionado, garantir os fundamentais
  if (solucoesRecomendadas.length === 0) {
    solucoesRecomendadas.push(
      { agente: 'Agente de Atendimento e Qualificação', problemaAlvo: 'Perda de leads', comoFunciona: 'Atendimento instantâneo 24/7 no WhatsApp e qualificação.' },
      { agente: 'Agente de Orçamentação', problemaAlvo: 'Demora nas propostas', comoFunciona: 'Geração rápida de pré-propostas e estimativas técnicas.' }
    );
  }

  // Determinar o Principal Gargalo
  let principalGargalo = 'Comercial & Propostas';
  if (problemasIdentificados.length > 0) {
    principalGargalo = problemasIdentificados[0].problema;
  }

  return {
    empresa: company,
    responsavel,
    cargo,
    whatsapp,
    email,
    cidade_estado: cidade,
    autorizacao_contato: autorizacao,
    tempo_recuperavel: tempoRecuperavel,
    nivel_risco_operacional: nivelRisco,
    faixa_investimento: data.disposicao_investimento || 'Não informada',
    principal_gargalo: principalGargalo,
    problemasIdentificados,
    solucoesRecomendadas,
    resumoEstrategico: {
      tresProblemas: data.tres_problemas || '',
      atividadeMaisDependente: data.atividade_mais_dependente || '',
      querDiagnosticoGratuito: data.quer_diagnostico_gratuito || 'Sim',
      tempoMercado: data.tempo_mercado || '',
      colaboradores: data.colaboradores || '',
      faturamento: data.faturamento || '',
      instalacoesMes: data.instalacoes_mes || ''
    }
  };
}

/**
 * Envio de E-mail de Notificação para Dan Cunha
 */
function sendEmailNotification(analysis) {
  return new Promise((resolve) => {
    const subject = `🚨 Nova Resposta: Diagnóstico Solar — ${analysis.empresa} (${analysis.responsavel})`;

    // Formatar texto das soluções
    const agentesText = analysis.solucoesRecomendadas.map(s => `• ${s.agente}: ${s.comoFunciona}`).join('\n');
    const problemasText = analysis.problemasIdentificados.map(p => `• [${p.pilar}] ${p.problema}: ${p.impacto}`).join('\n');

    const emailBody = `
================================================================================
NOVA RESPOSTA DE DIAGNÓSTICO DE EFICIÊNCIA OPERACIONAL (ENERGIA SOLAR)
================================================================================

DADOS DO RESPONSÁVEL E EMPRESA:
--------------------------------------------------------------------------------
• Empresa: ${analysis.empresa}
• Responsável: ${analysis.responsavel} (${analysis.cargo})
• WhatsApp: ${analysis.whatsapp} ( https://wa.me/55${analysis.whatsapp.replace(/\D/g, '')} )
• E-mail: ${analysis.email}
• Localização: ${analysis.cidade_estado}
• Autorização de Contato: ${analysis.autorizacao_contato}

PERFIL DA EMPRESA:
--------------------------------------------------------------------------------
• Tempo no mercado: ${analysis.resumoEstrategico.tempoMercado}
• Equipe / Colaboradores: ${analysis.resumoEstrategico.colaboradores}
• Instalações por mês: ${analysis.resumoEstrategico.instalacoesMes}
• Faturamento mensal: ${analysis.resumoEstrategico.faturamento}

DIAGNÓSTICO E GARGALOS IDENTIFICADOS:
--------------------------------------------------------------------------------
• Tempo estimado que pode ser economizado: ${analysis.tempo_recuperavel}
• Nível de Risco de Dependência Manual: ${analysis.nivel_risco_operacional}
• Disposição de Investimento Mensal: ${analysis.faixa_investimento}

PROBLEMAS MAPEADOS NA OPERAÇÃO:
${problemasText}

SOLUÇÕES COMERCIAIS & AGENTES DE IA RECOMENDADOS:
${agentesText}

DOR DECLARADA PELO EMPRESÁRIO:
--------------------------------------------------------------------------------
1. 3 Maiores problemas que gostaria de eliminar:
"${analysis.resumoEstrategico.tresProblemas}"

2. Atividade mais dependente de trabalho humano:
"${analysis.resumoEstrategico.atividadeMaisDependente}"

Acesse o Dashboard Administrativo para ver a resposta completa:
http://localhost:${PORT}/admin
================================================================================
`.trim();

    // Log para arquivo local
    const logEntry = `[${new Date().toISOString()}] EMAIL TO: ${EMAIL_RECIPIENT} | EMPRESA: ${analysis.empresa}\n${emailBody}\n\n`;
    fs.appendFileSync(LOG_PATH, logEntry, 'utf8');

    // Tentar envio via /usr/sbin/sendmail
    try {
      const sendmail = spawn('/usr/sbin/sendmail', ['-t']);
      
      const headers = [
        `To: ${EMAIL_RECIPIENT}`,
        `From: "Diagnostico Solar AI" <noreply@solaraiefficiency.com>`,
        `Subject: ${subject}`,
        `Content-Type: text/plain; charset=UTF-8`,
        `X-Mailer: SolarAI-Diagnostic-Notifier`,
        '',
        emailBody
      ].join('\n');

      sendmail.stdin.write(headers);
      sendmail.stdin.end();

      sendmail.on('close', (code) => {
        if (code === 0) {
          resolve({ status: 'Enviado com sucesso via sendmail', details: `Disparado para ${EMAIL_RECIPIENT}` });
        } else {
          resolve({ status: 'Arquivado no log de e-mails', details: `Sendmail exit ${code}. Registrado em emails_sent.log` });
        }
      });

      sendmail.on('error', (err) => {
        resolve({ status: 'Arquivado no log de e-mails', details: `Sendmail indisponível: ${err.message}. Registrado em emails_sent.log` });
      });
    } catch (err) {
      resolve({ status: 'Arquivado no log de e-mails', details: `Erro de envio: ${err.message}. Registrado em emails_sent.log` });
    }
  });
}

/**
 * Roteamento HTTP
 */
const server = http.createServer(async (req, res) => {
  const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = parsedUrl.pathname;
  const method = req.method;

  // CORS Headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-admin-password');

  if (method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  // Proteção de rotas administrativas
  if (pathname.startsWith('/api/admin/')) {
    const reqPwd = req.headers['x-admin-password'] || parsedUrl.searchParams.get('pwd');
    const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'daniteamo';
    if (reqPwd !== ADMIN_PASSWORD) {
      res.writeHead(401, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ error: 'Não autorizado. Senha incorreta.' }));
      return;
    }
  }

  // -------------------------------------------------------------
  // API: Envio de Diagnóstico
  // -------------------------------------------------------------
  if (pathname === '/api/diagnostico' && method === 'POST') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', async () => {
      try {
        const data = JSON.parse(body);

        // Análise
        const analysis = analyzeDiagnostic(data);

        // Envio de E-mail
        const emailResult = await sendEmailNotification(analysis);

        // Persistência no SQLite
        const insertStmt = db.prepare(`
          INSERT INTO diagnosticos (
            empresa, responsavel, cargo, whatsapp, email, cidade_estado,
            autorizacao_contato, respostas_json, analise_problemas_json,
            solucoes_recomendadas_json, tempo_recuperavel, nivel_risco_operacional,
            faixa_investimento, principal_gargalo, email_status, email_log
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        const result = insertStmt.run(
          analysis.empresa,
          analysis.responsavel,
          analysis.cargo,
          analysis.whatsapp,
          analysis.email,
          analysis.cidade_estado,
          analysis.autorizacao_contato,
          JSON.stringify(data),
          JSON.stringify(analysis.problemasIdentificados),
          JSON.stringify(analysis.solucoesRecomendadas),
          analysis.tempo_recuperavel,
          analysis.nivel_risco_operacional,
          analysis.faixa_investimento,
          analysis.principal_gargalo,
          emailResult.status,
          emailResult.details
        );

        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({
          success: true,
          id: result.lastInsertRowid,
          empresa: analysis.empresa,
          tempo_recuperavel: analysis.tempo_recuperavel,
          nivel_risco_operacional: analysis.nivel_risco_operacional,
          principal_gargalo: analysis.principal_gargalo,
          problemasIdentificados: analysis.problemasIdentificados,
          solucoesRecomendadas: analysis.solucoesRecomendadas,
          emailNotification: emailResult
        }));
      } catch (err) {
        console.error('Erro ao processar diagnóstico:', err);
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: err.message }));
      }
    });
    return;
  }

  // -------------------------------------------------------------
  // API: Listar Diagnósticos (Admin)
  // -------------------------------------------------------------
  if (pathname === '/api/admin/diagnosticos' && method === 'GET') {
    try {
      const selectStmt = db.prepare(`SELECT * FROM diagnosticos ORDER BY created_at DESC`);
      const rows = selectStmt.all();
      
      const parsed = rows.map(r => ({
        ...r,
        respostas: JSON.parse(r.respostas_json || '{}'),
        problemas: JSON.parse(r.analise_problemas_json || '[]'),
        solucoes: JSON.parse(r.solucoes_recomendadas_json || '[]')
      }));

      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(parsed));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: err.message }));
    }
    return;
  }

  // -------------------------------------------------------------
  // API: Detalhes de um Diagnóstico por ID
  // -------------------------------------------------------------
  if (pathname.startsWith('/api/admin/diagnosticos/') && method === 'GET') {
    const id = pathname.split('/').pop();
    try {
      const selectStmt = db.prepare(`SELECT * FROM diagnosticos WHERE id = ?`);
      const row = selectStmt.get(id);
      if (!row) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Registro não encontrado' }));
        return;
      }

      const item = {
        ...row,
        respostas: JSON.parse(row.respostas_json || '{}'),
        problemas: JSON.parse(row.analise_problemas_json || '[]'),
        solucoes: JSON.parse(row.solucoes_recomendadas_json || '[]')
      };

      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(item));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: err.message }));
    }
    return;
  }

  // -------------------------------------------------------------
  // API: Excluir Diagnóstico por ID
  // -------------------------------------------------------------
  if (pathname.startsWith('/api/admin/diagnosticos/') && method === 'DELETE') {
    const id = pathname.split('/').pop();
    try {
      const delStmt = db.prepare(`DELETE FROM diagnosticos WHERE id = ?`);
      delStmt.run(id);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ success: true, message: 'Excluído com sucesso' }));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: err.message }));
    }
    return;
  }

  // -------------------------------------------------------------
  // API: Métricas Executivas
  // -------------------------------------------------------------
  if (pathname === '/api/admin/metrics' && method === 'GET') {
    try {
      const countStmt = db.prepare(`SELECT COUNT(*) as total FROM diagnosticos`);
      const total = countStmt.get().total;

      const riskStmt = db.prepare(`SELECT nivel_risco_operacional, COUNT(*) as count FROM diagnosticos GROUP BY nivel_risco_operacional`);
      const risks = riskStmt.all();

      const investStmt = db.prepare(`SELECT faixa_investimento, COUNT(*) as count FROM diagnosticos GROUP BY faixa_investimento`);
      const investments = investStmt.all();

      const latestStmt = db.prepare(`SELECT id, empresa, responsavel, created_at FROM diagnosticos ORDER BY created_at DESC LIMIT 5`);
      const latest = latestStmt.all();

      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ total, risks, investments, latest }));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: err.message }));
    }
    return;
  }

  // -------------------------------------------------------------
  // API: Teste de E-mail
  // -------------------------------------------------------------
  if (pathname === '/api/admin/test-email' && method === 'POST') {
    const dummy = {
      empresa: 'Empresa Teste Solar',
      responsavel: 'Dan Cunha',
      cargo: 'Diretor',
      whatsapp: '(11) 99999-9999',
      email: 'dancunha@me.com',
      cidade_estado: 'São Paulo / SP',
      autorizacao_contato: 'Autorizado',
      tempo_recuperavel: '25h a 40h/semana',
      nivel_risco_operacional: 'Crítico / Alto',
      faixa_investimento: 'De R$ 2.500 a R$ 5.000',
      problemasIdentificados: [
        { pilar: 'Comercial', problema: 'Perda de leads', impacto: 'Demora no atendimento WhatsApp' }
      ],
      solucoesRecomendadas: [
        { agente: 'Agente de Atendimento e Qualificação', comoFunciona: 'Atendimento instantâneo 24/7' }
      ],
      resumoEstrategico: {
        tresProblemas: '1. Perda de leads; 2. Propostas lentas; 3. Homologação.',
        atividadeMaisDependente: 'Orçamentação manual e acompanhamento no WhatsApp.',
        tempoMercado: 'De 3 a 5 anos',
        colaboradores: '11 a 20',
        faturamento: 'R$ 300 mil a R$ 500 mil',
        instalacoesMes: 'De 11 a 20'
      }
    };

    const emailResult = await sendEmailNotification(dummy);
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(emailResult));
    return;
  }

  // -------------------------------------------------------------
  // API: Exportar CSV
  // -------------------------------------------------------------
  if (pathname === '/api/admin/export' && method === 'GET') {
    try {
      const rows = db.prepare(`SELECT * FROM diagnosticos ORDER BY created_at DESC`).all();
      let csv = 'ID;Data;Empresa;Responsavel;Cargo;WhatsApp;Email;Cidade;Tempo Recuperavel;Risco;Investimento;Gargalo Principal\n';
      rows.forEach(r => {
        csv += `"${r.id}";"${r.created_at}";"${(r.empresa||'').replace(/"/g, '""')}";"${(r.responsavel||'').replace(/"/g, '""')}";"${(r.cargo||'').replace(/"/g, '""')}";"${r.whatsapp}";"${r.email}";"${r.cidade_estado}";"${r.tempo_recuperavel}";"${r.nivel_risco_operacional}";"${r.faixa_investimento}";"${r.principal_gargalo}"\n`;
      });

      res.writeHead(200, {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="diagnosticos_solar.csv"'
      });
      res.end('\uFEFF' + csv);
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: err.message }));
    }
    return;
  }

  // -------------------------------------------------------------
  // Arquivos Estáticos (Front-end & Admin)
  // -------------------------------------------------------------
  let filePath = '';
  if (pathname === '/' || pathname === '/index.html') {
    filePath = path.join(__dirname, 'index.html');
  } else if (pathname === '/admin' || pathname === '/admin.html') {
    filePath = path.join(__dirname, 'admin.html');
  } else if (pathname === '/relatorio' || pathname === '/relatorio.html') {
    filePath = path.join(__dirname, 'relatorio.html');
  } else {
    filePath = path.join(__dirname, pathname);
  }

  const ext = path.extname(filePath).toLowerCase();
  const mimeTypes = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.svg': 'image/svg+xml'
  };

  const contentType = mimeTypes[ext] || 'application/octet-stream';

  fs.readFile(filePath, (err, content) => {
    if (err) {
      if (err.code === 'ENOENT') {
        res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end('<h1>404 — Página Não Encontrada</h1>');
      } else {
        res.writeHead(500, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(`<h1>500 — Erro Interno: ${err.code}</h1>`);
      }
    } else {
      res.writeHead(200, { 'Content-Type': contentType });
      res.end(content, 'utf-8');
    }
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`====================================================`);
  console.log(`☀️  SolarAI Efficiency Server rodando na porta ${PORT}`);
  console.log(`🌐  Site do Diagnóstico: http://localhost:${PORT}`);
  console.log(`📊  Dashboard Admin:      http://localhost:${PORT}/admin`);
  console.log(`📩  Notificações de e-mail enviadas para: ${EMAIL_RECIPIENT}`);
  console.log(`💾  Banco de Dados SQLite: ${DB_PATH}`);
  console.log(`====================================================`);
});
