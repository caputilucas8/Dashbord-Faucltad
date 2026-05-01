// Plan de estudios Ingeniería Industrial
// reg = correlativas a regularizar; apr = correlativas a aprobar

const NIVELES = {
  1: 'Primer Nivel',
  2: 'Segundo Nivel',
  3: 'Tercer Nivel',
  4: 'Cuarto Nivel',
  5: 'Quinto Nivel'
};

const MATERIAS = [
  // ========== PRIMER NIVEL ==========
  { codigo: 'PS',     nombre: 'Pensamiento Sistémico',                 nivel: 1, requisitos: { reg: [], apr: [] } },
  { codigo: 'AGA',    nombre: 'Álgebra y Geometría Analítica',         nivel: 1, requisitos: { reg: [], apr: [] } },
  { codigo: 'AMI',    nombre: 'Análisis Matemático I',                 nivel: 1, requisitos: { reg: [], apr: [] } },
  { codigo: 'F1',     nombre: 'Física I',                              nivel: 1, requisitos: { reg: [], apr: [] } },
  { codigo: 'SSRR',   nombre: 'Sistemas de Representación',            nivel: 1, requisitos: { reg: [], apr: [] } },
  { codigo: 'QG',     nombre: 'Química General',                       nivel: 1, requisitos: { reg: [], apr: [] } },
  { codigo: 'Info1',  nombre: 'Informática I',                         nivel: 1, requisitos: { reg: [], apr: [] } },
  { codigo: 'IngSoc', nombre: 'Ingeniería y Sociedad',                 nivel: 1, requisitos: { reg: [], apr: [] } },

  // ========== SEGUNDO NIVEL ==========
  { codigo: 'AdmGen', nombre: 'Administración General',                nivel: 2, requisitos: { reg: ['Info1', 'PS', 'IngSoc', 'AGA'], apr: [] } },
  { codigo: 'AM2',    nombre: 'Análisis Matemático II',                nivel: 2, requisitos: { reg: ['AMI', 'AGA'], apr: [] } },
  { codigo: 'F2',     nombre: 'Física II',                             nivel: 2, requisitos: { reg: ['AMI', 'F1'], apr: [] } },
  { codigo: 'IT1',    nombre: 'Inglés Técnico Nivel I',                nivel: 2, requisitos: { reg: [], apr: [] } },
  { codigo: 'EcoG',   nombre: 'Economía General',                      nivel: 2, requisitos: { reg: ['AMI', 'PS', 'IngSoc'], apr: [] } },
  { codigo: 'CdM',    nombre: 'Ciencia de los Materiales',             nivel: 2, requisitos: { reg: ['QG', 'F1'], apr: [] } },
  { codigo: 'PyE',    nombre: 'Probabilidad y Estadística',            nivel: 2, requisitos: { reg: ['AMI', 'AGA'], apr: [] } },
  { codigo: 'Info2',  nombre: 'Informática II',                        nivel: 2, requisitos: { reg: ['Info1'], apr: [] } },

  // ========== TERCER NIVEL ==========
  { codigo: 'CyP',    nombre: 'Costos y Presupuestos',                 nivel: 3, requisitos: { reg: ['AdmGen', 'EcoG'], apr: ['AMI', 'Info1', 'PS', 'AGA', 'IngSoc'] } },
  { codigo: 'EdT',    nombre: 'Estudio del Trabajo',                   nivel: 3, requisitos: { reg: ['AdmGen', 'PyE'], apr: ['AMI', 'SSRR', 'Info1', 'PS', 'AGA', 'IngSoc'] } },
  { codigo: 'Com',    nombre: 'Comercialización',                      nivel: 3, requisitos: { reg: ['AdmGen', 'PyE', 'EcoG'], apr: ['AMI', 'Info1', 'PS', 'AGA', 'IngSoc'] } },
  { codigo: 'TMT',    nombre: 'Termodinámica y Máquinas Térmicas',     nivel: 3, requisitos: { reg: ['QG', 'F2'], apr: ['AMI', 'F1'] } },
  { codigo: 'ERM',    nombre: 'Estática y Resistencia de Materiales',  nivel: 3, requisitos: { reg: ['AM2', 'CdM'], apr: ['AMI', 'QG', 'F1', 'AGA'] } },
  { codigo: 'MdF',    nombre: 'Mecánica de los Fluidos',               nivel: 3, requisitos: { reg: ['AM2'], apr: ['AMI', 'F1', 'AGA'] } },
  { codigo: 'EdE',    nombre: 'Economía de la Empresa',                nivel: 3, requisitos: { reg: ['AdmGen', 'EcoG'], apr: ['AMI', 'Info1', 'PS', 'AGA', 'IngSoc'] } },
  { codigo: 'EME',    nombre: 'Electrotecnia y Máquinas Eléctricas',   nivel: 3, requisitos: { reg: ['F2'], apr: ['AMI', 'F1'] } },
  { codigo: 'ANCA',   nombre: 'Análisis Numérico y Cálculo Avanzado',  nivel: 3, requisitos: { reg: ['AM2'], apr: ['AMI', 'AGA'] } },
  { codigo: 'IT2',    nombre: 'Inglés Técnico Nivel II',               nivel: 3, requisitos: { reg: ['IT1'], apr: [] } },

  // ========== CUARTO NIVEL ==========
  { codigo: 'SHIA',   nombre: 'Seguridad, Higiene e Ing. Ambiental',   nivel: 4, requisitos: { reg: ['EdT'], apr: ['AdmGen', 'PyE'] } },
  { codigo: 'PPII',   nombre: 'Procesos Industriales',                 nivel: 4, requisitos: { reg: ['EdT', 'TMT', 'EME'], apr: ['QG', 'AdmGen', 'CdM', 'F2'] } },
  { codigo: 'MyM',    nombre: 'Mecánica y Mecanismos',                 nivel: 4, requisitos: { reg: ['AM2'], apr: ['AMI', 'F1', 'AGA'] } },
  { codigo: 'EdP',    nombre: 'Evaluación de Proyectos',               nivel: 4, requisitos: { reg: ['EdT', 'CyP', 'Com', 'EdE'], apr: ['AdmGen', 'PyE', 'EcoG', 'IT1'] } },
  { codigo: 'PCP',    nombre: 'Planificación y Control de la Producción', nivel: 4, requisitos: { reg: ['EdT'], apr: ['AdmGen', 'PyE'] } },
  { codigo: 'DP',     nombre: 'Diseño de Producto',                    nivel: 4, requisitos: { reg: ['Info2', 'Com'], apr: ['SSRR', 'Info1', 'AdmGen', 'PyE', 'EcoG'] } },
  { codigo: 'InsInd', nombre: 'Instalaciones Industriales',            nivel: 4, requisitos: { reg: ['TMT', 'ERM', 'MdF', 'EME'], apr: ['AM2', 'QG', 'CdM', 'F2'] } },
  { codigo: 'Leg',    nombre: 'Legislación',                           nivel: 4, requisitos: { reg: [], apr: ['AdmGen'] } },
  { codigo: 'IO',     nombre: 'Investigación Operativa',               nivel: 4, requisitos: { reg: ['AM2', 'PyE', 'ANCA'], apr: ['AMI', 'AGA'] } },

  // ========== QUINTO NIVEL ==========
  { codigo: 'Mant',   nombre: 'Mantenimiento',                         nivel: 5, requisitos: { reg: ['InsInd'], apr: ['TMT', 'ERM', 'EME'] } },
  { codigo: 'MMDP',   nombre: 'Manejo de Materiales y Dist. de Plantas', nivel: 5, requisitos: { reg: ['EdT', 'MyM'], apr: ['AM2', 'AdmGen', 'ERM'] } },
  { codigo: 'CE',     nombre: 'Comercio Exterior',                     nivel: 5, requisitos: { reg: ['EdP'], apr: ['EdT', 'Com', 'EdE'] } },
  { codigo: 'RRII',   nombre: 'Relaciones Industriales',               nivel: 5, requisitos: { reg: ['EdT'], apr: ['AdmGen', 'PyE'] } },
  { codigo: 'IeC',    nombre: 'Ingeniería en Calidad',                 nivel: 5, requisitos: { reg: ['EdT'], apr: ['AdmGen', 'PyE'] } },
  { codigo: 'CdG',    nombre: 'Control de Gestión',                    nivel: 5, requisitos: { reg: ['CyP', 'EdE'], apr: ['AdmGen', 'EcoG'] } },
  { codigo: 'PF',     nombre: 'Proyecto Final',                        nivel: 5, requisitos: { reg: ['ANCA', 'SHIA', 'IO', 'PPII', 'EdP', 'PCP'], apr: ['EdT', 'Com', 'TMT', 'ERM', 'MdF', 'EdE', 'EME', 'IT2'] } }
];

// 9 electivas - de las cuales hay que elegir 4
const ELECTIVAS = [
  { codigo: 'IngCom2', nombre: 'Inglés Comunicacional II',              nivel: 'EI', requisitos: { reg: ['IT2'], apr: ['IT1'] } },
  { codigo: 'RSE',     nombre: 'Responsabilidad Social Empresaria',     nivel: 'EI', requisitos: { reg: ['Com', 'Leg'], apr: ['AdmGen', 'PyE', 'EcoG'] } },
  { codigo: 'Erg',     nombre: 'Ergonomía',                             nivel: 'EI', requisitos: { reg: ['EdT'], apr: ['AdmGen', 'PyE'] } },
  { codigo: 'PolEco',  nombre: 'Política Económica',                    nivel: 'EI', requisitos: { reg: ['EdE'], apr: ['EcoG', 'AdmGen'] } },
  { codigo: 'AutLog',  nombre: 'Automatización en Logística',           nivel: 'EI', requisitos: { reg: ['EdT', 'Com'], apr: ['AdmGen', 'F2'] } },
  { codigo: 'Log',     nombre: 'Logística',                             nivel: 'EI', requisitos: { reg: ['Com', 'PCP'], apr: ['AdmGen', 'PyE', 'EcoG', 'EdT'] } },
  { codigo: 'MktInd',  nombre: 'Marketing Industrial',                  nivel: 'EI', requisitos: { reg: ['Com'], apr: ['AdmGen', 'EcoG', 'PyE'] } },
  { codigo: 'TGE',     nombre: 'Tecnología y Gestión de la Energía',    nivel: 'EI', requisitos: { reg: ['TMT', 'EME', 'EdP'], apr: ['QG', 'F2', 'CyP', 'EdT', 'Com', 'EdE'] } },
  { codigo: 'GEmp',    nombre: 'Gestión Empresarial',                   nivel: 'EI', requisitos: { reg: ['EdP'], apr: [] } }
];

const TODAS_LAS_MATERIAS = [...MATERIAS, ...ELECTIVAS];
const TOTAL_PLAN = MATERIAS.length + 4; // 42 obligatorias + 4 electivas a elegir

function findMateria(codigo) {
  return TODAS_LAS_MATERIAS.find(m => m.codigo === codigo);
}

function esElectiva(codigo) {
  return ELECTIVAS.some(m => m.codigo === codigo);
}
