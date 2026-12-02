/**
 * SolarAI Efficiency — Script do Dashboard Administrativo
 */

document.addEventListener('DOMContentLoaded', () => {
  const ADMIN_PWD_KEY = 'solar_admin_pwd';
  let adminPassword = sessionStorage.getItem(ADMIN_PWD_KEY) || '';
  let allDiagnosticos = [];

  const loginOverlay = document.getElementById('admin-login-overlay');
  const loginForm = document.getElementById('admin-login-form');
  const passwordInput = document.getElementById('admin-password-input');
  const loginError = document.getElementById('admin-login-error');
  const btnExportCsv = document.getElementById('btn-export-csv');

  const tableBody = document.getElementById('diagnosticos-table-body');
  const searchInput = document.getElementById('admin-search-input');
  const filterRisk = document.getElementById('filter-risk');
  const btnRefresh = document.getElementById('btn-refresh-data');
  const btnTestEmail = document.getElementById('btn-test-email');

  // KPIs
  const kpiTotal = document.getElementById('kpi-total-diagnosticos');
  const kpiAvgHours = document.getElementById('kpi-avg-hours');
  const kpiHighRiskPct = document.getElementById('kpi-high-risk-pct');

  // Modal
  const modal = document.getElementById('modal-dossier');
  const btnCloseModal = document.getElementById('btn-close-modal');
  const modalPrint = document.getElementById('modal-btn-print');

  function getAuthHeaders() {
    return { 'x-admin-password': adminPassword };
  }

  function unlockAdmin() {
    loginOverlay.style.display = 'none';
    if (btnExportCsv) {
      btnExportCsv.href = `/api/admin/export?pwd=${encodeURIComponent(adminPassword)}`;
    }
    loadDiagnosticos();
  }

  if (adminPassword === 'daniteamo') {
    unlockAdmin();
  }

  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = passwordInput.value.trim();
    if (val === 'daniteamo') {
      adminPassword = val;
      sessionStorage.setItem(ADMIN_PWD_KEY, val);
      loginError.style.display = 'none';
      unlockAdmin();
    } else {
      loginError.style.display = 'block';
      passwordInput.value = '';
      passwordInput.focus();
    }
  });

  btnRefresh.addEventListener('click', loadDiagnosticos);

  // Busca e Filtros
  searchInput.addEventListener('input', applyFilters);
  filterRisk.addEventListener('change', applyFilters);

  // Teste de e-mail
  btnTestEmail.addEventListener('click', async () => {
    btnTestEmail.disabled = true;
    btnTestEmail.innerHTML = `<span>⏳ Enviando teste...</span>`;

    try {
      const res = await fetch('/api/admin/test-email', { method: 'POST', headers: getAuthHeaders() });
      const data = await res.json();
      alert(`Resultado do envio de teste para dancunha@me.com:\n\nStatus: ${data.status}\nDetalhes: ${data.details}`);
    } catch (err) {
      alert(`Erro ao testar envio de e-mail: ${err.message}`);
    } finally {
      btnTestEmail.disabled = false;
      btnTestEmail.innerHTML = `
        <svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
        Testar Notificação de E-mail
      `;
    }
  });

  // Fechar modal
  btnCloseModal.addEventListener('click', () => modal.close());
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.close();
  });

  modalPrint.addEventListener('click', () => window.print());

  async function loadDiagnosticos() {
    tableBody.innerHTML = `<tr><td colspan="9" class="loading-cell">Carregando diagnósticos recebidos...</td></tr>`;

    try {
      const res = await fetch('/api/admin/diagnosticos', { headers: getAuthHeaders() });
      if (!res.ok) throw new Error('Falha ao obter diagnósticos');
      allDiagnosticos = await res.json();

      updateKPIs(allDiagnosticos);
      applyFilters();
    } catch (err) {
      tableBody.innerHTML = `<tr><td colspan="9" class="loading-cell" style="color: #fda4af;">Erro ao carregar dados: ${err.message}</td></tr>`;
    }
  }

  function updateKPIs(items) {
    const total = items.length;
    kpiTotal.textContent = total;

    if (total === 0) {
      kpiHighRiskPct.textContent = '0%';
      return;
    }

    const highRiskCount = items.filter(i => (i.nivel_risco_operacional || '').includes('Crítico') || (i.nivel_risco_operacional || '').includes('Alto')).length;
    const highRiskPct = Math.round((highRiskCount / total) * 100);
    kpiHighRiskPct.textContent = `${highRiskPct}%`;

    // Pegar horas frequentes
    const horasList = items.map(i => i.tempo_recuperavel).filter(Boolean);
    if (horasList.length > 0) {
      kpiAvgHours.textContent = horasList[0];
    }
  }

  function applyFilters() {
    const term = searchInput.value.toLowerCase().trim();
    const risk = filterRisk.value;

    const filtered = allDiagnosticos.filter(item => {
      const matchSearch =
        !term ||
        (item.empresa || '').toLowerCase().includes(term) ||
        (item.responsavel || '').toLowerCase().includes(term) ||
        (item.whatsapp || '').includes(term) ||
        (item.email || '').toLowerCase().includes(term) ||
        (item.cidade_estado || '').toLowerCase().includes(term);

      const matchRisk = !risk || (item.nivel_risco_operacional || '').includes(risk);

      return matchSearch && matchRisk;
    });

    renderTable(filtered);
  }

  function renderTable(items) {
    if (items.length === 0) {
      tableBody.innerHTML = `<tr><td colspan="9" class="loading-cell">Nenhum diagnóstico encontrado com os filtros atuais.</td></tr>`;
      return;
    }

    tableBody.innerHTML = items.map(item => {
      const date = new Date(item.created_at).toLocaleString('pt-BR', {
        day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
      });

      const cleanPhone = (item.whatsapp || '').replace(/\D/g, '');
      const waLink = `https://wa.me/55${cleanPhone}`;

      let riskBadge = 'badge-info';
      if ((item.nivel_risco_operacional || '').includes('Crítico') || (item.nivel_risco_operacional || '').includes('Alto')) {
        riskBadge = 'badge-warning';
      } else if ((item.nivel_risco_operacional || '').includes('Baixo')) {
        riskBadge = 'badge-success';
      }

      const emailStatusClass = (item.email_status || '').includes('sucesso') ? 'sent' : 'logged';

      return `
        <tr>
          <td>#${item.id}</td>
          <td><span style="font-size: 0.8rem; white-space: nowrap;">${date}</span></td>
          <td>
            <span class="company-cell">${escapeHtml(item.empresa)}</span>
            <span class="location-cell">${escapeHtml(item.cidade_estado || 'Não informado')}</span>
          </td>
          <td>
            <strong style="color: #f1f5f9;">${escapeHtml(item.responsavel)}</strong><br>
            <span style="font-size: 0.8rem; color: var(--text-dim);">${escapeHtml(item.cargo || '')}</span>
          </td>
          <td>
            <a href="${waLink}" target="_blank" class="contact-link" title="Abrir conversa no WhatsApp">
              💬 ${escapeHtml(item.whatsapp)}
            </a><br>
            <span style="font-size: 0.8rem; color: var(--text-dim);">${escapeHtml(item.email)}</span>
          </td>
          <td>
            <span class="badge ${riskBadge}">${escapeHtml(item.nivel_risco_operacional || 'Moderado')}</span>
          </td>
          <td>
            <span style="font-size: 0.85rem; color: var(--solar-amber-light);">${escapeHtml(item.faixa_investimento || 'Não informada')}</span>
          </td>
          <td>
            <span class="status-badge ${emailStatusClass}" title="${escapeHtml(item.email_log || '')}">
              ${escapeHtml(item.email_status || 'Arquivado')}
            </span>
          </td>
          <td class="text-right">
            <div class="table-actions">
              <a href="/relatorio?id=${item.id}&auto=pdf" target="_blank" class="btn btn-sm btn-primary" title="Gerar e baixar PDF Executivo automaticamente">
                📄 PDF
              </a>
              <button type="button" class="btn btn-sm btn-outline btn-view-dossier" data-id="${item.id}" title="Ver dossiê completo e análise">
                Ver Dossiê
              </button>
              <button type="button" class="btn btn-sm btn-outline btn-delete" data-id="${item.id}" title="Excluir" style="color: #fda4af;">
                ✕
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join('');

    // Eventos de clique nas linhas
    tableBody.querySelectorAll('.btn-view-dossier').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = parseInt(btn.dataset.id, 10);
        const item = allDiagnosticos.find(d => d.id === id);
        if (item) openDossierModal(item);
      });
    });

    tableBody.querySelectorAll('.btn-delete').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.id;
        if (confirm(`Tem certeza que deseja excluir o diagnóstico #${id}?`)) {
          await deleteDiagnostico(id);
        }
      });
    });
  }

  async function deleteDiagnostico(id) {
    try {
      const res = await fetch(`/api/admin/diagnosticos/${id}`, { method: 'DELETE', headers: getAuthHeaders() });
      if (!res.ok) throw new Error('Erro ao excluir');
      await loadDiagnosticos();
    } catch (err) {
      alert(`Falha ao excluir: ${err.message}`);
    }
  }

  function openDossierModal(item) {
    const date = new Date(item.created_at).toLocaleString('pt-BR');
    document.getElementById('modal-company-title').textContent = item.empresa;
    document.getElementById('modal-date-badge').textContent = `Submetido em: ${date}`;

    document.getElementById('modal-resp-name').textContent = item.responsavel;
    document.getElementById('modal-resp-role').textContent = item.cargo || 'Não informado';
    document.getElementById('modal-resp-whatsapp').textContent = item.whatsapp;
    document.getElementById('modal-resp-email').textContent = item.email;
    document.getElementById('modal-resp-location').textContent = item.cidade_estado || 'Não informado';

    // PDF & WhatsApp Actions
    document.getElementById('modal-btn-pdf-direct').href = `/relatorio?id=${item.id}&auto=pdf`;
    const cleanPhone = (item.whatsapp || '').replace(/\D/g, '');
    const defaultMsg = encodeURIComponent(
      `Olá ${item.responsavel}! Aqui é o Dan Cunha da SolarAI Efficiency. Recebemos o diagnóstico da ${item.empresa} e analisamos os gargalos operacionais que você apontou. Gostaria de apresentar a esteira de Agentes de IA que desenhamos para vocês.`
    );
    document.getElementById('modal-btn-whatsapp-direct').href = `https://wa.me/55${cleanPhone}?text=${defaultMsg}`;

    // Respostas abertas
    const resp = item.respostas || {};
    document.getElementById('modal-tres-problemas').textContent = resp.tres_problemas || 'Não informado';
    document.getElementById('modal-atividade-dependente').textContent = resp.atividade_mais_dependente || 'Não informado';

    // Métricas
    document.getElementById('modal-tempo-mercado').textContent = resp.tempo_mercado || 'Não informado';
    document.getElementById('modal-colaboradores').textContent = resp.colaboradores || 'Não informado';
    document.getElementById('modal-instalacoes-mes').textContent = resp.instalacoes_mes || 'Não informado';
    document.getElementById('modal-faturamento').textContent = resp.faturamento || 'Não informado';
    document.getElementById('modal-horas-desperdicadas').textContent = item.tempo_recuperavel || 'Não informado';
    document.getElementById('modal-investimento').textContent = item.faixa_investimento || 'Não informado';

    // Bloco de Problemas x Soluções
    const psContainer = document.getElementById('modal-problems-solutions-list');
    psContainer.innerHTML = '';

    const problemas = item.problemas || [];
    const solucoes = item.solucoes || [];

    // Parear problemas e soluções correspondentes
    solucoes.forEach((sol, idx) => {
      const prob = problemas[idx] || {
        pilar: 'Operação',
        problema: sol.problemaAlvo || 'Gargalo operacional identificado',
        impacto: 'Fricção em tarefas manuais repetitivas.'
      };

      const card = document.createElement('div');
      card.className = 'ps-item-card';
      card.innerHTML = `
        <div class="ps-header-problem">
          <span class="ps-pill-pilar">${escapeHtml(prob.pilar || 'Gargalo')}</span>
          <div class="ps-problem-title">❌ ${escapeHtml(prob.problema)}</div>
          <div class="ps-problem-desc">${escapeHtml(prob.impacto)}</div>
        </div>
        <div class="ps-body-solution">
          <div class="ps-agent-title">🤖 ${escapeHtml(sol.agente)}</div>
          <div class="ps-agent-desc">${escapeHtml(sol.comoFunciona)}</div>
        </div>
      `;
      psContainer.appendChild(card);
    });

    if (solucoes.length === 0) {
      psContainer.innerHTML = `<p style="color: var(--text-dim);">Nenhum problema grave identificado na triagem preliminar.</p>`;
    }

    // Todas as 30 respostas formatadas
    const fullContainer = document.getElementById('modal-full-answers-content');
    fullContainer.innerHTML = Object.entries(resp).map(([key, val]) => {
      const displayVal = Array.isArray(val) ? val.join(', ') : val;
      return `
        <div class="qa-row">
          <div class="qa-question"><strong>${escapeHtml(formatQuestionKey(key))}:</strong></div>
          <div class="qa-answer">${escapeHtml(String(displayVal || 'Não preenchido'))}</div>
        </div>
      `;
    }).join('');

    modal.showModal();
  }

  function formatQuestionKey(key) {
    const labels = {
      company_name: '1. Nome da empresa',
      tempo_mercado: '2. Tempo de atuação no mercado solar',
      colaboradores: '3. Número de colaboradores',
      faturamento: '4. Faturamento médio mensal',
      instalacoes_mes: '5. Instalações por mês',
      desafios_colaboradores: '6. Desafios relacionados aos colaboradores',
      dependencia_funcionarios: '7. Atividades que só determinados funcionários executam',
      tempo_supervisao: '8. Tempo dedicado à supervisão da equipe',
      desafios_comercial: '9. Desafios do departamento comercial',
      perda_oportunidades: '10. Perda de oportunidades por falta de atendimento',
      elaboracao_propostas: '11. Como são elaboradas as propostas comerciais',
      atendimento_fora_horario: '12. Atendimento de clientes fora do horário comercial',
      dificuldade_operacional: '13. Processos com maior dificuldade operacional',
      processos_padronizados: '14. Processos operacionais documentados e padronizados',
      frequencia_retrabalhos: '15. Frequência de retrabalhos por falhas operacionais',
      acompanhamento_instalacoes: '16. Acompanhamento das instalações',
      desafios_posvenda: '17. Desafios do pós-venda',
      monitoramento_ativo: '18. Monitoramento ativo das usinas instaladas',
      receita_recorrente_posvenda: '19. Receita recorrente de pós-venda',
      atividades_administrativas: '20. Atividades administrativas mais morosas',
      acompanhamento_indicadores: '21. Acompanhamento em tempo hábil de indicadores',
      ferramentas_atuais: '22. Ferramentas utilizadas atualmente',
      utilizacao_ia: '23. Utilização de IA atualmente',
      atividades_prioridade_automacao: '24. Atividades prioritárias para automação',
      horas_repetitivas: '25. Horas semanais em tarefas repetitivas',
      obstaculos_tecnologia: '26. Obstáculos para implementar novas tecnologias',
      tres_problemas: '27. Três problemas que eliminaria hoje',
      atividade_mais_dependente: '28. Atividade mais dependente de trabalho humano',
      disposicao_investimento: '29. Faixa de investimento mensal pretendido',
      quer_diagnostico_gratuito: '30. Deseja receber diagnóstico gratuito',
      contact_name: 'Nome do responsável',
      contact_role: 'Cargo',
      contact_whatsapp: 'WhatsApp',
      contact_email: 'E-mail corporativo',
      contact_location: 'Cidade e Estado',
      autorizacao_contato: 'Autorização de contato LGPD'
    };
    return labels[key] || key;
  }

  function escapeHtml(text) {
    if (!text) return '';
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
});
