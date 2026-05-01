// Punto de entrada: estado global, navegación y eventos.

const App = {
  state: null,
  currentView: 'dashboard',
  currentCicloYear: null,

  init() {
    App.state = Storage.load();
    App.bindGlobalEvents();
    App.showDashboard();
  },

  // ========== Persistencia ==========
  persist() {
    Storage.save(App.state);
  },

  // ========== Navegación ==========
  showDashboard() {
    App.currentView = 'dashboard';
    UI.hide('#view-ciclo');
    UI.show('#view-dashboard');
    UI.renderDashboard(App.state);
  },

  showCiclo(year) {
    App.currentView = 'ciclo';
    App.currentCicloYear = year;
    UI.hide('#view-dashboard');
    UI.show('#view-ciclo');
    UI.renderCicloView(App.state, year);
  },

  // ========== Acciones ==========
  addCiclo(year, isCurrent) {
    if (App.state.ciclos.some(c => c.year === year)) {
      return { ok: false, error: 'Ya existe un ciclo lectivo CL ' + UI.formatYear(year) };
    }
    App.state.ciclos.push({ year, materias: [], finalesAusentes: 0, materiasAbandonadas: 0 });
    if (isCurrent) {
      App.state.cicloActualYear = year;
    } else if (App.state.cicloActualYear === null) {
      // si es el primer ciclo, lo marcamos como actual por default
      App.state.cicloActualYear = year;
    }
    App.persist();
    return { ok: true };
  },

  deleteCiclo(year) {
    App.state.ciclos = App.state.ciclos.filter(c => c.year !== year);
    if (App.state.cicloActualYear === year) {
      App.state.cicloActualYear = App.state.ciclos.length > 0
        ? Math.max(...App.state.ciclos.map(c => c.year))
        : null;
    }
    App.persist();
  },

  setCicloActual(year, isCurrent) {
    App.state.cicloActualYear = isCurrent ? year : null;
    App.persist();
  },

  addMateriaToCiclo(year, codigo) {
    const ciclo = App.state.ciclos.find(c => c.year === year);
    if (!ciclo) return { ok: false, error: 'Ciclo no encontrado' };

    // Validaciones de seguridad (la UI también lo bloquea)
    if (ciclo.materias.some(m => m.codigo === codigo)) {
      return { ok: false, error: 'La materia ya está en este ciclo' };
    }
    const estadoGlobal = Logic.getEstadoMateria(codigo, App.state.ciclos);
    if (estadoGlobal === 'aprobada') {
      return { ok: false, error: 'Esta materia ya está aprobada' };
    }
    if (estadoGlobal === 'regularizada') {
      return { ok: false, error: 'Esta materia ya está regularizada' };
    }
    const check = Logic.puedeCursar(codigo, App.state.ciclos, year);
    if (!check.ok) {
      return { ok: false, error: 'No cumple las correlativas requeridas' };
    }

    ciclo.materias.push({
      codigo,
      parcial1: null,
      parcial2: null,
      final: null
    });
    App.persist();
    return { ok: true };
  },

  removeMateriaFromCiclo(year, codigo) {
    const ciclo = App.state.ciclos.find(c => c.year === year);
    if (!ciclo) return;
    ciclo.materias = ciclo.materias.filter(m => m.codigo !== codigo);
    App.persist();
  },

  updatePPAManualValue(year, key, rawValue) {
    const ciclo = App.state.ciclos.find(c => c.year === year);
    if (!ciclo) return { ok: false, error: 'Ciclo no encontrado' };
    if (key !== 'finalesAusentes' && key !== 'materiasAbandonadas') {
      return { ok: false, error: 'Campo inválido' };
    }

    let value;
    if (rawValue === '' || rawValue === null || rawValue === undefined) {
      value = 0;
    } else {
      const num = Number(rawValue);
      if (Number.isNaN(num) || num < 0 || !Number.isInteger(num)) {
        return { ok: false, error: 'Debe ser un número entero ≥ 0' };
      }
      value = num;
    }
    ciclo[key] = value;
    App.persist();
    return { ok: true };
  },

  updateMateriaGrade(year, codigo, key, rawValue) {
    const ciclo = App.state.ciclos.find(c => c.year === year);
    if (!ciclo) return { ok: false };
    const mat = ciclo.materias.find(m => m.codigo === codigo);
    if (!mat) return { ok: false };

    let value;
    if (rawValue === '' || rawValue === null || rawValue === undefined) {
      value = null;
    } else {
      const num = Number(rawValue);
      if (Number.isNaN(num)) return { ok: false, error: 'Valor inválido' };
      if (num < 1 || num > 10) return { ok: false, error: 'La nota debe estar entre 1 y 10' };
      value = Math.floor(num);
    }
    mat[key] = value;

    // Si se desaprueba o queda promocionada/desaprobada/cursando, limpiamos final
    const cond = Logic.calcularCondicion(mat);
    if (cond === 'promocionada' || cond === 'desaprobada' || cond === 'cursando') {
      mat.final = null;
    }

    App.persist();
    return { ok: true, condicion: cond };
  },

  // ========== Eventos ==========
  bindGlobalEvents() {
    // Header
    document.addEventListener('click', (ev) => {
      const t = ev.target;
      if (!(t instanceof Element)) return;

      // Nav dashboard
      if (t.closest('#nav-dashboard')) { App.showDashboard(); return; }

      // Add ciclo (botón en dashboard)
      if (t.closest('#btn-add-ciclo')) { UI.openAddCicloModal(); return; }

      // Click en un ciclo card
      const cicloCard = t.closest('.ciclo-card');
      if (cicloCard && App.currentView === 'dashboard') {
        const y = Number(cicloCard.dataset.year);
        App.showCiclo(y);
        return;
      }

      // Botón volver
      if (t.closest('#btn-back')) { App.showDashboard(); return; }

      // Toggle ciclo actual
      if (t.closest('#toggle-current')) {
        const toggle = t.closest('#toggle-current');
        const willBeActive = !toggle.classList.contains('active');
        App.setCicloActual(App.currentCicloYear, willBeActive);
        UI.renderCicloView(App.state, App.currentCicloYear);
        UI.toast(willBeActive ? 'Marcado como ciclo actual' : 'Ya no es el ciclo actual', 'success');
        return;
      }

      // Add materia
      if (t.closest('#btn-add-materia')) {
        UI.renderSidePanel(App.state, App.currentCicloYear);
        UI.openSidePanel();
        return;
      }

      // Delete ciclo
      if (t.closest('#btn-delete-ciclo')) {
        const y = App.currentCicloYear;
        UI.openConfirm(
          'Eliminar ciclo lectivo',
          `¿Seguro que querés eliminar el ciclo CL ${UI.formatYear(y)}? Se borrarán todas las materias cargadas en ese ciclo.`,
          () => {
            App.deleteCiclo(y);
            UI.closeConfirm();
            UI.toast('Ciclo eliminado', 'success');
            App.showDashboard();
          }
        );
        return;
      }

      // Side panel close
      if (t.closest('#panel-close') || t.id === 'side-panel-backdrop') {
        UI.closeSidePanel();
        return;
      }

      // Click en materia option (panel)
      const opt = t.closest('.materia-option');
      if (opt && App.currentView === 'ciclo') {
        const codigo = opt.dataset.codigo;
        const estado = opt.dataset.estado;
        if (estado !== 'puede') {
          let msg = 'Esta materia no se puede agregar.';
          if (estado === 'aprobada') msg = 'Ya está aprobada — no se puede recursar.';
          else if (estado === 'regularizada') msg = 'Ya está regularizada — no se puede recursar (solo final).';
          else if (estado === 'no-puede') msg = 'No cumple las correlativas necesarias.';
          else if (estado === 'en-este-ciclo') msg = 'Ya está cargada en este ciclo.';
          UI.toast(msg, 'error');
          return;
        }
        const r = App.addMateriaToCiclo(App.currentCicloYear, codigo);
        if (r.ok) {
          UI.toast('Materia agregada', 'success');
          UI.renderCicloView(App.state, App.currentCicloYear);
          UI.renderSidePanel(App.state, App.currentCicloYear);
        } else {
          UI.toast(r.error || 'Error al agregar', 'error');
        }
        return;
      }

      // Eliminar materia del ciclo
      const delBtn = t.closest('.btn-delete-materia');
      if (delBtn) {
        const codigo = delBtn.dataset.codigo;
        const year = Number(delBtn.dataset.year);
        const mat = findMateria(codigo);
        UI.openConfirm(
          'Quitar materia',
          `¿Quitar "${mat ? mat.nombre : codigo}" del ciclo CL ${UI.formatYear(year)}?`,
          () => {
            App.removeMateriaFromCiclo(year, codigo);
            UI.closeConfirm();
            UI.toast('Materia eliminada', 'success');
            UI.renderCicloView(App.state, year);
          },
          'Quitar'
        );
        return;
      }

      // Modal add ciclo
      if (t.closest('#modal-close') || t.closest('#modal-cancel')) {
        UI.closeAddCicloModal();
        return;
      }
      if (t.closest('#btn-create-ciclo')) {
        App.handleAddCicloSubmit();
        return;
      }
      if (t.id === 'modal-add-ciclo') {
        // Click en backdrop
        UI.closeAddCicloModal();
        return;
      }

      // Modal confirm
      if (t.closest('#confirm-cancel')) {
        UI.closeConfirm();
        return;
      }
      if (t.closest('#confirm-ok')) {
        if (typeof UI._confirmHandler === 'function') UI._confirmHandler();
        return;
      }
    });

    // Inputs de notas y PPA (delegado en input): solo limpia invalid mientras se escribe
    document.addEventListener('input', (ev) => {
      const inp = ev.target;
      if (!(inp instanceof HTMLInputElement)) return;
      if (!inp.classList.contains('grade-input') && !inp.classList.contains('ppa-input')) return;
      inp.classList.remove('invalid');
    });

    document.addEventListener('change', (ev) => {
      const inp = ev.target;
      if (!(inp instanceof HTMLInputElement)) return;

      if (inp.classList.contains('grade-input')) {
        const codigo = inp.dataset.codigo;
        const key = inp.dataset.key;
        const year = Number(inp.dataset.year);
        const r = App.updateMateriaGrade(year, codigo, key, inp.value);
        if (!r.ok) {
          inp.classList.add('invalid');
          UI.toast(r.error || 'Valor inválido', 'error');
          return;
        }
        // Re-render del ciclo (cambia condición y eventualmente disabled del final)
        UI.renderCicloView(App.state, year);
        return;
      }

      if (inp.classList.contains('ppa-input')) {
        const key = inp.dataset.key;
        const year = Number(inp.dataset.year);
        const r = App.updatePPAManualValue(year, key, inp.value);
        if (!r.ok) {
          inp.classList.add('invalid');
          UI.toast(r.error || 'Valor inválido', 'error');
          return;
        }
        // Re-render del dashboard para refrescar el valor del PPA
        UI.renderDashboard(App.state);
        return;
      }
    });

    // Atajos teclado
    document.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape') {
        if (!UI.$('#modal-confirm-dialog').classList.contains('hidden')) UI.closeConfirm();
        else if (!UI.$('#modal-add-ciclo').classList.contains('hidden')) UI.closeAddCicloModal();
        else if (!UI.$('#side-panel').classList.contains('hidden')) UI.closeSidePanel();
      }
    });

    // Submit con Enter en modal de ciclo
    document.addEventListener('keypress', (ev) => {
      if (ev.target && ev.target.id === 'input-ciclo-year' && ev.key === 'Enter') {
        App.handleAddCicloSubmit();
      }
    });
  },

  handleAddCicloSubmit() {
    const inp = UI.$('#input-ciclo-year');
    const checkbox = UI.$('#input-ciclo-current');
    const errEl = UI.$('#modal-error');
    const raw = inp.value.trim();

    if (raw === '') {
      errEl.textContent = 'Ingresá un año (ej: 25)';
      UI.show(errEl);
      return;
    }
    const num = Number(raw);
    if (Number.isNaN(num) || num < 0 || num > 99 || !Number.isInteger(num)) {
      errEl.textContent = 'El año debe ser un número entre 0 y 99 (últimos 2 dígitos)';
      UI.show(errEl);
      return;
    }

    const r = App.addCiclo(num, checkbox.checked);
    if (!r.ok) {
      errEl.textContent = r.error;
      UI.show(errEl);
      return;
    }

    UI.closeAddCicloModal();
    UI.toast('Ciclo CL ' + UI.formatYear(num) + ' creado', 'success');
    App.showDashboard();
  }
};

// Bootstrap
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', App.init);
} else {
  App.init();
}
