import {
  ArrowLeft,
  ClipboardList,
  Download,
  FileSpreadsheet,
  Printer,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { exportInterviewsToSpreadsheet, formatAnswerForExport } from '../lib/storage';
import type { Interview } from '../types';
import { ConfirmModal } from './ConfirmModal';

interface ResponsesModuleProps {
  interviews: Interview[];
  onDeleteInterview: (id: string) => void;
}

export function ResponsesModule({ interviews, onDeleteInterview }: ResponsesModuleProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | 'completed' | 'in_progress'>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return [...interviews]
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .filter((item) => {
        if (statusFilter !== 'all' && item.status !== statusFilter) return false;
        const itemDate = new Date(item.submittedAt || item.createdAt).toISOString().slice(0, 10);
        if (dateFrom && itemDate < dateFrom) return false;
        if (dateTo && itemDate > dateTo) return false;
        return true;
      });
  }, [interviews, statusFilter, dateFrom, dateTo]);

  const selected = interviews.find((i) => i.id === selectedId) || null;

  if (selected) {
    const sections = [...selected.snapshotSections]
      .filter((s) => s.active)
      .sort((a, b) => a.order - b.order);

    return (
      <div className="space-y-6 animate-soft-in">
        <div className="flex flex-wrap items-center justify-between gap-3 no-print">
          <button
            type="button"
            onClick={() => setSelectedId(null)}
            className="inline-flex items-center gap-2 text-sm text-[#6b5b51] hover:text-[#342923]"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Volver al listado
          </button>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => void exportInterviewsToSpreadsheet([selected], 'xlsx')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#342923] bg-white border border-[#d8c8b8] rounded-xl hover:bg-[#f8f3ee] whitespace-nowrap shrink-0"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-[#96723e]" aria-hidden="true" />
              Excel
            </button>
            <button
              type="button"
              onClick={() => void exportInterviewsToSpreadsheet([selected], 'csv')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#342923] bg-white border border-[#d8c8b8] rounded-xl hover:bg-[#f8f3ee] whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              CSV
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#b87c82] rounded-xl hover:bg-[#9f6369] whitespace-nowrap shrink-0"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              Imprimir
            </button>
          </div>
        </div>

        <article className="bg-white border border-[#e7ddd2] rounded-2xl p-6 sm:p-9 print-clean">
          <header className="pb-5 border-b border-[#e7ddd2]">
            <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#96723e]">
              SILEVA STORE · Registro de entrevista
            </p>
            <h2 className="mt-2 text-3xl sm:text-4xl font-semibold text-[#342923]">
              {selected.respondentName || 'Propietaria / Encargada sin especificar'}
            </h2>
            <p className="mt-2 text-xs text-[#6b5b51] tabular-nums">
              Estado: {selected.status === 'completed' ? 'Completada' : 'Incompleta'} · Versión
              del formulario: v{selected.versionNumber} · Fecha:{' '}
              {new Date(selected.submittedAt || selected.createdAt).toLocaleString('es-CO')} · ID:{' '}
              {selected.id}
            </p>
          </header>

          <div className="mt-6 space-y-8">
            {sections.map((sec, idx) => {
              const qs = selected.snapshotQuestions
                .filter((q) => q.active && q.sectionId === sec.id)
                .sort((a, b) => a.order - b.order);
              return (
                <section key={sec.id}>
                  <h3 className="text-2xl font-semibold text-[#342923] pb-2 border-b border-[#f2ebe3]">
                    {idx + 1}. {sec.name}
                  </h3>
                  <dl className="mt-4 space-y-4">
                    {qs.map((q) => {
                      const text = formatAnswerForExport(selected.answers[q.id]);
                      return (
                        <div key={q.id}>
                          <dt className="text-sm font-medium text-[#342923]">{q.text}</dt>
                          <dd
                            className={`mt-1 text-sm ${
                              text ? 'text-[#57483f]' : 'text-[#9c8d82] italic'
                            }`}
                          >
                            {text || 'Sin responder'}
                          </dd>
                        </div>
                      );
                    })}
                  </dl>
                </section>
              );
            })}
          </div>
        </article>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h2 className="text-3xl font-semibold text-[#342923]">Respuestas de entrevistas</h2>
          <p className="mt-1 text-sm text-[#6b5b51]">
            Cada entrevista conserva una copia exacta de la versión de preguntas utilizada al
            momento de responder.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={() => void exportInterviewsToSpreadsheet(filtered, 'xlsx')}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#342923] bg-white border border-[#d8c8b8] rounded-xl hover:bg-[#f8f3ee] disabled:opacity-45 whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="w-4 h-4 text-[#96723e]" aria-hidden="true" />
            Exportar Excel
          </button>
          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={() => void exportInterviewsToSpreadsheet(filtered, 'csv')}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#342923] bg-white border border-[#d8c8b8] rounded-xl hover:bg-[#f8f3ee] disabled:opacity-45 whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            Exportar CSV
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 pb-2 border-b border-[#e7ddd2]">
        <div className="flex items-center gap-1 p-1 bg-[#f2ebe3] rounded-xl">
          {(
            [
              ['all', 'Todas'],
              ['completed', 'Completadas'],
              ['in_progress', 'Incompletas'],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setStatusFilter(val)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                statusFilter === val
                  ? 'bg-white text-[#342923] shadow-sm'
                  : 'text-[#6b5b51] hover:text-[#342923]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 text-xs text-[#6b5b51]">
          <label htmlFor="filter-from">Desde</label>
          <input
            id="filter-from"
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="px-2.5 py-1.5 bg-white border border-[#d8c8b8] rounded-lg text-[#342923] tabular-nums"
          />
          <label htmlFor="filter-to">Hasta</label>
          <input
            id="filter-to"
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="px-2.5 py-1.5 bg-white border border-[#d8c8b8] rounded-lg text-[#342923] tabular-nums"
          />
        </div>
      </div>

      {/* List / Honest Empty State */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-[#e7ddd2] rounded-2xl p-12 text-center">
          <ClipboardList
            className="w-8 h-8 mx-auto text-[#c99297] stroke-[1.5]"
            aria-hidden="true"
          />
          <h3 className="mt-4 text-2xl font-semibold text-[#342923]">
            {interviews.length === 0
              ? 'Aún no hay entrevistas registradas'
              : 'Ninguna entrevista coincide con los filtros'}
          </h3>
          <p className="mt-2 text-sm text-[#6b5b51] max-w-md mx-auto">
            {interviews.length === 0
              ? 'Esta aplicación no incluye respuestas ficticias. Cuando la propietaria realice o guarde la entrevista, aparecerá aquí.'
              : 'Prueba cambiando el rango de fechas o el filtro de estado.'}
          </p>
        </div>
      ) : (
        <div className="bg-white border border-[#e7ddd2] rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#f8f3ee] border-b border-[#e7ddd2] text-xs font-medium text-[#57483f]">
                <tr>
                  <th className="px-5 py-3.5">Propietaria / Encargada</th>
                  <th className="px-5 py-3.5">Fecha</th>
                  <th className="px-5 py-3.5">Estado</th>
                  <th className="px-5 py-3.5">Versión</th>
                  <th className="px-5 py-3.5 text-right">Respuestas</th>
                  <th className="px-5 py-3.5 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f2ebe3]">
                {filtered.map((item) => {
                  const totalQ = item.snapshotQuestions.filter((q) => q.active).length;
                  const ansCount = Object.keys(item.answers).filter((k) =>
                    Boolean(formatAnswerForExport(item.answers[k]))
                  ).length;
                  return (
                    <tr key={item.id} className="hover:bg-[#fcf9f6] transition-colors">
                      <td className="px-5 py-4 font-medium text-[#342923]">
                        {item.respondentName || 'Sin nombre registrado'}
                      </td>
                      <td className="px-5 py-4 text-xs text-[#6b5b51] whitespace-nowrap tabular-nums">
                        {new Date(item.submittedAt || item.updatedAt).toLocaleString('es-CO')}
                      </td>
                      <td className="px-5 py-4 text-xs whitespace-nowrap">
                        <span
                          className={
                            item.status === 'completed'
                              ? 'text-[#342923] font-medium'
                              : 'text-[#96723e]'
                          }
                        >
                          {item.status === 'completed' ? 'Completada' : 'Incompleta'}
                        </span>
                      </td>
                      <td className="px-5 py-4 font-mono text-xs text-[#6b5b51] tabular-nums">
                        v{item.versionNumber}
                      </td>
                      <td className="px-5 py-4 text-right font-mono text-xs text-[#57483f] tabular-nums">
                        {ansCount} / {totalQ}
                      </td>
                      <td className="px-5 py-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedId(item.id)}
                            className="px-3 py-1.5 text-xs font-medium text-[#342923] bg-[#f8f3ee] border border-[#e7ddd2] rounded-lg hover:bg-[#f2ebe3]"
                          >
                            Ver detalle
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteId(item.id)}
                            aria-label="Eliminar registro"
                            className="p-1.5 text-[#6b5b51] hover:text-[#9f6369] hover:bg-[#faf3f3] rounded-lg"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteId)}
        title="Eliminar registro de entrevista"
        message="¿Estás segura de que deseas eliminar permanentemente este registro guardado en este navegador?"
        confirmLabel="Confirmar eliminación"
        cancelLabel="Cancelar"
        destructive
        onCancel={() => setDeleteId(null)}
        onConfirm={() => {
          if (deleteId) onDeleteInterview(deleteId);
          setDeleteId(null);
        }}
      />
    </div>
  );
}

interface DiagnosticAnalysisModuleProps {
  interviews: Interview[];
}

const DIAGNOSTIC_TOPICS: Array<{ title: string; questionIds: string[] }> = [
  { title: 'Aprovechamiento del espacio', questionIds: ['q-04', 'q-07', 'q-08'] },
  { title: 'Problemas de circulación', questionIds: ['q-09', 'q-11', 'q-15'] },
  { title: 'Zonas congestionadas y obstáculos', questionIds: ['q-10', 'q-14'] },
  { title: 'Problemas de almacenamiento y bodega', questionIds: ['q-12', 'q-13', 'q-20'] },
  { title: 'Demoras en recepción y exhibición', questionIds: ['q-16', 'q-17', 'q-18', 'q-21'] },
  { title: 'Frecuencia de búsqueda de productos', questionIds: ['q-19'] },
  { title: 'Categorías de mayor movimiento (cualitativo)', questionIds: ['q-22', 'q-24', 'q-25', 'q-28'] },
  { title: 'Categorías de menor movimiento', questionIds: ['q-23'] },
  { title: 'Oportunidades de mejora', questionIds: ['q-29', 'q-30', 'q-31', 'q-32', 'q-33'] },
];

export function DiagnosticAnalysisModule({ interviews }: DiagnosticAnalysisModuleProps) {
  const completed = useMemo(
    () => interviews.filter((i) => i.status === 'completed'),
    [interviews]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-3xl font-semibold text-[#342923]">
            Análisis para el estudio de planta
          </h2>
          <p className="mt-1 text-sm text-[#6b5b51] max-w-2xl">
            Síntesis organizada directamente a partir de las entrevistas completadas. No se generan
            conclusiones ni indicadores sin datos reales.
          </p>
        </div>
        {completed.length > 0 && (
          <button
            type="button"
            onClick={() => void exportInterviewsToSpreadsheet(completed, 'xlsx')}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#b87c82] hover:bg-[#9f6369] rounded-xl whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="w-4 h-4" aria-hidden="true" />
            Exportar datos del diagnóstico
          </button>
        )}
      </div>

      {completed.length === 0 ? (
        <div className="bg-white border border-[#e7ddd2] rounded-2xl p-12 text-center">
          <h3 className="text-2xl font-semibold text-[#342923]">
            Sin entrevistas completadas para analizar
          </h3>
          <p className="mt-2 text-sm text-[#6b5b51] max-w-md mx-auto leading-relaxed">
            Una vez que la propietaria finalice la entrevista, aquí se agruparán automáticamente
            sus respuestas por eje de estudio: circulación, congestión, bodega, tiempos de flujo,
            rotación y mejoras.
          </p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-6">
          {DIAGNOSTIC_TOPICS.map((topic) => (
            <section
              key={topic.title}
              className="bg-white border border-[#e7ddd2] rounded-2xl p-6 space-y-4"
            >
              <h3 className="text-2xl font-semibold text-[#342923] pb-2 border-b border-[#f2ebe3]">
                {topic.title}
              </h3>
              <div className="space-y-4">
                {topic.questionIds.map((qId) => {
                  const entries = completed
                    .map((interview) => {
                      const q = interview.snapshotQuestions.find((item) => item.id === qId);
                      const formatted = formatAnswerForExport(interview.answers[qId]);
                      if (!q || !formatted) return null;
                      return {
                        id: interview.id,
                        label: interview.respondentName || 'Entrevista',
                        qText: q.text,
                        value: formatted,
                      };
                    })
                    .filter((x): x is NonNullable<typeof x> => Boolean(x));

                  if (entries.length === 0) return null;

                  return (
                    <div key={qId} className="text-sm">
                      <p className="text-xs font-medium text-[#6b5b51]">{entries[0].qText}</p>
                      <ul className="mt-1.5 space-y-1.5">
                        {entries.map((entry) => (
                          <li key={entry.id} className="text-[#342923] leading-relaxed">
                            {completed.length > 1 && (
                              <span className="text-xs text-[#96723e] mr-1.5">{entry.label}:</span>
                            )}
                            {entry.value}
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
