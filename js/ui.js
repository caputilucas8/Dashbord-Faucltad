// Renderizado del DOM. Toda la presentación pasa por aquí.

const UI = {
  // ========== Helpers ==========
  $(sel, root = document) { return root.querySelector(sel); },
  $$(sel, root = document) { return Array.from(root.querySelectorAll(sel)); },

  el(tag, props = {}, ...children) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (k === 'class') node.className = v;
      else if (k === 'dataset') Object.assign(node.dataset, v);
      else if (k.startsWith('on') && typeof v === 'function') {
        node.addEventListener(k.slice(2).toLowerCase(), v);
      } else if (k === 'html') node.innerHTML = v;
      else if (v !== undefined && v !== null && v !== false) {
        node.setAttribute(k, v === true ? '' : v);
      }
    }
    for (const child of children.flat()) {
      if (child == null || child === false) continue;
      node.appendChild(typeof child === 'string' ? document.createTextNode(child) : child);
    }
    return node;
  },

  show(elOrSel) {
    const node = typeof elOrSel === 'string' ? UI.$(elOrSel) : elOrSel;
    if (node) node.classList.remove('hidden');
  },
  hide(elOrSel) {
    const node = typeof elOrSel === 'string' ? UI.$(elOrSel) : elOrSel;
    if (node) node.classList.add('hidden');
  },

  toast(msg, type = 'info', ms = 3200) {
    const cont = UI.$('#toast-container');
    const t = UI.el('div', { class: `toast toast-${type}` }, msg);
    cont.appendChild(t);
    setTimeout(() => {
      t.style.opacity = '0';
      t.style.transition = 'opacity .25s';
      setTimeout(() => t.remove(), 280);
    }, ms);
  },

  // ========== Dashboard ==========
  renderDashboard(state) {
    const stats = Logic.computeStats(state.ciclos);
    const view = UI.$('#view-dashboard');
    view.innerHTML = '';

    // Header
    view.appendChild(UI.el('div', { class: 'header-row' },
      UI.el('div', {},
        UI.el('h2', {}, 'Dashboard'),
        UI.el('p', { class: 'text-muted', style: 'font-size:14px;margin-top:4px' },
          'Seguimiento de carrera · ' + stats.aprobadas + ' aprobadas de ' + stats.total + ' totales'
        )
      ),
      UI.el('button', { id: 'btn-add-ciclo', class: 'btn btn-primary' }, '＋ Agregar ciclo lectivo')
    ));

    // Stats grid
    const statsGrid = UI.el('div', { class: 'stats-grid' });

    const progresoCard = UI.el('div', { class: 'stat-card progress-card' },
      UI.el('div', { class: 'stat-label' }, 'Progreso de carrera'),
      UI.el('div', { class: 'stat-value' }, stats.progresoPorcentaje + '%'),
      UI.el('div', { class: 'stat-meta' }, stats.progresoActual + ' / ' + stats.total + ' materias aprobadas'),
      UI.el('div', { class: 'progress-bar' },
        UI.el('div', { class: 'progress-bar-fill', style: `width:${stats.progresoPorcentaje}%` })
      )
    );
    statsGrid.appendChild(progresoCard);

    statsGrid.appendChild(UI.el('div', { class: 'stat-card accent-success' },
      UI.el('div', { class: 'stat-label' }, 'Aprobadas'),
      UI.el('div', { class: 'stat-value' }, String(stats.aprobadas)),
      UI.el('div', { class: 'stat-meta' },
        stats.aprobadasObligatorias + ' obligatorias · ' + stats.aprobadasElectivas + ' electivas')
    ));
    statsGrid.appendChild(UI.el('div', { class: 'stat-card accent-warning' },
      UI.el('div', { class: 'stat-label' }, 'Regularizadas'),
      UI.el('div', { class: 'stat-value' }, String(stats.regularizadas)),
      UI.el('div', { class: 'stat-meta' }, 'Pendientes de final')
    ));
    statsGrid.appendChild(UI.el('div', { class: 'stat-card accent-info' },
      UI.el('div', { class: 'stat-label' }, 'En curso'),
      UI.el('div', { class: 'stat-value' }, String(stats.cursando)),
      UI.el('div', { class: 'stat-meta' }, 'Sin parciales cargados')
    ));

    view.appendChild(statsGrid);

    // ===== PPA · Polinomio del peso académico =====
    view.appendChild(UI.renderPPASection(state));

    // Ciclos lectivos
    const ciclosSection = UI.el('div', { class: 'ciclos-section' });
    ciclosSection.appendChild(UI.el('h3', { class: 'section-title' },
      'Ciclos lectivos ',
      UI.el('span', { class: 'count' }, '· ' + state.ciclos.length)
    ));

    if (state.ciclos.length === 0) {
      ciclosSection.appendChild(UI.el('div', { class: 'empty-state' },
        UI.el('h4', {}, 'Todavía no agregaste ciclos lectivos'),
        UI.el('p', {},
          'Empezá agregando un ciclo (CL) — anterior o futuro. Por ejemplo, CL 24, CL 25 o CL 26.')
      ));
    } else {
      const grid = UI.el('div', { class: 'ciclos-grid' });
      // Ordenamos descendente por año
      const sorted = [...state.ciclos].sort((a, b) => b.year - a.year);
      for (const c of sorted) {
        const aprobadasCiclo = c.materias.filter(m => {
          const cond = Logic.getCondicionPlanaria(m);
          return cond === 'aprobada';
        }).length;
        const card = UI.el('div', {
          class: 'ciclo-card' + (state.cicloActualYear === c.year ? ' is-current' : ''),
          dataset: { year: String(c.year) }
        },
          UI.el('div', { class: 'ciclo-year' }, 'CL ' + UI.formatYear(c.year)),
          UI.el('div', { class: 'ciclo-meta' },
            c.materias.length + ' materia' + (c.materias.length === 1 ? '' : 's')
          ),
          UI.el('div', { class: 'ciclo-stats' },
            UI.el('span', {}, '✓ ' + aprobadasCiclo + ' aprob.'),
            UI.el('span', {}, '◆ ' + (c.materias.length - aprobadasCiclo) + ' pend.')
          ),
          state.cicloActualYear === c.year
            ? UI.el('span', { class: 'badge badge-current' }, 'Actual')
            : null
        );
        grid.appendChild(card);
      }
      ciclosSection.appendChild(grid);
    }
    view.appendChild(ciclosSection);

    // Plan de estudios overview
    const planSection = UI.el('div', { class: 'plan-section' });
    planSection.appendChild(UI.el('h3', { class: 'section-title' },
      'Plan de estudios ',
      UI.el('span', { class: 'count' }, '· ' + MATERIAS.length + ' obligatorias + ' + ELECTIVAS.length + ' electivas')
    ));

    // Por nivel
    for (const nivelNum of [1, 2, 3, 4, 5]) {
      const matsNivel = MATERIAS.filter(m => m.nivel === nivelNum);
      const block = UI.el('div', { class: 'nivel-block' });
      block.appendChild(UI.el('div', { class: 'nivel-title' }, NIVELES[nivelNum]));
      const chips = UI.el('div', { class: 'materia-chips' });
      for (const m of matsNivel) {
        chips.appendChild(UI.makeMateriaChip(m, stats.porMateria[m.codigo]));
      }
      block.appendChild(chips);
      planSection.appendChild(block);
    }

    // Electivas
    const electBlock = UI.el('div', { class: 'nivel-block' });
    electBlock.appendChild(UI.el('div', { class: 'nivel-title' }, 'Electivas (elegir 4)'));
    const electChips = UI.el('div', { class: 'materia-chips' });
    for (const m of ELECTIVAS) {
      electChips.appendChild(UI.makeMateriaChip(m, stats.porMateria[m.codigo]));
    }
    electBlock.appendChild(electChips);
    planSection.appendChild(electBlock);

    view.appendChild(planSection);
  },

  // ========== PPA Section ==========
  renderPPASection(state) {
    const ppa = Logic.computePPA(state);
    const section = UI.el('div', { class: 'ppa-section' });

    section.appendChild(UI.el('h3', { class: 'section-title' },
      'Polinomio del peso académico ',
      UI.el('span', { class: 'count' }, '· PPA')
    ));

    const card = UI.el('div', { class: 'ppa-card' });

    // Lado izquierdo: valor grande
    const valueClass = 'ppa-value' + (ppa.valor < 0 ? ' is-negative' : '');
    const valueWrap = UI.el('div', { class: 'ppa-value-wrap' },
      UI.el('div', { class: 'ppa-mini-label' }, 'PPA'),
      UI.el('div', { class: valueClass }, String(ppa.valor)),
      UI.el('div', { class: 'ppa-formula' },
        '11·MAp − 7·FAd − 19·FAu − 17·MAb + 5·MR'
      ),
      ppa.cicloActualValido
        ? UI.el('div', { class: 'ppa-meta' },
            'Ciclo actual: CL ' + UI.formatYear(ppa.cicloActual))
        : UI.el('div', { class: 'ppa-meta ppa-meta-warn' },
            'Sin ciclo actual marcado')
    );
    card.appendChild(valueWrap);

    // Lado derecho: desglose
    const breakdown = UI.el('div', { class: 'ppa-breakdown' });

    breakdown.appendChild(UI.makePPAVarRow({
      sigla: 'MAp',
      label: 'Materias aprobadas',
      hint: 'Total desde el inicio de la carrera (con final, promocionadas o acreditadas)',
      value: ppa.MAp_total,
      coef: 11,
      auto: true
    }));

    breakdown.appendChild(UI.makePPAVarRow({
      sigla: 'FAd',
      label: 'Finales adeudados',
      hint: 'Materias regularizadas pendientes de final',
      value: ppa.FAd_total,
      coef: -7,
      auto: true
    }));

    breakdown.appendChild(UI.makePPAVarRow({
      sigla: 'FAu',
      label: 'Finales ausente',
      hint: 'En el último ciclo lectivo · manual',
      value: ppa.FAu_ciclo,
      coef: -19,
      auto: false,
      inputKey: 'finalesAusentes',
      cicloYear: ppa.cicloActual,
      disabled: !ppa.cicloActualValido,
      disabledReason: 'Marcá un ciclo como actual para registrar este valor'
    }));

    breakdown.appendChild(UI.makePPAVarRow({
      sigla: 'MAb',
      label: 'Materias abandonadas',
      hint: 'En el último ciclo lectivo · manual',
      value: ppa.MAb_ciclo,
      coef: -17,
      auto: false,
      inputKey: 'materiasAbandonadas',
      cicloYear: ppa.cicloActual,
      disabled: !ppa.cicloActualValido,
      disabledReason: 'Marcá un ciclo como actual para registrar este valor'
    }));

    breakdown.appendChild(UI.makePPAVarRow({
      sigla: 'MR',
      label: 'Materias regularizadas en ciclo',
      hint: ppa.aplicaMR
        ? 'Regularizadas o aprobadas en el ciclo actual'
        : 'Solo cuenta a partir del ciclo lectivo CL 26',
      value: ppa.MR_ciclo,
      coef: 5,
      auto: true,
      muted: !ppa.aplicaMR
    }));

    card.appendChild(breakdown);
    section.appendChild(card);
    return section;
  },

  makePPAVarRow({ sigla, label, hint, value, coef, auto, inputKey, cicloYear, disabled, disabledReason, muted }) {
    const contribution = coef * (Number(value) || 0);
    let contribClass = 'var-contribution zero';
    if (contribution > 0) contribClass = 'var-contribution positive';
    else if (contribution < 0) contribClass = 'var-contribution negative';

    const coefStr = (coef >= 0 ? '+' : '') + coef + '·' + sigla;
    const contribStr = (contribution >= 0 ? '+' : '') + contribution;

    let valueNode;
    if (auto) {
      valueNode = UI.el('div', { class: 'var-value' + (muted ? ' is-muted' : '') }, String(value));
    } else {
      const inputProps = {
        type: 'number',
        class: 'ppa-input',
        min: '0',
        step: '1',
        placeholder: '0',
        value: String(value),
        dataset: { key: inputKey, year: String(cicloYear) }
      };
      const input = UI.el('input', inputProps);
      if (disabled) {
        input.disabled = true;
        if (disabledReason) input.title = disabledReason;
      }
      valueNode = input;
    }

    return UI.el('div', { class: 'ppa-var-row' + (muted ? ' is-muted' : '') },
      UI.el('div', { class: 'var-label' },
        UI.el('div', { class: 'var-name' },
          UI.el('span', { class: 'var-sigla' }, sigla),
          ' · ',
          label,
          auto ? null : UI.el('span', { class: 'var-tag-manual' }, 'manual')
        ),
        UI.el('div', { class: 'var-hint' }, hint)
      ),
      UI.el('div', { class: 'var-value-wrap' }, valueNode),
      UI.el('div', { class: 'var-coef' },
        UI.el('div', { class: 'var-coef-formula' }, coefStr),
        UI.el('div', { class: contribClass }, contribStr)
      )
    );
  },

  makeMateriaChip(materia, estado) {
    let statusClass = 'status-no-puede';
    if (estado === 'aprobada') statusClass = 'status-aprobada';
    else if (estado === 'regularizada') statusClass = 'status-regularizada';
    else if (estado === 'cursando') statusClass = 'status-cursando';
    else {
      // Si cumple correlativas, lo mostramos como "puede"
      const check = Logic.puedeCursar(materia.codigo, App.state.ciclos);
      if (check.ok) statusClass = 'status-puede';
    }

    return UI.el('div', { class: 'materia-chip ' + statusClass, title: materia.nombre },
      UI.el('span', { class: 'chip-code' }, materia.codigo),
      UI.el('span', { class: 'chip-name' }, materia.nombre)
    );
  },

  formatYear(year) {
    return String(year).padStart(2, '0');
  },

  // ========== Vista de Ciclo Lectivo ==========
  renderCicloView(state, year) {
    const view = UI.$('#view-ciclo');
    view.innerHTML = '';

    const ciclo = state.ciclos.find(c => c.year === year);
    if (!ciclo) {
      App.showDashboard();
      return;
    }
    const isCurrent = state.cicloActualYear === year;

    // Volver
    view.appendChild(UI.el('div', { class: 'back-row' },
      UI.el('button', { id: 'btn-back', class: 'btn btn-link' }, '← Volver al dashboard')
    ));

    // Header del ciclo
    const aprobadasCiclo = ciclo.materias.filter(m => Logic.getCondicionPlanaria(m) === 'aprobada').length;
    const regCiclo = ciclo.materias.filter(m => Logic.getCondicionPlanaria(m) === 'regularizada').length;

    const headerInfo = UI.el('div', { class: 'ciclo-header-info' },
      UI.el('h2', {}, 'Ciclo Lectivo ' + UI.formatYear(year)),
      UI.el('div', { class: 'meta' },
        ciclo.materias.length + ' materias · ' + aprobadasCiclo + ' aprobadas · ' + regCiclo + ' regularizadas'
      ),
      UI.el('div', { class: 'toggle-row' },
        UI.el('div', {
          class: 'toggle' + (isCurrent ? ' active' : ''),
          id: 'toggle-current'
        }),
        UI.el('label', { class: 'toggle-label', for: 'toggle-current' },
          isCurrent ? 'Es el ciclo actual' : 'Marcar como ciclo actual'
        )
      )
    );

    const headerActions = UI.el('div', { class: 'ciclo-header-actions' },
      UI.el('button', { id: 'btn-add-materia', class: 'btn btn-primary' }, '＋ Agregar materia'),
      UI.el('button', { id: 'btn-delete-ciclo', class: 'btn btn-ghost' }, 'Eliminar ciclo')
    );

    view.appendChild(UI.el('div', { class: 'ciclo-header' }, headerInfo, headerActions));

    // Materias
    if (ciclo.materias.length === 0) {
      view.appendChild(UI.el('div', { class: 'empty-state' },
        UI.el('h4', {}, 'Este ciclo no tiene materias todavía'),
        UI.el('p', {},
          'Tocá el botón "Agregar materia" para sumar las que cursaste o estés cursando este año.')
      ));
      return;
    }

    const list = UI.el('div', { class: 'materias-list' });

    // Header (desktop)
    list.appendChild(UI.el('div', { class: 'materias-list-header' },
      UI.el('div', {}, 'Materia'),
      UI.el('div', { style: 'text-align:center' }, '1er Parcial'),
      UI.el('div', { style: 'text-align:center' }, '2do Parcial'),
      UI.el('div', { style: 'text-align:center' }, 'Final'),
      UI.el('div', {}, 'Condición'),
      UI.el('div', {}, '')
    ));

    // Mantenemos orden de inserción en general, pero podemos ordenar por nivel
    const sortedMats = [...ciclo.materias].sort((a, b) => {
      const ma = findMateria(a.codigo);
      const mb = findMateria(b.codigo);
      const na = (ma && typeof ma.nivel === 'number') ? ma.nivel : 99;
      const nb = (mb && typeof mb.nivel === 'number') ? mb.nivel : 99;
      if (na !== nb) return na - nb;
      return (ma?.nombre || '').localeCompare(mb?.nombre || '');
    });

    for (const mat of sortedMats) {
      list.appendChild(UI.makeMateriaRow(mat, year));
    }

    view.appendChild(list);
  },

  makeMateriaRow(mat, year) {
    const info = findMateria(mat.codigo);
    const cond = Logic.calcularCondicion(mat);
    const condInfo = CONDICION_LABEL[cond] || CONDICION_LABEL['cursando'];

    const finalDisabled = cond === 'promocionada' || cond === 'desaprobada' || cond === 'cursando';
    const finalDisabledReason =
      cond === 'promocionada' ? 'Promocionada — no requiere final' :
      cond === 'desaprobada'  ? 'Desaprobada — no rinde final con esta cursada' :
      cond === 'cursando'     ? 'Cargá ambos parciales primero' : '';

    const makeGradeInput = (key, current, opts = {}) => {
      const inp = UI.el('input', {
        type: 'number',
        class: 'grade-input',
        min: '1',
        max: '10',
        step: '1',
        placeholder: '–',
        value: current ?? '',
        dataset: { codigo: mat.codigo, key, year: String(year) }
      });
      if (opts.disabled) {
        inp.disabled = true;
        if (opts.title) inp.title = opts.title;
      }
      return inp;
    };

    const cell = (labelText, content) => UI.el('div', { class: 'mat-cell' },
      UI.el('div', { class: 'mat-cell-label' }, labelText),
      content
    );

    const condBadge = UI.el('span', { class: 'badge ' + condInfo.badge }, condInfo.label);

    const row = UI.el('div', {
      class: 'materia-row',
      dataset: { codigo: mat.codigo, year: String(year) }
    },
      UI.el('div', { class: 'mat-name' },
        UI.el('span', {},
          info ? info.nombre : mat.codigo,
          esElectiva(mat.codigo) ? UI.el('span', { class: 'electiva-tag' }, 'EI') : null
        ),
        UI.el('span', { class: 'mat-code' }, mat.codigo)
      ),
      cell('1er Parcial', makeGradeInput('parcial1', mat.parcial1)),
      cell('2do Parcial', makeGradeInput('parcial2', mat.parcial2)),
      cell('Final', makeGradeInput('final', mat.final, { disabled: finalDisabled, title: finalDisabledReason })),
      cell('Condición', condBadge),
      UI.el('div', { class: 'mat-cell mat-actions' },
        UI.el('button', {
          class: 'icon-btn btn-delete-materia',
          title: 'Quitar materia',
          dataset: { codigo: mat.codigo, year: String(year) }
        }, '×')
      )
    );

    return row;
  },

  // ========== Side Panel ==========
  renderSidePanel(state, year) {
    UI.$('#panel-subtitle').textContent = 'Materias disponibles para CL ' + UI.formatYear(year);
    const cont = UI.$('#panel-content');
    cont.innerHTML = '';

    // Por nivel obligatorias
    for (const nivelNum of [1, 2, 3, 4, 5]) {
      const mats = MATERIAS.filter(m => m.nivel === nivelNum);
      const title = UI.el('div', { class: 'panel-nivel-title' }, NIVELES[nivelNum]);
      cont.appendChild(title);
      for (const m of mats) {
        cont.appendChild(UI.makeMateriaOption(m, state, year));
      }
    }

    // Electivas
    cont.appendChild(UI.el('div', { class: 'panel-nivel-title' }, 'Electivas'));
    for (const m of ELECTIVAS) {
      cont.appendChild(UI.makeMateriaOption(m, state, year));
    }
  },

  makeMateriaOption(materia, state, year) {
    const estado = Logic.getEstadoParaPanel(materia.codigo, state.ciclos, year);
    let cls = 'is-no-puede';
    let statusText = 'No cumple correlativas';

    if (estado === 'aprobada') {
      cls = 'is-aprobada';
      statusText = '✓ Aprobada';
    } else if (estado === 'regularizada') {
      cls = 'is-regularizada';
      statusText = '◐ Regularizada (rendí final)';
    } else if (estado === 'puede') {
      cls = 'is-puede';
      statusText = '✓ Cumple correlativas';
    } else if (estado === 'en-este-ciclo') {
      cls = 'is-en-este-ciclo';
      statusText = '● Ya cargada en este ciclo';
    }

    const node = UI.el('div', {
      class: 'materia-option ' + cls,
      dataset: { codigo: materia.codigo, estado }
    },
      UI.el('div', { class: 'mo-header' },
        UI.el('div', {},
          UI.el('div', { class: 'mo-name' },
            materia.nombre,
            esElectiva(materia.codigo) ? UI.el('span', { class: 'electiva-tag' }, 'EI') : null
          ),
          UI.el('div', { class: 'mo-code' }, materia.codigo)
        )
      ),
      UI.el('div', { class: 'mo-status' }, statusText)
    );

    // Mostrar correlativas si no las cumple
    if (estado === 'no-puede') {
      const faltantes = Logic.getFaltantesTexto(materia.codigo, state.ciclos, year);
      const reqsContainer = UI.el('div', { class: 'mo-reqs' });
      if (materia.requisitos.reg.length > 0) {
        const partes = [UI.el('strong', {}, 'Reg: ')];
        for (let i = 0; i < materia.requisitos.reg.length; i++) {
          const req = materia.requisitos.reg[i];
          const f = faltantes.find(x => x.req === req && x.tipo === 'reg');
          partes.push(UI.el('span', { class: f && f.cumple ? 'req-ok' : 'req-pending' }, req));
          if (i < materia.requisitos.reg.length - 1) partes.push(document.createTextNode(', '));
        }
        reqsContainer.appendChild(UI.el('div', {}, ...partes));
      }
      if (materia.requisitos.apr.length > 0) {
        const partes = [UI.el('strong', {}, 'Apr: ')];
        for (let i = 0; i < materia.requisitos.apr.length; i++) {
          const req = materia.requisitos.apr[i];
          const f = faltantes.find(x => x.req === req && x.tipo === 'apr');
          partes.push(UI.el('span', { class: f && f.cumple ? 'req-ok' : 'req-pending' }, req));
          if (i < materia.requisitos.apr.length - 1) partes.push(document.createTextNode(', '));
        }
        reqsContainer.appendChild(UI.el('div', {}, ...partes));
      }
      if (materia.requisitos.reg.length === 0 && materia.requisitos.apr.length === 0) {
        reqsContainer.appendChild(UI.el('div', {}, 'Sin requisitos'));
      }
      node.appendChild(reqsContainer);
    }

    return node;
  },

  openSidePanel() {
    UI.show('#side-panel-backdrop');
    UI.show('#side-panel');
    UI.$('#side-panel').setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  },

  closeSidePanel() {
    UI.hide('#side-panel');
    UI.hide('#side-panel-backdrop');
    UI.$('#side-panel').setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  },

  // ========== Modales ==========
  openAddCicloModal() {
    const modal = UI.$('#modal-add-ciclo');
    UI.$('#input-ciclo-year').value = '';
    UI.$('#input-ciclo-current').checked = false;
    UI.hide('#modal-error');
    UI.show(modal);
    setTimeout(() => UI.$('#input-ciclo-year').focus(), 50);
  },
  closeAddCicloModal() {
    UI.hide('#modal-add-ciclo');
  },

  openConfirm(title, message, onOk, okLabel = 'Eliminar') {
    UI.$('#confirm-title').textContent = title;
    UI.$('#confirm-message').textContent = message;
    UI.$('#confirm-ok').textContent = okLabel;
    UI.show('#modal-confirm-dialog');
    UI._confirmHandler = onOk;
  },
  closeConfirm() {
    UI.hide('#modal-confirm-dialog');
    UI._confirmHandler = null;
  }
};

