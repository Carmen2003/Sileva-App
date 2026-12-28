import { DEFAULT_QUESTIONS, DEFAULT_SECTIONS, INITIAL_VERSION } from '../data/defaultSchema';
import type {
  ABCProduct,
  ABCRow,
  ABCThresholds,
  AdminCredentialRecord,
  FormVersion,
  Interview,
  InterviewAnswer,
  Question,
  Section,
} from '../types';

const KEYS = {
  sections: 'sileva_sections_v1',
  questions: 'sileva_questions_v1',
  versions: 'sileva_versions_v1',
  interviews: 'sileva_interviews_v1',
  activeDraftId: 'sileva_active_draft_id_v1',
  abcProducts: 'sileva_abc_products_v1',
  abcThresholds: 'sileva_abc_thresholds_v1',
  adminCred: 'sileva_admin_cred_v1',
};

export interface FirebaseStatus {
  connected: false;
  mode: 'local';
  reason: string;
}

export function getFirebaseStatus(): FirebaseStatus {
  return {
    connected: false,
    mode: 'local',
    reason:
      'La configuración de Firebase no fue habilitada en este entorno. Los cambios y entrevistas se guardan localmente en este navegador.',
  };
}

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function safeRemove(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // Ignore storage removal failures in restricted environments
  }
}

function sanitizeCell(value: string): string {
  if (/^[=+\-@\t\r]/.test(value)) {
    return `'${value}`;
  }
  return value;
}

export function loadFormState(): {
  sections: Section[];
  questions: Question[];
  versions: FormVersion[];
} {
  const sections = safeRead<Section[]>(KEYS.sections, DEFAULT_SECTIONS);
  const questions = safeRead<Question[]>(KEYS.questions, DEFAULT_QUESTIONS);
  const versions = safeRead<FormVersion[]>(KEYS.versions, [INITIAL_VERSION]);
  return {
    sections: sections.length > 0 ? sections : DEFAULT_SECTIONS,
    questions: questions.length > 0 ? questions : DEFAULT_QUESTIONS,
    versions: versions.length > 0 ? versions : [INITIAL_VERSION],
  };
}

export function saveFormState(
  sections: Section[],
  questions: Question[],
  versions: FormVersion[]
): boolean {
  const a = safeWrite(KEYS.sections, sections);
  const b = safeWrite(KEYS.questions, questions);
  const c = safeWrite(KEYS.versions, versions);
  return a && b && c;
}

export function createVersionSnapshot(
  currentVersions: FormVersion[],
  sections: Section[],
  questions: Question[],
  description: string
): FormVersion[] {
  const maxVer = currentVersions.reduce((m, v) => Math.max(m, v.versionNumber), 0);
  const nextVer: FormVersion = {
    id: `ver-${maxVer + 1}-${Date.now()}`,
    versionNumber: maxVer + 1,
    createdAt: new Date().toISOString(),
    description,
    sections: JSON.parse(JSON.stringify(sections)) as Section[],
    questions: JSON.parse(JSON.stringify(questions)) as Question[],
  };
  return [nextVer, ...currentVersions];
}

export function loadInterviews(): Interview[] {
  return safeRead<Interview[]>(KEYS.interviews, []);
}

export function saveInterviews(interviews: Interview[]): boolean {
  return safeWrite(KEYS.interviews, interviews);
}

export function loadActiveDraftId(): string | null {
  return safeRead<string | null>(KEYS.activeDraftId, null);
}

export function saveActiveDraftId(id: string | null): void {
  if (id === null) {
    safeRemove(KEYS.activeDraftId);
  } else {
    safeWrite(KEYS.activeDraftId, id);
  }
}

export function loadABCProducts(): ABCProduct[] {
  return safeRead<ABCProduct[]>(KEYS.abcProducts, []);
}

export function saveABCProducts(products: ABCProduct[]): boolean {
  return safeWrite(KEYS.abcProducts, products);
}

export function loadABCThresholds(): ABCThresholds {
  return safeRead<ABCThresholds>(KEYS.abcThresholds, {
    aMaxPercent: 80,
    bMaxPercent: 95,
  });
}

export function saveABCThresholds(thresholds: ABCThresholds): boolean {
  return safeWrite(KEYS.abcThresholds, thresholds);
}

export function loadAdminCredential(): AdminCredentialRecord | null {
  return safeRead<AdminCredentialRecord | null>(KEYS.adminCred, null);
}

export function saveAdminCredential(record: AdminCredentialRecord): boolean {
  return safeWrite(KEYS.adminCred, record);
}

export function formatAnswerForExport(answer: InterviewAnswer | undefined): string {
  if (!answer) return '';
  if (answer.unknown) return 'No conoce el dato';
  const base = Array.isArray(answer.value)
    ? answer.value.join('; ')
    : answer.value !== null && answer.value !== undefined
    ? String(answer.value)
    : '';
  if (answer.followUp && answer.followUp.trim()) {
    return base ? `${base} — ${answer.followUp.trim()}` : answer.followUp.trim();
  }
  return base;
}

export async function exportInterviewsToSpreadsheet(
  interviews: Interview[],
  format: 'xlsx' | 'csv'
): Promise<void> {
  if (interviews.length === 0) return;

  const XLSX = await import('xlsx');

  const questionHeaders = new Map<string, string>();
  interviews.forEach((interview) => {
    interview.snapshotQuestions
      .filter((q) => q.active)
      .forEach((q) => {
        if (!questionHeaders.has(q.id)) {
          questionHeaders.set(q.id, q.code ? `${q.code}. ${q.text}` : q.text);
        }
      });
  });

  const rows = interviews.map((interview) => {
    const row: Record<string, string> = {
      ID_Entrevista: sanitizeCell(interview.id),
      Estado: interview.status === 'completed' ? 'Completada' : 'Incompleta',
      Fecha_Creacion: new Date(interview.createdAt).toLocaleString('es-CO'),
      Fecha_Envio: interview.submittedAt
        ? new Date(interview.submittedAt).toLocaleString('es-CO')
        : '',
      Propietaria_Encargada: sanitizeCell(interview.respondentName || ''),
      Version_Formulario: `v${interview.versionNumber}`,
    };

    questionHeaders.forEach((header, qId) => {
      row[header] = sanitizeCell(formatAnswerForExport(interview.answers[qId]));
    });

    return row;
  });

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Respuestas');

  const dateTag = new Date().toISOString().slice(0, 10);
  if (format === 'csv') {
    XLSX.writeFile(workbook, `SILEVA_STORE_Entrevistas_${dateTag}.csv`, { bookType: 'csv' });
  } else {
    XLSX.writeFile(workbook, `SILEVA_STORE_Entrevistas_${dateTag}.xlsx`);
  }
}

export async function exportABCToSpreadsheet(
  rows: ABCRow[],
  format: 'xlsx' | 'csv'
): Promise<void> {
  const XLSX = await import('xlsx');

  const data = rows.map((r) => ({
    Ranking: r.rank,
    Codigo: sanitizeCell(r.code),
    Producto: sanitizeCell(r.name),
    Categoria: sanitizeCell(r.category),
    Cantidad_Vendida: r.quantitySold,
    Precio_Unitario: r.unitPrice,
    Costo_Unitario: r.unitCost ?? '',
    Valor_Ventas: r.salesValue,
    Utilidad_Bruta: r.profitValue ?? '',
    Participacion_Pct: Number(r.sharePercent.toFixed(2)),
    Participacion_Acumulada_Pct: Number(r.cumulativePercent.toFixed(2)),
    Clasificacion_ABC: r.classification,
    Periodo: sanitizeCell(r.period),
  }));

  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Analisis_ABC');

  const dateTag = new Date().toISOString().slice(0, 10);
  if (format === 'csv') {
    XLSX.writeFile(workbook, `SILEVA_STORE_ABC_${dateTag}.csv`, { bookType: 'csv' });
  } else {
    XLSX.writeFile(workbook, `SILEVA_STORE_ABC_${dateTag}.xlsx`);
  }
}

export async function downloadABCTemplate(format: 'xlsx' | 'csv'): Promise<void> {
  const XLSX = await import('xlsx');

  const headers = [
    {
      Codigo: 'REF-001',
      Nombre: '',
      Categoria: '',
      Cantidad_Vendida: 0,
      Precio_Unitario: 0,
      Costo_Unitario: 0,
      Periodo: '',
    },
  ];
  const worksheet = XLSX.utils.json_to_sheet(headers);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Plantilla_ABC');
  if (format === 'csv') {
    XLSX.writeFile(workbook, 'Plantilla_ABC_SILEVA_STORE.csv', { bookType: 'csv' });
  } else {
    XLSX.writeFile(workbook, 'Plantilla_ABC_SILEVA_STORE.xlsx');
  }
}

function normalizeHeader(h: string): string {
  return h
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '');
}

function parseNumeric(val: unknown): number {
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
  if (typeof val !== 'string') return 0;
  const trimmed = val.replace(/[^\d.,-]/g, '').trim();
  if (!trimmed) return 0;

  const hasComma = trimmed.includes(',');
  const hasDot = trimmed.includes('.');
  let normalized = trimmed;

  if (hasComma && hasDot) {
    // Whichever separator appears last is the decimal mark
    if (trimmed.lastIndexOf(',') > trimmed.lastIndexOf('.')) {
      normalized = trimmed.replace(/\./g, '').replace(',', '.');
    } else {
      normalized = trimmed.replace(/,/g, '');
    }
  } else if (hasComma) {
    const parts = trimmed.split(',');
    normalized = parts.length === 2 && parts[1].length <= 2 ? trimmed.replace(',', '.') : trimmed.replace(/,/g, '');
  } else if (hasDot) {
    const parts = trimmed.split('.');
    normalized = parts.length === 2 && parts[1].length <= 2 ? trimmed : trimmed.replace(/\./g, '');
  }

  const n = Number(normalized);
  return Number.isFinite(n) ? n : 0;
}

export async function parseABCSpreadsheet(file: File): Promise<ABCProduct[]> {
  const XLSX = await import('xlsx');
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(firstSheet, { defval: '' });

  const results: ABCProduct[] = [];

  rawRows.forEach((row, index) => {
    const normalizedEntries = Object.entries(row).map(([k, v]) => [normalizeHeader(k), v] as const);
    const lookup = (...candidates: string[]): unknown => {
      for (const cand of candidates) {
        const found = normalizedEntries.find(([k]) => k.includes(cand));
        if (found && found[1] !== '') return found[1];
      }
      return '';
    };

    const name = String(lookup('nombre', 'producto', 'descripcion', 'item', 'name')).trim();
    const code = String(lookup('codigo', 'referencia', 'ref', 'sku', 'code')).trim() || `REF-${index + 1}`;
    const category = String(lookup('categoria', 'linea', 'category')).trim() || 'Sin categoría';
    const quantitySold = parseNumeric(lookup('cantidad', 'unidades', 'vendida', 'qty', 'quantity'));
    const unitPrice = parseNumeric(lookup('precio', 'valorunitario', 'price', 'pvp'));
    const rawCost = lookup('costo', 'cost');
    const unitCost = rawCost !== '' ? parseNumeric(rawCost) : undefined;
    const period = String(lookup('periodo', 'mes', 'fecha', 'period')).trim() || 'Sin periodo';

    if (!name && quantitySold === 0 && unitPrice === 0) return;

    results.push({
      id: `abc-${Date.now()}-${index}`,
      code,
      name: name || code,
      category,
      quantitySold,
      unitPrice,
      unitCost,
      period,
    });
  });

  return results;
}
