/**
 * Módulo de Relatórios Consolidados e Exportações (CSV/Excel, PDF/Impressão)
 */
const RelatoriosModule = (() => {
  function renderPreview() {
    const state = StorageManager.getState();
    const totais = FinanceiroModule.calcularTotais();
    const container = document.getElementById('relatorioPreviewArea');
    const resultados = ResultadosModule.avaliarTodosJogos();

    container.innerHTML = `
      <div class="report-section">
        <h4>1. Resumo Geral & Financeiro — ${ParticipantesModule.escapeHtml(state.config.nomeBolao)} (${state.config.ano})</h4>
        <p><strong>Responsável:</strong> ${ParticipantesModule.escapeHtml(state.config.responsavel || 'Não informado')} |
           <strong>Valor da Cota:</strong> ${StorageManager.formatCurrency(state.config.valorCota)} |
           <strong>Data:</strong> ${StorageManager.formatDate(StorageManager.todayISO())}</p>
        <div class="kpi-grid kpi-grid-4" style="margin-top:12px;">
          <div class="kpi-card"><span class="kpi-label">Participantes</span><strong>${totais.totalParticipantes}</strong></div>
          <div class="kpi-card kpi-success"><span class="kpi-label">Total Arrecadado</span><strong>${StorageManager.formatCurrency(totais.totalRecebido)}</strong></div>
          <div class="kpi-card kpi-danger"><span class="kpi-label">Total Pendente</span><strong>${StorageManager.formatCurrency(totais.totalPendente)}</strong></div>
          <div class="kpi-card kpi-gold"><span class="kpi-label">Total de Jogos</span><strong>${state.palpites.length} jogos</strong></div>
        </div>
      </div>

      <div class="report-section">
        <h4>2. Participantes e Pagamentos</h4>
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr><th>Participante</th><th>Telefone</th><th>Cotas</th><th>Esperado</th><th>Pago</th><th>Pendente</th><th>Status</th></tr>
            </thead>
            <tbody>
              ${state.participantes.length === 0 ? '<tr><td colspan="7">Nenhum participante cadastrado.</td></tr>' : state.participantes.map(p => `
                <tr>
                  <td><strong>${ParticipantesModule.escapeHtml(p.nome)}</strong></td>
                  <td>${ParticipantesModule.escapeHtml(p.telefone || '-')}</td>
                  <td>${p.cotas}</td>
                  <td>${StorageManager.formatCurrency(p.valorEsperado)}</td>
                  <td>${StorageManager.formatCurrency(p.valorPago)}</td>
                  <td>${StorageManager.formatCurrency(Math.max(0, p.valorEsperado - p.valorPago))}</td>
                  <td>${p.status}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="report-section">
        <h4>3. Relação Completa de Jogos Cadastrados</h4>
        <div class="table-responsive">
          <table class="data-table">
            <thead><tr><th>Nº Jogo</th><th>Participante</th><th>Dezenas Escolhidas</th><th>Data Cadastro</th></tr></thead>
            <tbody>
              ${state.palpites.length === 0 ? '<tr><td colspan="4">Nenhum jogo cadastrado.</td></tr>' : state.palpites.map(j => `
                <tr>
                  <td>#${String(j.numeroJogo).padStart(2, '0')}</td>
                  <td>${ParticipantesModule.escapeHtml(PalpitesModule.obterNomeParticipante(j))}</td>
                  <td><strong>${j.dezenas.map(StorageManager.padDezena).join(' - ')}</strong></td>
                  <td>${StorageManager.formatDate(j.dataCadastro)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

      ${resultados.length > 0 ? `
        <div class="report-section">
          <h4>4. Resultado da Conferência (${state.sorteioOficial.map(StorageManager.padDezena).join(' - ')})</h4>
          <div class="table-responsive">
            <table class="data-table">
              <thead><tr><th>Jogo</th><th>Participante</th><th>Dezenas</th><th>Acertos</th><th>Resultado</th></tr></thead>
              <tbody>
                ${resultados.map(r => `
                  <tr>
                    <td>#${String(r.numeroJogo).padStart(2, '0')}</td>
                    <td>${ParticipantesModule.escapeHtml(r.participanteNome)}</td>
                    <td>${r.dezenas.map(StorageManager.padDezena).join(' - ')}</td>
                    <td>${r.acertos}</td>
                    <td><strong>${r.categoria}</strong></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      ` : ''}
    `;
  }

  function downloadCSV(filename, rows) {
    const csvContent = '\uFEFF' + rows.map(r => r.map(cell => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(';')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportarPalpitesCSV() {
    const state = StorageManager.getState();
    const rows = [['Numero do Jogo', 'Participante', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'Data Cadastro']];
    state.palpites.forEach(j => {
      rows.push([
        String(j.numeroJogo).padStart(2, '0'),
        PalpitesModule.obterNomeParticipante(j),
        ...j.dezenas.map(StorageManager.padDezena),
        StorageManager.formatDate(j.dataCadastro)
      ]);
    });
    downloadCSV(`jogos-bolao-bradesco-${state.config.ano}.csv`, rows);
  }

  function exportarRelatorioCompletoCSV() {
    const state = StorageManager.getState();
    const totais = FinanceiroModule.calcularTotais();
    const rows = [
      ['RELATORIO CONSOLIDADO - ' + state.config.nomeBolao.toUpperCase()],
      ['Ano', state.config.ano, 'Valor Cota', state.config.valorCota],
      ['Total Esperado', totais.totalEsperado, 'Total Arrecadado', totais.totalRecebido, 'Total Pendente', totais.totalPendente],
      [],
      ['PARTICIPANTES'],
      ['Nome', 'Telefone', 'Cotas', 'Valor Esperado', 'Valor Pago', 'Saldo Pendente', 'Status']
    ];
    state.participantes.forEach(p => {
      rows.push([p.nome, p.telefone || '', p.cotas, p.valorEsperado, p.valorPago, Math.max(0, p.valorEsperado - p.valorPago), p.status]);
    });
    rows.push([], ['JOGOS CADASTRADOS'], ['Jogo', 'Participante', 'Dezenas', 'Data Cadastro']);
    state.palpites.forEach(j => {
      rows.push([`#${String(j.numeroJogo).padStart(2, '0')}`, PalpitesModule.obterNomeParticipante(j), j.dezenas.map(StorageManager.padDezena).join(' - '), StorageManager.formatDate(j.dataCadastro)]);
    });
    downloadCSV(`relatorio-bolao-bradesco-${state.config.ano}.csv`, rows);
  }

  function imprimirSecao(sectionId) {
    const target = document.getElementById(sectionId);
    if (!target) return;
    target.classList.add('print-target');
    window.print();
    target.classList.remove('print-target');
  }

  function init() {
    document.getElementById('btnRelatorioExcel')?.addEventListener('click', exportarRelatorioCompletoCSV);
    document.getElementById('btnRelatorioPdf')?.addEventListener('click', () => imprimirSecao('page-relatorios'));
  }

  return { init, renderPreview, exportarPalpitesCSV, exportarRelatorioCompletoCSV, imprimirSecao };
})();