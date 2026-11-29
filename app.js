/**
 * SolarAI Efficiency — Diagnóstico & Agentes de IA para Integradores
 * Motor interativo de diagnóstico, validação moderna e recomendações
 */

document.addEventListener('DOMContentLoaded', () => {
  // Elementos principais
  const form = document.getElementById('solar-diagnostic-form');
  const sections = Array.from(document.querySelectorAll('.form-section-block'));
  const totalSections = sections.length;
  
  const stepIndicator = document.getElementById('step-indicator');
  const percentIndicator = document.getElementById('percent-indicator');
  const progressFill = document.getElementById('progress-fill');
  const progressTrack = document.getElementById('progress-track');
  const stepPills = Array.from(document.querySelectorAll('.step-pill'));
  
  const btnPrev = document.getElementById('btn-prev-step');
  const btnNext = document.getElementById('btn-next-step');
  const btnSubmit = document.getElementById('btn-submit-form');
  
  const btnModeWizard = document.getElementById('btn-mode-wizard');
  const btnModeFull = document.getElementById('btn-mode-full');
  const progressBarContainer = document.getElementById('wizard-progress-bar');
  const diagnosisCard = document.querySelector('.diagnosis-card');
  
  const resultPanel = document.getElementById('diagnosis-result-panel');
  const btnShareWhatsapp = document.getElementById('btn-share-whatsapp');
  const btnPrint = document.getElementById('btn-print-diagnosis');
  const btnRestart = document.getElementById('btn-restart-survey');

  let currentStep = 1;
  let isFullMode = false;
  let diagnosticSummary = null;

  const sectionTitles = [
    'Perfil da empresa',
    'Gestão de pessoas',
    'Gestão comercial',
    'Engenharia e operações',
    'Pós-venda e relacionamento',
    'Gestão administrativa e financeira',
    'Automação e inteligência artificial',
    'Diagnóstico estratégico',
    'Informações para contato'
  ];

  // Recuperar dados do LocalStorage se existirem
  loadDraft();

  // Alternar Modos: Passo a Passo vs Lista Completa
  btnModeWizard.addEventListener('click', () => {
    isFullMode = false;
    btnModeWizard.classList.add('active');
    btnModeFull.classList.remove('active');
    diagnosisCard.classList.remove('full-mode');
    progressBarContainer.style.display = 'block';
    updateWizardUI();
  });

  btnModeFull.addEventListener('click', () => {
    isFullMode = true;
    btnModeFull.classList.add('active');
    btnModeWizard.classList.remove('active');
    diagnosisCard.classList.add('full-mode');
    progressBarContainer.style.display = 'none';
    btnPrev.style.display = 'none';
    btnNext.style.display = 'none';
    btnSubmit.style.display = 'inline-flex';
  });

  // Navegação do Wizard
  btnNext.addEventListener('click', () => {
    if (validateStep(currentStep)) {
      if (currentStep < totalSections) {
        currentStep++;
        updateWizardUI();
        saveDraft();
        scrollToCard();
      }
    }
  });

  btnPrev.addEventListener('click', () => {
    if (currentStep > 1) {
      currentStep--;
      updateWizardUI();
      scrollToCard();
    }
  });

  // Clique nos pills de etapas do wizard
  stepPills.forEach(pill => {
    pill.addEventListener('click', () => {
      const targetStep = parseInt(pill.dataset.step, 10);
      if (targetStep < currentStep || validateStep(currentStep)) {
        currentStep = targetStep;
        updateWizardUI();
        scrollToCard();
      }
    });
  });

  function updateWizardUI() {
    if (isFullMode) return;

    sections.forEach((sec, index) => {
      const stepNum = index + 1;
      if (stepNum === currentStep) {
        sec.classList.add('active');
      } else {
        sec.classList.remove('active');
      }
    });

    const percent = Math.round((currentStep / totalSections) * 100);
    stepIndicator.textContent = `Etapa ${currentStep} de ${totalSections}: ${sectionTitles[currentStep - 1]}`;
    percentIndicator.textContent = `${percent}% concluído`;
    progressFill.style.width = `${percent}%`;
    progressTrack.setAttribute('aria-valuenow', percent);

    stepPills.forEach((pill, idx) => {
      const pillStep = idx + 1;
      pill.classList.remove('active');
      if (pillStep === currentStep) {
        pill.classList.add('active');
      } else if (pillStep < currentStep) {
        pill.classList.add('completed');
      }
    });

    // Controle dos botões Prev, Next e Submit
    btnPrev.style.display = currentStep > 1 ? 'inline-flex' : 'none';

    if (currentStep === totalSections) {
      btnNext.style.display = 'none';
      btnSubmit.style.display = 'inline-flex';
    } else {
      btnNext.style.display = 'inline-flex';
      btnSubmit.style.display = 'none';
    }
  }

  function scrollToCard() {
    diagnosisCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // Validação por Etapa
  function validateStep(stepNumber) {
    const section = document.getElementById(`section-${stepNumber}`);
    if (!section) return true;

    let isValid = true;
    const requiredInputs = Array.from(section.querySelectorAll('[required]'));

    // Agrupar radio buttons por nome
    const checkedRadios = new Set();

    for (const input of requiredInputs) {
      if (input.type === 'radio') {
        const name = input.name;
        if (!checkedRadios.has(name)) {
          const group = section.querySelectorAll(`input[type="radio"][name="${name}"]`);
          const isGroupChecked = Array.from(group).some(r => r.checked);
          if (!isGroupChecked) {
            isValid = false;
            highlightErrorGroup(group[0]);
          } else {
            clearErrorGroup(group[0]);
          }
          checkedRadios.add(name);
        }
      } else if (input.type === 'email') {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(input.value.trim())) {
          isValid = false;
          highlightInput(input);
        } else {
          clearInputError(input);
        }
      } else if (input.type === 'tel') {
        if (input.value.trim().length < 8) {
          isValid = false;
          highlightInput(input);
        } else {
          clearInputError(input);
        }
      } else {
        if (!input.value.trim()) {
          isValid = false;
          highlightInput(input);
        } else {
          clearInputError(input);
        }
      }
    }

    if (!isValid) {
      const firstInvalid = section.querySelector('.has-error, input:invalid');
      if (firstInvalid) {
        firstInvalid.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }

    return isValid;
  }

  function highlightInput(input) {
    input.classList.add('has-error');
    const errId = input.dataset.error;
    if (errId) {
      const errEl = document.getElementById(errId);
      if (errEl) errEl.style.display = 'flex';
    }
  }

  function clearInputError(input) {
    input.classList.remove('has-error');
    const errId = input.dataset.error;
    if (errId) {
      const errEl = document.getElementById(errId);
      if (errEl) errEl.style.display = 'none';
    }
  }

  function highlightErrorGroup(radioInput) {
    const card = radioInput.closest('.question-card');
    if (card) {
      card.style.borderColor = 'var(--danger-rose)';
      card.style.background = 'rgba(244, 63, 94, 0.08)';
    }
  }

  function clearErrorGroup(radioInput) {
    const card = radioInput.closest('.question-card');
    if (card) {
      card.style.borderColor = '';
      card.style.background = '';
    }
  }

  // Limpar erro no input ao digitar
  form.addEventListener('input', (e) => {
    if (e.target.classList.contains('has-error')) {
      clearInputError(e.target);
    }
    saveDraft();
  });

  form.addEventListener('change', (e) => {
    if (e.target.type === 'radio') {
      clearErrorGroup(e.target);
    }
    saveDraft();
  });

  // Submissão do Formulário
  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    // Validar todas as seções
    let allValid = true;
    for (let i = 1; i <= totalSections; i++) {
      if (!validateStep(i)) {
        allValid = false;
        if (!isFullMode) {
          currentStep = i;
          updateWizardUI();
        }
        break;
      }
    }

    if (!allValid) return;

    // Coletar dados
    const formData = new FormData(form);
    const data = {};
    for (const [key, value] of formData.entries()) {
      if (data[key]) {
        if (!Array.isArray(data[key])) {
          data[key] = [data[key]];
        }
        data[key].push(value);
      } else {
        data[key] = value;
      }
    }

    // Feedback visual no botão de envio
    const originalBtnText = btnSubmit.innerHTML;
    btnSubmit.disabled = true;
    btnSubmit.innerHTML = `
      <span class="pulse-dot"></span>
      Processando & Notificando Especialista...
    `;

    try {
      // Enviar ao backend para arquivamento no SQLite e notificação de e-mail para dancunha@me.com
      const response = await fetch('/api/diagnostico', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });

      if (response.ok) {
        const result = await response.json();
        processDiagnostic(data, result);
      } else {
        // Fallback local caso haja falha de rede
        processDiagnostic(data);
      }
    } catch (err) {
      console.warn('Backend offline ou erro de rede, processando localmente:', err);
      processDiagnostic(data);
    } finally {
      btnSubmit.disabled = false;
      btnSubmit.innerHTML = originalBtnText;
    }
  });

  function processDiagnostic(data, serverResult) {
    const company = data.company_name || 'Sua Empresa';
    document.getElementById('res-company-name').textContent = company;

    // Horas economizáveis
    const horasMap = {
      'Até 5 horas': '5h a 8h',
      'De 5 a 10 horas': '10h a 15h',
      'De 10 a 20 horas': '15h a 25h',
      'De 20 a 40 horas': '25h a 40h',
      'Mais de 40 horas': '40h+'
    };
    const hoursSaved = horasMap[data.horas_repetitivas] || '20h+';
    document.getElementById('res-hours-saved').textContent = hoursSaved;

    // Risco de dependência manual
    let manualRisk = 'Moderado';
    if (data.dependencia_funcionarios === 'Sim, muitas' || data.processos_padronizados === 'Não') {
      manualRisk = 'Crítico / Alto';
    } else if (data.dependencia_funcionarios === 'Não' && data.processos_padronizados === 'Sim, todos') {
      manualRisk = 'Baixo';
    }
    document.getElementById('res-manual-risk').textContent = manualRisk;

    // Prioridade de Implantação
    let topDomain = 'Comercial & Propostas';
    if (data.perda_oportunidades === 'Frequentemente' || (Array.isArray(data.desafios_comercial) && data.desafios_comercial.includes('Demora no atendimento'))) {
      topDomain = 'Atendimento & Follow-up';
    } else if (data.frequencia_retrabalhos === 'Diariamente' || data.frequencia_retrabalhos === 'Semanalmente') {
      topDomain = 'Engenharia & Obras';
    } else if (data.monitoramento_ativo === 'Não realiza monitoramento') {
      topDomain = 'Monitoramento & Pós-venda';
    }
    document.getElementById('res-top-domain').textContent = topDomain;

    // Identificar Agentes Recomendados com base nas dores declaradas
    const recommendedAgents = [];

    // 1. Agente de atendimento e qualificação
    if (
      data.perda_oportunidades === 'Frequentemente' ||
      data.perda_oportunidades === 'Eventualmente' ||
      data.atendimento_fora_horario === 'Não' ||
      (Array.isArray(data.desafios_comercial) && (data.desafios_comercial.includes('Captação de novos clientes') || data.desafios_comercial.includes('Demora no atendimento') || data.desafios_comercial.includes('Qualificação de leads')))
    ) {
      recommendedAgents.push({
        name: 'Agente de Atendimento e Qualificação',
        problem: 'Perda de leads & demora no WhatsApp',
        desc: 'Atende clientes em 30 segundos 24/7, analisa faturas de energia e agenda visitas técnicas/reuniões direto com seu time comercial.'
      });
    }

    // 2. Agente comercial
    if (
      Array.isArray(data.desafios_comercial) &&
      (data.desafios_comercial.includes('Follow-up comercial') || data.desafios_comercial.includes('Recuperação de clientes inativos') || data.desafios_comercial.includes('Baixa conversão de vendas'))
    ) {
      recommendedAgents.push({
        name: 'Agente Comercial',
        problem: 'Falta de follow-up e orçamentos parados',
        desc: 'Nutre propostas enviadas com cadência inteligente, quebra objeções frequentes e reativa clientes antigos sem exigir esforço dos vendedores.'
      });
    }

    // 3. Agente de orçamentação
    if (
      data.elaboracao_propostas === 'Manualmente' ||
      data.elaboracao_propostas === 'Por planilhas' ||
      (Array.isArray(data.desafios_comercial) && data.desafios_comercial.includes('Elaboração de propostas'))
    ) {
      recommendedAgents.push({
        name: 'Agente de Orçamentação',
        problem: 'Demora na elaboração de propostas',
        desc: 'Lê faturas em PDF ou foto pelo WhatsApp, faz o pré-dimensionamento de kWp e envia proposta preliminar ao cliente em até 2 minutos.'
      });
    }

    // 4. Agente de conhecimento interno
    if (
      data.dependencia_funcionarios === 'Sim, muitas' ||
      data.dependencia_funcionarios === 'Sim, algumas' ||
      (Array.isArray(data.desafios_colaboradores) && (data.desafios_colaboradores.includes('Treinamento de novos funcionários') || data.desafios_colaboradores.includes('Dependência de funcionários específicos')))
    ) {
      recommendedAgents.push({
        name: 'Agente de Conhecimento Interno',
        problem: 'Dificuldade de treinamento e perda de know-how',
        desc: 'Centraliza normas técnicas (NBRs, manuais de inversores e regras de concessionárias) e responde dúvidas operacionais da equipe instantaneamente.'
      });
    }

    // 5. Agente de engenharia
    if (
      Array.isArray(data.dificuldade_operacional) &&
      (data.dificuldade_operacional.includes('Homologação junto às concessionárias') || data.dificuldade_operacional.includes('Elaboração de projetos elétricos') || data.dificuldade_operacional.includes('Controle de documentação'))
    ) {
      recommendedAgents.push({
        name: 'Agente de Engenharia',
        problem: 'Falhas na homologação e documentação técnica',
        desc: 'Audita formulários de acesso, diagramas unifilares e memoriais descritivos conforme as exigências da distribuidora local antes do protocolo.'
      });
    }

    // 6. Agente de gestão operacional
    if (
      data.acompanhamento_instalacoes === 'WhatsApp' ||
      data.acompanhamento_instalacoes === 'Não existe acompanhamento estruturado' ||
      (Array.isArray(data.dificuldade_operacional) && (data.dificuldade_operacional.includes('Agendamento de instalações') || data.dificuldade_operacional.includes('Gestão das equipes de instalação') || data.dificuldade_operacional.includes('Acompanhamento de obras')))
    ) {
      recommendedAgents.push({
        name: 'Agente de Gestão Operacional',
        problem: 'Desorganização de cronogramas e equipes de campo',
        desc: 'Gerencia checklists de instalação com fotos, sincroniza entrega de kits fotovoltaicos e atualiza clientes sobre cada etapa da obra.'
      });
    }

    // 7. Agente de monitoramento
    if (
      data.monitoramento_ativo !== 'Sim, todas' ||
      (Array.isArray(data.desafios_posvenda) && (data.desafios_posvenda.includes('Monitoramento das usinas instaladas') || data.desafios_posvenda.includes('Identificação de falhas de geração')))
    ) {
      recommendedAgents.push({
        name: 'Agente de Monitoramento',
        problem: 'Falhas de geração e perda de créditos solares',
        desc: 'Conecta-se às APIs dos inversores e detecta anomalias de geração ou inversores offline, disparando alertas antes que o cliente perceba.'
      });
    }

    // 8. Agente de suporte técnico
    if (
      Array.isArray(data.desafios_posvenda) &&
      (data.desafios_posvenda.includes('Atendimento de chamados') || data.desafios_posvenda.includes('Gestão de garantias') || data.desafios_posvenda.includes('Comunicação com clientes'))
    ) {
      recommendedAgents.push({
        name: 'Agente de Suporte Técnico',
        problem: 'Sobrecarga de chamados no pós-venda',
        desc: 'Tira dúvidas sobre fatura de energia, orienta reconfiguração de Wi-Fi dos inversores e realiza triagem automática de garantias.'
      });
    }

    // 9. Agente financeiro
    if (
      Array.isArray(data.atividades_administrativas) &&
      (data.atividades_administrativas.includes('Cobrança de clientes') || data.atividades_administrativas.includes('Conciliação financeira') || data.atividades_administrativas.includes('Contas a pagar e receber'))
    ) {
      recommendedAgents.push({
        name: 'Agente Financeiro',
        problem: 'Cobrança manual e risco de inadimplência',
        desc: 'Automatiza réguas de cobrança pré e pós-vencimento via WhatsApp/e-mail e concilia pagamentos vinculados às etapas de entrega.'
      });
    }

    // 10. Agente de inteligência gerencial
    if (
      data.acompanhamento_indicadores !== 'Sim, integralmente' ||
      (Array.isArray(data.atividades_administrativas) && data.atividades_administrativas.includes('Gestão de indicadores'))
    ) {
      recommendedAgents.push({
        name: 'Agente de Inteligência Gerencial',
        problem: 'Falta de indicadores e visão consolidada',
        desc: 'Gera resumos diários e alertas no WhatsApp da diretoria com ticket médio, margem de contribuição, funil de propostas e prazos de instalação.'
      });
    }

    // Renderizar agentes na tela
    const recContainer = document.getElementById('recommended-agents-list');
    recContainer.innerHTML = '';
    recommendedAgents.forEach(agent => {
      const card = document.createElement('div');
      card.className = 'agent-rec-card';
      card.innerHTML = `
        <div class="agent-rec-problem">🎯 ${agent.problem}</div>
        <h4 class="agent-rec-name">${agent.name}</h4>
        <p class="agent-rec-desc">${agent.desc}</p>
      `;
      recContainer.appendChild(card);
    });

    // Armazenar resumo para WhatsApp
    diagnosticSummary = {
      empresa: company,
      responsavel: data.contact_name,
      cargo: data.contact_role,
      whatsapp: data.contact_whatsapp,
      email: data.contact_email,
      cidade: data.contact_location,
      topDomain,
      hoursSaved,
      agentes: recommendedAgents.map(a => a.name)
    };

    // Esconder formulário e mostrar resultados
    form.style.display = 'none';
    progressBarContainer.style.display = 'none';
    resultPanel.style.display = 'block';
    resultPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });

    // Limpar rascunho
    localStorage.removeItem('solar_diagnostic_draft');
  }

  // Compartilhar no WhatsApp
  btnShareWhatsapp.addEventListener('click', () => {
    if (!diagnosticSummary) return;

    const agentsList = diagnosticSummary.agentes.map(a => `• ${a}`).join('%0A');
    const msg = 
      `*Diagnóstico de Eficiência Solar — ${diagnosticSummary.empresa}*%0A%0A` +
      `*Responsável:* ${diagnosticSummary.responsavel} (${diagnosticSummary.cargo})%0A` +
      `*Localização:* ${diagnosticSummary.cidade}%0A` +
      `*Prioridade Principal:* ${diagnosticSummary.topDomain}%0A` +
      `*Tempo Estimado Recuperável:* ${diagnosticSummary.hoursSaved}%0A%0A` +
      `*Agentes de IA Recomendados:*%0A${agentsList}%0A%0A` +
      `Gostaria de agendar a apresentação deste diagnóstico e ver demonstrações práticas das soluções de IA!`;

    // WhatsApp URL (substitua pelo número de atendimento desejado ou abra o seletor)
    const waUrl = `https://api.whatsapp.com/send?text=${msg}`;
    window.open(waUrl, '_blank');
  });

  // Imprimir / Salvar PDF
  btnPrint.addEventListener('click', () => {
    window.print();
  });

  // Refazer
  btnRestart.addEventListener('click', () => {
    form.reset();
    resultPanel.style.display = 'none';
    form.style.display = 'block';
    if (!isFullMode) {
      progressBarContainer.style.display = 'block';
      currentStep = 1;
      updateWizardUI();
    }
    scrollToCard();
  });

  // Auto-save no localStorage
  function saveDraft() {
    try {
      const formData = new FormData(form);
      const obj = {};
      for (const [key, val] of formData.entries()) {
        if (obj[key]) {
          if (!Array.isArray(obj[key])) obj[key] = [obj[key]];
          obj[key].push(val);
        } else {
          obj[key] = val;
        }
      }
      localStorage.setItem('solar_diagnostic_draft', JSON.stringify(obj));
    } catch (e) {
      // Ignorar erros de quota em modo anônimo
    }
  }

  function loadDraft() {
    try {
      const saved = localStorage.getItem('solar_diagnostic_draft');
      if (!saved) return;
      const data = JSON.parse(saved);
      for (const key in data) {
        const val = data[key];
        const inputs = form.querySelectorAll(`[name="${key}"]`);
        if (!inputs.length) continue;

        if (inputs[0].type === 'checkbox') {
          const values = Array.isArray(val) ? val : [val];
          inputs.forEach(input => {
            input.checked = values.includes(input.value);
          });
        } else if (inputs[0].type === 'radio') {
          inputs.forEach(input => {
            input.checked = (input.value === val);
          });
        } else {
          inputs[0].value = val;
        }
      }
    } catch (e) {
      // Falha silenciosa
    }
  }

  // Inicializar UI
  updateWizardUI();
});
