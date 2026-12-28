import { Eye, History, RotateCcw, X } from 'lucide-react';
import { useState } from 'react';
import { QUESTION_TYPE_LABELS, type FormVersion } from '../types';
import { ConfirmModal } from './ConfirmModal';

interface VersionHistoryModuleProps {
  versions: FormVersion[];
  onRestoreVersion: (version: FormVersion) => void;
}

export function VersionHistoryModule({
  versions,
  onRestoreVersion,
}: VersionHistoryModuleProps) {
  const [inspecting, setInspecting] = useState<FormVersion | null>(null);
  const [restoreTarget, setRestoreTarget] = useState<FormVersion | null>(null);

  const sorted = [...versions].sort((a, b) => b.versionNumber - a.versionNumber);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-semibold text-[#342923]">Historial de versiones</h2>
        <p className="mt-1 text-sm text-[#6b5b51] max-w-2xl">
          Cada modificación en secciones o preguntas genera una versión trazable. Restaurar una
          versión anterior crea una nueva versión sin eliminar el historial ni alterar entrevistas
          pasadas.
        </p>
      </div>

      <div className="bg-white border border-[#e7ddd2] rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#f8f3ee] border-b border-[#e7ddd2] text-xs font-medium text-[#57483f]">
              <tr>
                <th className="px-5 py-3.5">Versión</th>
                <th className="px-5 py-3.5">Fecha</th>
                <th className="px-5 py-3.5">Descripción de los cambios</th>
                <th className="px-5 py-3.5 text-right">Secciones</th>
                <th className="px-5 py-3.5 text-right">Preguntas</th>
                <th className="px-5 py-3.5 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f2ebe3]">
              {sorted.map((v, idx) => {
                const activeSecCount = v.sections.filter((s) => s.active).length;
                const activeQCount = v.questions.filter((q) => q.active).length;
                const isLatest = idx === 0;
                return (
                  <tr key={v.id} className="hover:bg-[#fcf9f6] transition-colors">
                    <td className="px-5 py-4 font-mono text-xs text-[#342923] whitespace-nowrap tabular-nums">
                      v{v.versionNumber}
                      {isLatest && (
                        <span className="ml-2 font-sans text-[#96723e] font-medium">Actual</span>
                      )}
                    </td>
                    <td className="px-5 py-4 text-xs text-[#6b5b51] whitespace-nowrap tabular-nums">
                      {new Date(v.createdAt).toLocaleString('es-CO')}
                    </td>
                    <td className="px-5 py-4 text-sm text-[#342923] max-w-md">{v.description}</td>
                    <td className="px-5 py-4 text-right font-mono text-xs text-[#57483f] tabular-nums">
                      {activeSecCount}
                    </td>
                    <td className="px-5 py-4 text-right font-mono text-xs text-[#57483f] tabular-nums">
                      {activeQCount}
                    </td>
                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setInspecting(v)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#57483f] bg-[#f8f3ee] border border-[#e7ddd2] rounded-lg hover:bg-[#f2ebe3] transition-colors whitespace-nowrap shrink-0"
                        >
                          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                          Consultar
                        </button>
                        {!isLatest && (
                          <button
                            type="button"
                            onClick={() => setRestoreTarget(v)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#9f6369] bg-[#faf3f3] border border-[#e5c6c9] rounded-lg hover:bg-[#f3e4e5] transition-colors whitespace-nowrap shrink-0"
                          >
                            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                            Restaurar
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Inspect modal */}
      {inspecting && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#342923]/40 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-3xl max-h-[88vh] overflow-y-auto bg-white border border-[#e7ddd2] rounded-2xl shadow-xl p-6 sm:p-8">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#f2ebe3]">
              <div className="flex items-center gap-3">
                <History className="w-5 h-5 text-[#96723e]" aria-hidden="true" />
                <div>
                  <h3 className="text-2xl font-semibold text-[#342923]">
                    Consulta de versión v{inspecting.versionNumber}
                  </h3>
                  <p className="text-xs text-[#6b5b51] tabular-nums">
                    {new Date(inspecting.createdAt).toLocaleString('es-CO')} ·{' '}
                    {inspecting.description}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInspecting(null)}
                aria-label="Cerrar consulta"
                className="p-2 rounded-lg text-[#6b5b51] hover:bg-[#f2ebe3]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-5 space-y-5">
              {[...inspecting.sections]
                .filter((s) => s.active)
                .sort((a, b) => a.order - b.order)
                .map((sec, sIdx) => {
                  const qs = inspecting.questions
                    .filter((q) => q.active && q.sectionId === sec.id)
                    .sort((a, b) => a.order - b.order);
                  return (
                    <div key={sec.id} className="border-b border-[#f2ebe3] pb-4 last:border-b-0">
                      <h4 className="font-serif text-xl font-semibold text-[#342923]">
                        {sIdx + 1}. {sec.name}
                      </h4>
                      <ul className="mt-2 space-y-2">
                        {qs.map((q) => (
                          <li key={q.id} className="text-sm text-[#57483f] flex justify-between gap-4">
                            <span>
                              {q.text}
                              {q.required && <span className="text-[#9f6369] ml-1">*</span>}
                            </span>
                            <span className="text-xs text-[#6b5b51] whitespace-nowrap shrink-0">
                              {QUESTION_TYPE_LABELS[q.type]}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(restoreTarget)}
        title={`Restaurar versión v${restoreTarget?.versionNumber ?? ''}`}
        message="Esta acción creará una nueva versión con la configuración seleccionada sin borrar el historial actual ni modificar entrevistas registradas."
        confirmLabel="Confirmar restauración"
        cancelLabel="Cancelar"
        onCancel={() => setRestoreTarget(null)}
        onConfirm={() => {
          if (restoreTarget) onRestoreVersion(restoreTarget);
          setRestoreTarget(null);
        }}
      />
    </div>
  );
}
