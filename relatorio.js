/**
 * SolarAI Efficiency — Gerador de Relatório Executivo & PDF
 */

document.addEventListener('DOMContentLoaded', async () => {
  const params = new URLSearchParams(window.location.search);
  const id = params.get('id');
  const autoPdf = params.get('auto') === 'pdf';

  const btnDownload = document.getElementById('btn-download-pdf');
  const btnPrint = document.getElementById('btn-print');
  const statusBadge = document.getElementById('report-company-badge');

  btnPrint.addEventListener('click', () => window.print());

  if (!id) {
    statusBadge.textContent = 'ID do diagnóstico não informado';
    return;
  }

  try {
    const adminPwd = sessionStorage.getItem('solar_admin_pwd') || '';
    const res = await fetch(`/api/admin/diagnosticos/${id}`, {
      headers: { 'x-admin-password': adminPwd }
    });
    if (!res.ok) throw new Error('Diagnóstico não encontrado');
    const item = await res.json();

    populateReport(item);
    statusBadge.textContent = `Relatório #${item.id} — ${item.empresa}`;

    const fileName = `Diagnostico_SolarAI_${(item.empresa || 'Empresa').replace(/[^a-zA-Z0-9]/g, '_')}.pdf`;

    btnDownload.addEventListener('click', () => generatePDF(fileName));

    if (autoPdf) {
      setTimeout(() => generatePDF(fileName), 600);
    }
  } catch (err) {
    statusBadge.textContent = `Erro: ${err.message}`;
  }

  function populateReport(item) {
    const resp = item.respostas || {};
    const dateStr = new Date(item.created_at).toLocaleDateString('pt-BR');

    document.getElementById('rep-emission-date').textContent = `Emissão: ${dateStr}`;
    document.getElementById('rep-company-name').textContent = item.empresa;
    document.getElementById('rep-contact-name').textContent = item.responsavel;
    document.getElementById('rep-contact-role').textContent = item.cargo || 'Gestor';
    document.getElementById('rep-contact-wa').textContent = item.whatsapp;
    document.getElementById('rep-contact-email').textContent = item.email;
    document.getElementById('rep-contact-location').textContent = item.cidade_estado || 'Brasil';

    document.getElementById('rep-hours-saved').textContent = item.tempo_recuperavel || '20h+/semana';
    document.getElementById('rep-manual-risk').textContent = item.nivel_risco_operacional || 'Moderado';
    document.getElementById('rep-company-volume').textContent = `${resp.instalacoes_mes || '-'} /mês`;
    document.getElementById('rep-company-team').textContent = `Equipe: ${resp.colaboradores || '-'} pessoas`;
    document.getElementById('rep-investment').textContent = item.faixa_investimento || 'Sob consulta';

    const problemas = item.problemas || [];
    const solucoes = item.solucoes || [];

    document.getElementById('rep-executive-summary').innerHTML = `
      A análise operacional da <strong>${escapeHtml(item.empresa)}</strong> identificou <strong>${problemas.length} gargalos principais</strong>
      que impactam diretamente a velocidade comercial, a eficiência da engenharia e a retenção de clientes.
      Com a implantação dos <strong>${solucoes.length} Agentes de IA</strong> recomendados abaixo, estima-se uma recuperação de
      <strong>${escapeHtml(item.tempo_recuperavel || '20h+')}</strong> da equipe, reduzindo o risco operacional atualmente classificado como
      <strong>${escapeHtml(item.nivel_risco_operacional || 'Moderado')}</strong>.
    `;

    document.getElementById('rep-tres-problemas').textContent = resp.tres_problemas || 'Não informado';
    document.getElementById('rep-atividade-dependente').textContent = resp.atividade_mais_dependente || 'Não informado';

    // Tabela de Problemas
    const tbody = document.getElementById('rep-problems-table-body');
    if (problemas.length === 0) {
      tbody.innerHTML = `<tr><td colspan="3">Nenhum gargalo crítico apontado.</td></tr>`;
    } else {
      tbody.innerHTML = problemas.map(p => `
        <tr>
          <td><strong>${escapeHtml(p.pilar)}</strong></td>
          <td><strong>${escapeHtml(p.problema)}</strong></td>
          <td>${escapeHtml(p.impacto)}</td>
        </tr>
      `).join('');
    }

    // Grid de Soluções com Agentes de IA
    const grid = document.getElementById('rep-agents-solution-grid');
    grid.innerHTML = solucoes.map(s => `
      <div class="agent-solution-card">
        <span class="agent-target-badge">Resolve: ${escapeHtml(s.problemaAlvo || 'Gargalo Operacional')}</span>
        <h4>🤖 ${escapeHtml(s.agente)}</h4>
        <p>${escapeHtml(s.comoFunciona)}</p>
      </div>
    `).join('');
  }

  function generatePDF(filename) {
    const element = document.getElementById('report-printable-area');
    const originalText = btnDownload.innerHTML;
    btnDownload.disabled = true;
    btnDownload.textContent = 'Gerando PDF...';

    const opt = {
      margin: [8, 8, 8, 8],
      filename: filename,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true, logging: false },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
      pagebreak: { mode: ['avoid-all', 'css', 'legacy'] }
    };

    html2pdf().set(opt).from(element).save().then(() => {
      btnDownload.disabled = false;
      btnDownload.innerHTML = originalText;
    }).catch(err => {
      console.error('Erro ao gerar PDF:', err);
      btnDownload.disabled = false;
      btnDownload.innerHTML = originalText;
    });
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
