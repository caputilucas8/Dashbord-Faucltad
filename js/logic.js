// Lógica de negocio: condición de materias y validación de correlativas

// Posibles condiciones internas:
//   'cursando'      → todavía no hay parciales cargados
//   'desaprobada'   → algún parcial < 6
//   'regularizada'  → ambos parciales ≥ 6 (al menos uno < 8) o regularizó pero falló final
//   'promocionada'  → ambos parciales ≥ 8 (aprobada sin final)
//   'aprobada'      → regularizada + final ≥ 6  (o promocionada — ver getEstadoMateria)

const Logic = {
  // Calcula la condición de una materia para un ciclo dado en base a sus notas
  calcularCondicion(materia) {
    const { parcial1, parcial2, final } = materia;

    const tieneP1 = parcial1 !== null && parcial1 !== undefined && parcial1 !== '';
    const tieneP2 = parcial2 !== null && parcial2 !== undefined && parcial2 !== '';
    const tieneF  = final !== null && final !== undefined && final !== '';

    if (!tieneP1 || !tieneP2) return 'cursando';

    const p1 = Number(parcial1);
    const p2 = Number(parcial2);

    if (p1 < 6 || p2 < 6) return 'desaprobada';

    if (p1 >= 8 && p2 >= 8) return 'promocionada';

    // Ambos ≥ 6, al menos uno < 8 → regularizada (puede rendir final)
    if (tieneF) {
      const f = Number(final);
      if (f >= 6) return 'aprobada';
      return 'regularizada'; // rindió final pero no aprobó
    }
    return 'regularizada';
  },

  // Devuelve "aprobada" para promocionada y aprobada (ambas son aprobada al final)
  // Se usa para evaluar correlativas y progreso global
  getCondicionPlanaria(materia) {
    const c = Logic.calcularCondicion(materia);
    if (c === 'promocionada') return 'aprobada';
    return c;
  },

  // Estado global de una materia mirando TODOS los ciclos.
  // Si beforeYear se indica, solo considera ciclos con year < beforeYear
  // (útil para verificar correlativas: el ciclo donde uno cursa no se cuenta).
  // Devuelve: 'aprobada' | 'regularizada' | 'desaprobada' | 'cursando' | null
  getEstadoMateria(codigo, ciclos, beforeYear = null) {
    // Prioridades: aprobada > regularizada > desaprobada > cursando > null
    const ranks = { 'cursando': 1, 'desaprobada': 2, 'regularizada': 3, 'aprobada': 4 };
    let mejor = null;
    let mejorRank = 0;

    for (const ciclo of ciclos) {
      if (beforeYear !== null && ciclo.year >= beforeYear) continue;
      for (const m of ciclo.materias) {
        if (m.codigo !== codigo) continue;
        const cond = Logic.getCondicionPlanaria(m);
        const r = ranks[cond] || 0;
        if (r > mejorRank) {
          mejor = cond;
          mejorRank = r;
        }
      }
    }
    return mejor;
  },

  // ¿Cumple correlativas para cursar en un ciclo objetivo?
  // beforeYear permite saber qué ciclos cuentan como "previos".
  puedeCursar(codigo, ciclos, beforeYear = null) {
    const materia = findMateria(codigo);
    if (!materia) return { ok: false, reason: 'Materia no encontrada' };

    const faltantes = { reg: [], apr: [] };

    for (const req of materia.requisitos.reg) {
      const estado = Logic.getEstadoMateria(req, ciclos, beforeYear);
      if (estado !== 'regularizada' && estado !== 'aprobada') {
        faltantes.reg.push(req);
      }
    }
    for (const req of materia.requisitos.apr) {
      const estado = Logic.getEstadoMateria(req, ciclos, beforeYear);
      if (estado !== 'aprobada') {
        faltantes.apr.push(req);
      }
    }

    return {
      ok: faltantes.reg.length === 0 && faltantes.apr.length === 0,
      faltantes
    };
  },

  // Estado a mostrar en el panel lateral cuando se quiere agregar una materia
  // a un ciclo concreto (cicloYear).
  // Devuelve: 'aprobada' | 'regularizada' | 'puede' | 'no-puede' | 'en-este-ciclo'
  getEstadoParaPanel(codigo, ciclos, cicloYear) {
    // ¿Está ya en este ciclo?
    const ciclo = ciclos.find(c => c.year === cicloYear);
    if (ciclo && ciclo.materias.some(m => m.codigo === codigo)) {
      return 'en-este-ciclo';
    }

    // Estado global usando todos los ciclos (no filtramos por year aquí: si ya
    // la aprobé en cualquier momento no debería poder volver a cargarla)
    const estadoGlobal = Logic.getEstadoMateria(codigo, ciclos);
    if (estadoGlobal === 'aprobada') return 'aprobada';
    if (estadoGlobal === 'regularizada') return 'regularizada';

    // ¿Cumple correlativas? Verificamos contra ciclos previos al objetivo
    const check = Logic.puedeCursar(codigo, ciclos, cicloYear);
    if (check.ok) return 'puede';
    return 'no-puede';
  },

  // Devuelve la lista de correlativas faltantes en formato legible
  getFaltantesTexto(codigo, ciclos, cicloYear) {
    const materia = findMateria(codigo);
    if (!materia) return null;
    const partes = [];
    for (const req of materia.requisitos.reg) {
      const estado = Logic.getEstadoMateria(req, ciclos, cicloYear);
      const cumple = estado === 'regularizada' || estado === 'aprobada';
      partes.push({ req, tipo: 'reg', cumple });
    }
    for (const req of materia.requisitos.apr) {
      const estado = Logic.getEstadoMateria(req, ciclos, cicloYear);
      const cumple = estado === 'aprobada';
      partes.push({ req, tipo: 'apr', cumple });
    }
    return partes;
  },

  // PPA = Polinomio del peso académico
  // PPA = 11*MAp_total - 7*FAd_total - 19*FAu_ciclo - 17*MAb_ciclo + 5*MR_ciclo
  //   MAp_total : materias aprobadas (incluye promocionadas) globales
  //   FAd_total : finales adeudados (materias regularizadas pendientes de final) globales
  //   FAu_ciclo : finales ausente en el último ciclo (manual, por ciclo)
  //   MAb_ciclo : materias abandonadas en el último ciclo (manual, por ciclo)
  //   MR_ciclo  : materias regularizadas o aprobadas en el ciclo actual
  //               · solo cuenta si hay ciclo actual con year >= 26
  computePPA(state) {
    const stats = Logic.computeStats(state.ciclos);
    const MAp_total = stats.aprobadas;
    const FAd_total = stats.regularizadas;

    const actual = state.cicloActualYear;
    let FAu_ciclo = 0;
    let MAb_ciclo = 0;
    let MR_ciclo = 0;
    let cicloActualValido = false;
    let aplicaMR = false;

    if (actual !== null) {
      const ciclo = state.ciclos.find(c => c.year === actual);
      if (ciclo) {
        cicloActualValido = true;
        FAu_ciclo = Number(ciclo.finalesAusentes) || 0;
        MAb_ciclo = Number(ciclo.materiasAbandonadas) || 0;

        if (actual >= 26) {
          aplicaMR = true;
          MR_ciclo = ciclo.materias.filter(m => {
            const cond = Logic.getCondicionPlanaria(m);
            return cond === 'regularizada' || cond === 'aprobada';
          }).length;
        }
      }
    }

    const valor = 11 * MAp_total - 7 * FAd_total - 19 * FAu_ciclo - 17 * MAb_ciclo + 5 * MR_ciclo;

    return {
      valor,
      MAp_total,
      FAd_total,
      FAu_ciclo,
      MAb_ciclo,
      MR_ciclo,
      cicloActual: actual,
      cicloActualValido,
      aplicaMR
    };
  },

  // Estadísticas globales para el dashboard
  computeStats(ciclos) {
    const stats = {
      aprobadas: 0,
      aprobadasObligatorias: 0,
      aprobadasElectivas: 0,
      regularizadas: 0,
      cursando: 0,
      desaprobadas: 0,
      total: TOTAL_PLAN, // 42 + 4 electivas
      porMateria: {}     // codigo -> 'aprobada' | 'regularizada' | 'cursando' | 'desaprobada' | null
    };

    for (const m of TODAS_LAS_MATERIAS) {
      const estado = Logic.getEstadoMateria(m.codigo, ciclos);
      stats.porMateria[m.codigo] = estado;

      if (estado === 'aprobada') {
        stats.aprobadas++;
        if (esElectiva(m.codigo)) stats.aprobadasElectivas++;
        else stats.aprobadasObligatorias++;
      } else if (estado === 'regularizada') {
        stats.regularizadas++;
      } else if (estado === 'cursando') {
        stats.cursando++;
      } else if (estado === 'desaprobada') {
        stats.desaprobadas++;
      }
    }

    // Para el progreso solo cuentan 4 electivas como mucho
    const electivasContadas = Math.min(stats.aprobadasElectivas, 4);
    const aprobadasParaProgreso = stats.aprobadasObligatorias + electivasContadas;
    stats.progresoActual = aprobadasParaProgreso;
    stats.progresoPorcentaje = Math.round((aprobadasParaProgreso / TOTAL_PLAN) * 100);

    return stats;
  }
};

// Mapa de etiquetas legibles
const CONDICION_LABEL = {
  'cursando':      { label: 'Cursando',      badge: 'badge-info' },
  'desaprobada':   { label: 'Desaprobada',   badge: 'badge-danger' },
  'regularizada':  { label: 'Regularizada',  badge: 'badge-warning' },
  'promocionada':  { label: 'Promocionada',  badge: 'badge-success' },
  'aprobada':      { label: 'Aprobada',      badge: 'badge-success' }
};
