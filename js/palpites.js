/**
 * Módulo de Cadastro via Volante Interativo (01 a 60) — Suporte a 6, 7 ou 8 dezenas
 */
const PalpitesModule = (() => {
  const MIN_DEZENAS = 6;
  const MAX_LIMIT_DEZENAS = 8;
  let selecionadas = [];

  function getMaxDezenasAtual() {
    const input = document.getElementById('qtdDezenasSurpresinha');
    let val = parseInt(input?.value, 10) || MIN_DEZENAS;
    if (val < MIN_DEZENAS) val = MIN_DEZENAS;
    if (val > MAX_LIMIT_DEZENAS) val = MAX_LIMIT_DEZENAS;
    return val;
  }

  function parseEValidarDezenas(inputStr, exigirExato = null) {
    const limpo = String(inputStr || '').trim();
    if (!limpo) return { valid: false, error: 'Campo vazio. Insira de 6 a 8 dezenas entre 01 e 60.' };

    const tokens = limpo.split(/[\s,;\-\/]+/).filter(Boolean);

    if (exigirExato !== null) {
      if (tokens.length !== exigirExato) {
        return { valid: false, error: `Você informou ${tokens.length} número(s). Informe exatamente ${exigirExato} dezenas.` };
      }
    } else if (tokens.length < MIN_DEZENAS || tokens.length > MAX_LIMIT_DEZENAS) {
      return { valid: false, error: `Você informou ${tokens.length} número(s). Cada jogo deve ter entre ${MIN_DEZENAS} e ${MAX_LIMIT_DEZENAS} dezenas.` };
    }

    const numeros = [];
    for (const tok of tokens) {
      if (!/^\d{1,2}$/.test(tok)) return { valid: false, error: `Valor inválido "${tok}". Use apenas números de 01 a 60.` };
      const n = parseInt(tok, 10);
      if (n < 1 || n > 60) return { valid: false, error: `A dezena "${tok}" está fora do intervalo (01 a 60).` };
      if (numeros.includes(n)) return { valid: false, error: `Número repetido (${StorageManager.padDezena(n)}) no mesmo jogo.` };
      numeros.push(n);
    }

    numeros.sort((a, b) => a - b);
    return { valid: true, dezenas: numeros };
  }

  function gerarSurpresinha(qtd) {
    const set = new Set();
    while (set.size < qtd) set.add(Math.floor(Math.random() * 60) + 1);
    return Array.from(set).sort((a, b) => a - b);
  }

  function reordenarNumeracao() {
    StorageManager.getState().palpites.forEach((p, idx) => { p.numeroJogo = idx + 1; });
  }

  function obterNomeParticipante(jogo) {
    if (!jogo.participanteId) return 'Bolão Geral';
    const part = ParticipantesModule.getById(jogo.participanteId);
    return part ? part.nome : 'Bolão Geral';
  }

  function renderVolanteGrid() {
    const grid = document.getElementById('volanteGrid');
    if (!grid) return;

    grid.innerHTML = '';
    for (let i = 1; i <= 60; i++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'volante-ball';
      btn.dataset.num = i;
      btn.textContent = StorageManager.padDezena(i);
      if (selecionadas.includes(i)) btn.classList.add('selected');
      btn.addEventListener('click', () => toggleDezena(i));
      grid.appendChild(btn);
    }
    atualizarStatusVolante();
  }

  function toggleDezena(num) {
    const maxAtual = getMaxDezenasAtual();
    const idx = selecionadas.indexOf(num);
    if (idx !== -1) {
      selecionadas.splice(idx, 1);
    } else {
      if (selecionadas.length >= maxAtual) {
        App.showToast(`Você já selecionou ${maxAtual} dezenas! Clique em "Adicionar jogo" ou aumente a Qtd. dezenas (até 8).`, true);
        return;
      }
      selecionadas.push(num);
      selecionadas.sort((a, b) => a - b);
    }

    const btn = document.querySelector(`.volante-ball[data-num="${num}"]`);
    if (btn) btn.classList.toggle('selected', selecionadas.includes(num));
    atualizarStatusVolante();
  }

  function atualizarStatusVolante() {
    const maxAtual = getMaxDezenasAtual();
    const contador = document.getElementById('volanteContador');
    const maxLabel = document.getElementById('volanteMaxLabel');
    const preview = document.getElementById('volantePreviewTexto');
    const btnAdd = document.getElementById('btnAdicionarJogoVolante');

    if (contador) contador.textContent = selecionadas.length;
    if (maxLabel) maxLabel.textContent = maxAtual;
    if (preview) preview.textContent = selecionadas.length > 0 ? `(${selecionadas.map(StorageManager.padDezena).join(' - ')})` : '';
    if (btnAdd) {
      btnAdd.disabled = selecionadas.length !== maxAtual;
      btnAdd.style.opacity = selecionadas.length === maxAtual ? '1' : '0.6';
    }
  }

  function limparSelecaoVolante() {
    selecionadas = [];
    document.querySelectorAll('.volante-ball.selected').forEach(b => b.classList.remove('selected'));
    atualizarStatusVolante();
  }

  function aplicarSurpresinhaVolante() {
    const maxAtual = getMaxDezenasAtual();
    selecionadas = gerarSurpresinha(maxAtual);
    document.querySelectorAll('.volante-ball').forEach(b => {
      b.classList.toggle('selected', selecionadas.includes(parseInt(b.dataset.num, 10)));
    });
    atualizarStatusVolante();
  }

  function aoAlterarQtdDezenas() {
    const input = document.getElementById('qtdDezenasSurpresinha');
    const maxAtual = getMaxDezenasAtual();
    if (input) input.value = maxAtual;

    // Se o usuário reduziu a quantidade (ex: de 8 para 6), remove as excedentes
    if (selecionadas.length > maxAtual) {
      selecionadas = selecionadas.slice(0, maxAtual);
      document.querySelectorAll('.volante-ball').forEach(b => {
        b.classList.toggle('selected', selecionadas.includes(parseInt(b.dataset.num, 10)));
      });
    }
    atualizarStatusVolante();
  }

  function adicionarJogoDoVolante() {
    const maxAtual = getMaxDezenasAtual();
    if (selecionadas.length !== maxAtual) {
      App.showToast(`Selecione exatamente ${maxAtual} dezenas para adicionar o jogo.`, true);
      return;
    }

    const state = StorageManager.getState();
    const proximoNumero = state.palpites.length + 1;

    state.palpites.push({
      id: StorageManager.generateId('jogo'),
      numeroJogo: proximoNumero,
      participanteId: '',
      dezenas: [...selecionadas].sort((a, b) => a - b),
      dataCadastro: StorageManager.todayISO()
    });

    StorageManager.save();
    limparSelecaoVolante();
    App.showToast(`Jogo #${String(proximoNumero).padStart(2, '0')} (${maxAtual} dezenas) adicionado com sucesso!`);
    App.refreshAll();
  }

  function renderCardJogoHTML(j) {
    return `
      <article class="game-card">
        <div class="game-card-header">
          <span class="game-number">JOGO #${String(j.numeroJogo).padStart(2, '0')}</span>
          <span class="text-muted">${StorageManager.formatDate(j.dataCadastro)}</span>
        </div>
        <div class="game-participant">${ParticipantesModule.escapeHtml(j.participanteNome)}</div>
        <div class="game-balls" style="flex-wrap:wrap;">
          ${j.dezenas.map(d => `<span class="ball">${StorageManager.padDezena(d)}</span>`).join('')}
        </div>
        <div class="game-card-footer">
          <span>ID: ${j.id.slice(-6)} • ${j.dezenas.length} dez.</span>
          <div class="btn-group">
            <button class="btn btn-outline btn-sm" onclick="PalpitesModule.abrirModalEditar('${j.id}')" title="Editar">✏️ Editar</button>
            <button class="btn btn-outline-danger btn-sm" onclick="PalpitesModule.excluir('${j.id}')" title="Excluir">🗑️</button>
          </div>
        </div>
      </article>
    `;
  }

  function renderTodos() {
    const state = StorageManager.getState();

    const listaRecentes = document.getElementById('listaJogosRecentes');
    const qtdRecentes = document.getElementById('qtdJogosRecentes');
    if (qtdRecentes) qtdRecentes.textContent = state.palpites.length;
    if (listaRecentes) {
      listaRecentes.innerHTML = state.palpites.length === 0
        ? `<div class="text-muted" style="grid-column:1/-1;text-align:center;padding:20px;">Nenhum jogo adicionado ainda. Selecione de 6 a 8 bolinhas acima!</div>`
        : state.palpites.slice().reverse().map(j => renderCardJogoHTML({ ...j, participanteNome: obterNomeParticipante(j) })).join('');
    }

    const grid = document.getElementById('gridCardsPalpites');
    if (!grid) return;

    const busca = (document.getElementById('buscaPalpiteTexto')?.value || '').toLowerCase().trim();
    const filtroPart = document.getElementById('filtroPalpiteParticipante')?.value || 'TODOS';
    const ordenacao = document.getElementById('ordenacaoPalpites')?.value || 'numero_asc';

    let lista = state.palpites.map(j => ({ ...j, participanteNome: obterNomeParticipante(j) }));

    if (filtroPart !== 'TODOS') lista = lista.filter(j => j.participanteId === filtroPart);
    if (busca) {
      lista = lista.filter(j =>
        j.participanteNome.toLowerCase().includes(busca) ||
        j.dezenas.some(d => StorageManager.padDezena(d).includes(busca) || String(d) === busca)
      );
    }

    lista.sort((a, b) => {
      if (ordenacao === 'numero_asc') return a.numeroJogo - b.numeroJogo;
      if (ordenacao === 'numero_desc') return b.numeroJogo - a.numeroJogo;
      if (ordenacao === 'nome_asc') return a.participanteNome.localeCompare(b.participanteNome);
      if (ordenacao === 'nome_desc') return b.participanteNome.localeCompare(a.participanteNome);
      return 0;
    });

    const badge = document.getElementById('contadorJogosBadge');
    if (badge) badge.textContent = `${lista.length} jogo(s) exibido(s) de ${state.palpites.length}`;

    grid.innerHTML = lista.length === 0
      ? `<div class="text-muted" style="grid-column:1/-1;text-align:center;padding:30px;">Nenhum jogo encontrado.</div>`
      : lista.map(renderCardJogoHTML).join('');
  }

  function abrirModalEditar(id) {
    const jogo = StorageManager.getState().palpites.find(j => j.id === id);
    if (!jogo) return;
    document.getElementById('modalEditarPalpiteTitulo').textContent = `Editar Jogo #${String(jogo.numeroJogo).padStart(2, '0')}`;
    document.getElementById('editPalpiteId').value = jogo.id;
    document.getElementById('editPalpiteParticipante').value = jogo.participanteId || '';
    document.getElementById('editPalpiteDezenas').value = jogo.dezenas.map(StorageManager.padDezena).join(' - ');
    document.getElementById('editPalpitePreview').textContent = 'Dezenas válidas.';
    App.openModal('modalEditarPalpite');
  }

  function salvarEdicaoIndividual(e) {
    e.preventDefault();
    const jogo = StorageManager.getState().palpites.find(j => j.id === document.getElementById('editPalpiteId').value);
    if (!jogo) return;

    const res = parseEValidarDezenas(document.getElementById('editPalpiteDezenas').value);
    if (!res.valid) { App.showToast(res.error, true); return; }

    jogo.participanteId = document.getElementById('editPalpiteParticipante').value || '';
    jogo.dezenas = res.dezenas;
    StorageManager.save();

    App.closeModal('modalEditarPalpite');
    App.showToast('Jogo atualizado com sucesso!');
    App.refreshAll();
  }

  function excluir(id) {
    const state = StorageManager.getState();
    const jogo = state.palpites.find(j => j.id === id);
    if (!jogo) return;
    if (!confirm(`Deseja realmente excluir o Jogo #${String(jogo.numeroJogo).padStart(2, '0')}?`)) return;

    state.palpites = state.palpites.filter(j => j.id !== id);
    reordenarNumeracao();
    StorageManager.save();
    App.showToast('Jogo excluído.');
    App.refreshAll();
  }

  function init() {
    renderVolanteGrid();
    document.getElementById('qtdDezenasSurpresinha')?.addEventListener('change', aoAlterarQtdDezenas);
    document.getElementById('qtdDezenasSurpresinha')?.addEventListener('input', aoAlterarQtdDezenas);
    document.getElementById('btnSurpresinhaVolante')?.addEventListener('click', aplicarSurpresinhaVolante);
    document.getElementById('btnLimparVolante')?.addEventListener('click', limparSelecaoVolante);
    document.getElementById('btnAdicionarJogoVolante')?.addEventListener('click', adicionarJogoDoVolante);

    document.getElementById('buscaPalpiteTexto')?.addEventListener('input', renderTodos);
    document.getElementById('filtroPalpiteParticipante')?.addEventListener('change', renderTodos);
    document.getElementById('ordenacaoPalpites')?.addEventListener('change', renderTodos);

    document.getElementById('formEditarPalpite')?.addEventListener('submit', salvarEdicaoIndividual);
    document.getElementById('editPalpiteDezenas')?.addEventListener('input', (e) => {
      const res = parseEValidarDezenas(e.target.value);
      const preview = document.getElementById('editPalpitePreview');
      if (!preview) return;
      preview.style.color = res.valid ? '#15803d' : 'var(--red)';
      preview.textContent = res.valid ? `Ordenado (${res.dezenas.length} dez.): ${res.dezenas.map(StorageManager.padDezena).join(' - ')}` : res.error;
    });

    document.getElementById('btnExportPalpitesExcel')?.addEventListener('click', () => RelatoriosModule.exportarPalpitesCSV());
    document.getElementById('btnExportPalpitesPdf')?.addEventListener('click', () => RelatoriosModule.imprimirSecao('page-todos-palpites'));
  }

  return { init, parseEValidarDezenas, reordenarNumeracao, obterNomeParticipante, renderTodos, abrirModalEditar, excluir };
})();