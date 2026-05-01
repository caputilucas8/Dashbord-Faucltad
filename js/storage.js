// Persistencia local (la "base de datos" vive en localStorage)
const STORAGE_KEY = 'mi-carrera-ind-v1';

const Storage = {
  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return Storage.empty();
      const data = JSON.parse(raw);
      // sanity defaults
      if (!Array.isArray(data.ciclos)) data.ciclos = [];
      if (typeof data.cicloActualYear !== 'number' && data.cicloActualYear !== null) {
        data.cicloActualYear = null;
      }
      // Migración: campos manuales del PPA por ciclo
      for (const c of data.ciclos) {
        if (typeof c.finalesAusentes !== 'number') c.finalesAusentes = 0;
        if (typeof c.materiasAbandonadas !== 'number') c.materiasAbandonadas = 0;
      }
      return data;
    } catch (e) {
      console.error('Error leyendo storage', e);
      return Storage.empty();
    }
  },

  save(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      console.error('Error guardando storage', e);
    }
  },

  empty() {
    return { ciclos: [], cicloActualYear: null };
  },

  reset() {
    localStorage.removeItem(STORAGE_KEY);
  }
};

// Estructura de datos esperada:
// {
//   cicloActualYear: 26 | null,
//   ciclos: [
//     {
//       year: 24,                     // últimos 2 dígitos del año
//       materias: [
//         {
//           codigo: 'AMI',
//           parcial1: 8 | null,
//           parcial2: 7 | null,
//           final: 6 | null
//         }
//       ]
//     }
//   ]
// }
