import {
  ArrowDown,
  ArrowUp,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  CloudOff,
  Edit3,
  Eye,
  FolderPlus,
  GripVertical,
  History,
  LayoutList,
  Loader2,
  LogOut,
  Plus,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { lazy, Suspense, useMemo, useState, type DragEvent } from 'react';
import {
  QUESTION_TYPE_LABELS,
  type ABCProduct,
  type ABCThresholds,
  type AdminTab,
  type FormVersion,
  type Interview,
  type Question,
  type QuestionType,
  type Section,
  type SyncStatus,
} from '../types';
import { ConfirmModal } from './ConfirmModal';
import { FirebaseGuideModule } from './FirebaseGuideModule';
import { QuestionFormModal } from './QuestionFormModal';
import { DiagnosticAnalysisModule, ResponsesModule } from './ResponsesAndAnalysisModule';
import { VersionHistoryModule } from './VersionHistoryModule';

const ABCParetoModule = lazy(() =>
  import('./ABCParetoModule').then((m) => ({ default: m.ABCParetoModule }))
);

interface AdminModuleProps {
  adminEmail: string;
  sections: Section[];
  questions: Question[];
  versions: FormVersion[];
  interviews: Interview[];
  abcProducts: ABCProduct[];
  abcThresholds: ABCThresholds;
  syncStatus: SyncStatus;
  onSaveQuestion: (data: {
    id?: string;
    text: string;
    description: string;
    type: QuestionType;
    options: string[];
    sectionId: string;
    required: boolean;
    maxSelect?: number;
    followUpLabel?: string;
    allowUnknown?: boolean;
    scaleMinLabel?: string;
    scaleMaxLabel?: string;
  }) => void;
  onDeleteQuestion: (questionId: string) => void;
  onMoveQuestionOrder: (questionId: string, direction: 'up' | 'down') => void;
  onMoveQuestionToSection: (questionId: string, targetSectionId: string, targetOrder?: number) => void;
  onAddSection: (name: string, description: string) => void;
  onRenameSection: (sectionId: string, name: string) => void;
  onMoveSectionOrder: (sectionId: string, direction: 'up' | 'down') => void;
  onDeleteEmptySection: (sectionId: string) => void;
  onRestoreVersion: (version: FormVersion) => void;
  onDeleteInterview: (id: string) => void;
  onChangeABCProducts: (products: ABCProduct[]) => void;
  onChangeABCThresholds: (thresholds: ABCThresholds) => void;
  onOpenPreview: () => void;
  onSignOut: () => void;
}

const NAV_ITEMS: Array<{ id: AdminTab; label: string; icon: typeof LayoutList }> = [
  { id: 'editor', label: 'Editor de formulario', icon: LayoutList },
  { id: 'responses', label: 'Respuestas', icon: ClipboardList },
  { id: 'analysis', label: 'Análisis de planta', icon: TrendingUp },
  { id: 'abc', label: 'Metodología ABC', icon: BarChart3 },
  { id: 'versions', label: 'Historial de versiones', icon: History },
  { id: 'firebase', label: 'Conexión Firebase', icon: CloudOff },
];

export function AdminModule({
  adminEmail,
  sections,
  questions,
  versions,
  interviews,
  abcProducts,
  abcThresholds,
  syncStatus,
  onSaveQuestion,
  onDeleteQuestion,
  onMoveQuestionOrder,
  onMoveQuestionToSection,
  onAddSection,
  onRenameSection,
  onMoveSectionOrder,
  onDeleteEmptySection,
  onRestoreVersion,
  onDeleteInterview,
  onChangeABCProducts,
  onChangeABCThresholds,
  onOpenPreview,
  onSignOut,
}: AdminModuleProps) {
  const [tab, setTab] = useState<AdminTab>('editor');
  const [questionModalOpen, setQuestionModalOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [defaultSectionId, setDefaultSectionId] = useState<string | undefined>(undefined);
  const [deleteQuestionTarget, setDeleteQuestionTarget] = useState<Question | null>(null);
  const [deleteSectionTarget, setDeleteSectionTarget] = useState<Section | null>(null);
  const [newSectionOpen, setNewSectionOpen] = useState(false);
  const [newSectionName, setNewSectionName] = useState('');
  const [newSectionDesc, setNewSectionDesc] = useState('');
  const [editingSectionId, setEditingSectionId] = useState<string | null>(null);
  const [editingSectionName, setEditingSectionName] = useState('');
  const [draggedQuestionId, setDraggedQuestionId] = useState<string | null>(null);
  const [dragOverSectionId, setDragOverSectionId] = useState<string | null>(null);

  const activeSections = useMemo(
    () => [...sections].filter((s) => s.active).sort((a, b) => a.order - b.order),
    [sections]
  );

  const activeQuestions = useMemo(
    () => [...questions].filter((q) => q.active).sort((a, b) => a.order - b.order),
    [questions]
  );

  const latestVersion = versions[0]?.versionNumber ?? 1;

  const openAddQuestion = (secId?: string) => {
    setEditingQuestion(null);
    setDefaultSectionId(secId || activeSections[0]?.id);
    setQuestionModalOpen(true);
  };

  const openEditQuestion = (q: Question) => {
    setEditingQuestion(q);
    setDefaultSectionId(q.sectionId);
    setQuestionModalOpen(true);
  };

  const handleDragStart = (e: DragEvent, qId: string) => {
    setDraggedQuestionId(qId);
    e.dataTransfer.setData('text/plain', qId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDropOnQuestion = (e: DragEvent, targetQ: Question) => {
    e.preventDefault();
    e.stopPropagation();
    const qId = draggedQuestionId || e.dataTransfer.getData('text/plain');
    setDraggedQuestionId(null);
    setDragOverSectionId(null);
    if (!qId || qId === targetQ.id) return;
    onMoveQuestionToSection(qId, targetQ.sectionId, targetQ.order);
  };

  const handleDropOnSection = (e: DragEvent, sectionId: string) => {
    e.preventDefault();
    const qId = draggedQuestionId || e.dataTransfer.getData('text/plain');
    setDraggedQuestionId(null);
    setDragOverSectionId(null);
    if (!qId) return;
    onMoveQuestionToSection(qId, sectionId);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
      <div className="flex flex-col lg:flex-row gap-6 lg:gap-8">
        {/* Sidebar Navigation */}
        <aside className="lg:w-64 shrink-0 no-print">
          <div className="lg:sticky lg:top-24 space-y-5">
            <div className="pb-4 border-b border-[#e7ddd2]">
              <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#96723e]">
                Administrar formulario
              </p>
              <p className="mt-1 text-sm font-medium text-[#342923] truncate" title={adminEmail}>
                {adminEmail}
              </p>
              <p className="mt-0.5 text-xs text-[#6b5b51] tabular-nums">
                Versión v{latestVersion} · Modo local
              </p>
            </div>

            <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap shrink-0 text-left ${
                      active
                        ? 'bg-[#342923] text-white'
                        : 'text-[#57483f] hover:bg-[#f2ebe3] hover:text-[#342923]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="pt-4 border-t border-[#e7ddd2] space-y-2.5">
              {/* Save status indicator */}
              <div className="flex items-center gap-2 text-xs text-[#6b5b51] px-1">
                {syncStatus === 'saving' ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#96723e]" aria-hidden="true" />
                    <span>Guardando...</span>
                  </>
                ) : syncStatus === 'error' ? (
                  <span className="text-[#9f6369]">Error al guardar</span>
                ) : (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#96723e]" aria-hidden="true" />
                    <span>Cambios guardados</span>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={onSignOut}
                className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-medium text-[#57483f] bg-white border border-[#d8c8b8] rounded-xl hover:bg-[#f8f3ee] transition-colors whitespace-nowrap shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                Cerrar sesión
              </button>
            </div>
          </div>
        </aside>

        {/* Main Content Viewport */}
        <main className="flex-1 min-w-0 animate-soft-in">
          {/* TAB: EDITOR */}
          {tab === 'editor' && (
            <div className="space-y-6">
              <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
                <div>
                  <h1 className="text-3xl sm:text-4xl font-semibold text-[#342923]">
                    Editor de preguntas y secciones
                  </h1>
                  <p className="mt-1 text-sm text-[#6b5b51]">
                    Arrastra las preguntas para reordenarlas o moverlas entre secciones. Los cambios
                    se guardan automáticamente en este navegador.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={onOpenPreview}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium text-[#342923] bg-white border border-[#d8c8b8] rounded-xl hover:bg-[#f8f3ee] whitespace-nowrap shrink-0"
                  >
                    <Eye className="w-4 h-4 text-[#96723e]" aria-hidden="true" />
                    VISTA PREVIA
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewSectionOpen((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium text-[#342923] bg-[#f8f3ee] border border-[#d8c8b8] rounded-xl hover:bg-[#f2ebe3] whitespace-nowrap shrink-0"
                  >
                    <FolderPlus className="w-4 h-4 text-[#96723e]" aria-hidden="true" />
                    Nueva sección
                  </button>
                  <button
                    type="button"
                    onClick={() => openAddQuestion()}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium text-white bg-[#b87c82] hover:bg-[#9f6369] rounded-xl whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    + AGREGAR PREGUNTA
                  </button>
                </div>
              </div>

              {/* Add section inline panel */}
              {newSectionOpen && (
                <div className="bg-[#f8f3ee] border border-[#d8c8b8] rounded-2xl p-5 space-y-3 animate-soft-in">
                  <h3 className="text-xl font-semibold text-[#342923]">Crear nueva sección</h3>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={newSectionName}
                      onChange={(e) => setNewSectionName(e.target.value)}
                      placeholder="Nombre de la sección"
                      className="px-3.5 py-2.5 text-sm bg-white border border-[#d8c8b8] rounded-xl"
                    />
                    <input
                      type="text"
                      value={newSectionDesc}
                      onChange={(e) => setNewSectionDesc(e.target.value)}
                      placeholder="Descripción breve (opcional)"
                      className="px-3.5 py-2.5 text-sm bg-white border border-[#d8c8b8] rounded-xl"
                    />
                  </div>
                  <div className="flex items-center justify-end gap-2.5">
                    <button
                      type="button"
                      onClick={() => setNewSectionOpen(false)}
                      className="px-4 py-2 text-xs font-medium text-[#57483f] bg-white border border-[#d8c8b8] rounded-xl"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!newSectionName.trim()) return;
                        onAddSection(newSectionName.trim(), newSectionDesc.trim());
                        setNewSectionName('');
                        setNewSectionDesc('');
                        setNewSectionOpen(false);
                      }}
                      className="px-4 py-2 text-xs font-medium text-white bg-[#b87c82] hover:bg-[#9f6369] rounded-xl"
                    >
                      Crear sección
                    </button>
                  </div>
                </div>
              )}

              {/* Sections list */}
              <div className="space-y-6">
                {activeSections.map((sec, sIdx) => {
                  const secQs = activeQuestions
                    .filter((q) => q.sectionId === sec.id)
                    .sort((a, b) => a.order - b.order);
                  const isDragOver = dragOverSectionId === sec.id;

                  return (
                    <section
                      key={sec.id}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragOverSectionId(sec.id);
                      }}
                      onDragLeave={() => setDragOverSectionId(null)}
                      onDrop={(e) => handleDropOnSection(e, sec.id)}
                      className={`bg-white border rounded-2xl overflow-hidden transition-colors ${
                        isDragOver ? 'border-[#b87c82] ring-2 ring-[#f3e4e5]' : 'border-[#e7ddd2]'
                      }`}
                    >
                      {/* Section header */}
                      <div className="px-5 py-4 bg-[#f8f3ee] border-b border-[#e7ddd2] flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <span className="font-mono text-xs text-[#96723e] tabular-nums shrink-0">
                            0{sIdx + 1}
                          </span>
                          {editingSectionId === sec.id ? (
                            <div className="flex items-center gap-2 flex-1 max-w-md">
                              <input
                                type="text"
                                autoFocus
                                value={editingSectionName}
                                onChange={(e) => setEditingSectionName(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' && editingSectionName.trim()) {
                                    onRenameSection(sec.id, editingSectionName.trim());
                                    setEditingSectionId(null);
                                  }
                                }}
                                className="flex-1 px-3 py-1.5 text-sm bg-white border border-[#b87c82] rounded-lg"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  if (editingSectionName.trim()) {
                                    onRenameSection(sec.id, editingSectionName.trim());
                                  }
                                  setEditingSectionId(null);
                                }}
                                className="px-2.5 py-1.5 text-xs font-medium text-white bg-[#b87c82] rounded-lg"
                              >
                                Guardar
                              </button>
                            </div>
                          ) : (
                            <div className="min-w-0">
                              <h2 className="text-xl sm:text-2xl font-semibold text-[#342923] truncate">
                                {sec.name}
                              </h2>
                              <p className="text-xs text-[#6b5b51] tabular-nums">
                                {secQs.length} {secQs.length === 1 ? 'pregunta' : 'preguntas'}
                              </p>
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => openAddQuestion(sec.id)}
                            title="Agregar pregunta a esta sección"
                            className="p-2 text-[#57483f] hover:text-[#342923] hover:bg-white rounded-lg transition-colors"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingSectionId(sec.id);
                              setEditingSectionName(sec.name);
                            }}
                            title="Renombrar sección"
                            className="p-2 text-[#57483f] hover:text-[#342923] hover:bg-white rounded-lg transition-colors"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            disabled={sIdx === 0}
                            onClick={() => onMoveSectionOrder(sec.id, 'up')}
                            title="Subir sección"
                            className="p-2 text-[#57483f] hover:text-[#342923] hover:bg-white rounded-lg disabled:opacity-30"
                          >
                            <ArrowUp className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            disabled={sIdx === activeSections.length - 1}
                            onClick={() => onMoveSectionOrder(sec.id, 'down')}
                            title="Bajar sección"
                            className="p-2 text-[#57483f] hover:text-[#342923] hover:bg-white rounded-lg disabled:opacity-30"
                          >
                            <ArrowDown className="w-4 h-4" />
                          </button>
                          {secQs.length === 0 && (
                            <button
                              type="button"
                              onClick={() => setDeleteSectionTarget(sec)}
                              title="Eliminar sección vacía"
                              className="p-2 text-[#9f6369] hover:bg-[#faf3f3] rounded-lg"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Questions inside section */}
                      {secQs.length === 0 ? (
                        <div className="px-5 py-8 text-center text-xs text-[#6b5b51]">
                          Sección vacía. Arrastra una pregunta aquí o pulsa «+» para agregar una.
                        </div>
                      ) : (
                        <ul className="divide-y divide-[#f2ebe3]">
                          {secQs.map((q, qIdx) => (
                            <li
                              key={q.id}
                              draggable
                              onDragStart={(e) => handleDragStart(e, q.id)}
                              onDragOver={(e) => e.preventDefault()}
                              onDrop={(e) => handleDropOnQuestion(e, q)}
                              className="px-4 sm:px-5 py-3.5 hover:bg-[#fcf9f6] flex flex-col sm:flex-row sm:items-center gap-3 transition-colors"
                            >
                              <div className="flex items-start gap-2.5 flex-1 min-w-0">
                                <span
                                  className="mt-0.5 text-[#c9bcb0] cursor-grab active:cursor-grabbing shrink-0"
                                  title="Arrastrar para reordenar"
                                >
                                  <GripVertical className="w-4 h-4" aria-hidden="true" />
                                </span>
                                <div className="min-w-0 flex-1">
                                  <p className="text-sm font-medium text-[#342923] leading-snug">
                                    {q.text}
                                    {q.required && (
                                      <span className="text-[#9f6369] ml-1" title="Obligatoria">
                                        *
                                      </span>
                                    )}
                                  </p>
                                  <p className="mt-1 text-xs text-[#6b5b51]">
                                    {QUESTION_TYPE_LABELS[q.type]}
                                    <span className="mx-1.5 text-[#d8c8b8]">·</span>
                                    {q.required ? 'Obligatoria' : 'Opcional'}
                                    {q.options.length > 0 && (
                                      <>
                                        <span className="mx-1.5 text-[#d8c8b8]">·</span>
                                        {q.options.length} opciones
                                      </>
                                    )}
                                    {q.maxSelect && (
                                      <>
                                        <span className="mx-1.5 text-[#d8c8b8]">·</span>
                                        Máx. {q.maxSelect}
                                      </>
                                    )}
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center gap-1 self-end sm:self-center shrink-0">
                                <select
                                  aria-label="Mover a otra sección"
                                  value={q.sectionId}
                                  onChange={(e) => onMoveQuestionToSection(q.id, e.target.value)}
                                  className="hidden xl:block max-w-[150px] px-2 py-1 text-[11px] bg-[#fcf9f6] border border-[#e7ddd2] rounded-lg text-[#57483f] truncate mr-1"
                                >
                                  {activeSections.map((targetSec) => (
                                    <option key={targetSec.id} value={targetSec.id}>
                                      {targetSec.name}
                                    </option>
                                  ))}
                                </select>
                                <button
                                  type="button"
                                  disabled={qIdx === 0}
                                  onClick={() => onMoveQuestionOrder(q.id, 'up')}
                                  title="Subir pregunta"
                                  className="p-1.5 text-[#57483f] hover:text-[#342923] hover:bg-[#f2ebe3] rounded-lg disabled:opacity-30"
                                >
                                  <ArrowUp className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={qIdx === secQs.length - 1}
                                  onClick={() => onMoveQuestionOrder(q.id, 'down')}
                                  title="Bajar pregunta"
                                  className="p-1.5 text-[#57483f] hover:text-[#342923] hover:bg-[#f2ebe3] rounded-lg disabled:opacity-30"
                                >
                                  <ArrowDown className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openEditQuestion(q)}
                                  title="Editar pregunta"
                                  className="p-1.5 text-[#57483f] hover:text-[#342923] hover:bg-[#f2ebe3] rounded-lg"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeleteQuestionTarget(q)}
                                  title="Eliminar pregunta"
                                  className="p-1.5 text-[#9f6369] hover:bg-[#faf3f3] rounded-lg"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </section>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'responses' && (
            <ResponsesModule
              interviews={interviews}
              onDeleteInterview={onDeleteInterview}
            />
          )}

          {tab === 'analysis' && (
            <DiagnosticAnalysisModule interviews={interviews} />
          )}

          {tab === 'abc' && (
            <Suspense
              fallback={
                <div className="bg-white border border-[#e7ddd2] rounded-2xl p-12 text-center text-sm text-[#6b5b51]">
                  Cargando módulo ABC y gráfico de Pareto...
                </div>
              }
            >
              <ABCParetoModule
                products={abcProducts}
                thresholds={abcThresholds}
                onChangeProducts={onChangeABCProducts}
                onChangeThresholds={onChangeABCThresholds}
              />
            </Suspense>
          )}

          {tab === 'versions' && (
            <VersionHistoryModule
              versions={versions}
              onRestoreVersion={onRestoreVersion}
            />
          )}

          {tab === 'firebase' && <FirebaseGuideModule />}
        </main>
      </div>

      {/* Add/Edit Question Modal */}
      <QuestionFormModal
        open={questionModalOpen}
        sections={activeSections}
        editingQuestion={editingQuestion}
        defaultSectionId={defaultSectionId}
        onClose={() => setQuestionModalOpen(false)}
        onSave={(data) => {
          onSaveQuestion(data);
          setQuestionModalOpen(false);
        }}
      />

      {/* Exact required custom delete confirmation modal */}
      <ConfirmModal
        open={Boolean(deleteQuestionTarget)}
        title="Confirmar eliminación"
        message="¿Estás segura de que deseas eliminar esta pregunta?"
        confirmLabel="Confirmar eliminación"
        cancelLabel="Cancelar"
        destructive
        onCancel={() => setDeleteQuestionTarget(null)}
        onConfirm={() => {
          if (deleteQuestionTarget) onDeleteQuestion(deleteQuestionTarget.id);
          setDeleteQuestionTarget(null);
        }}
      />

      {/* Delete empty section modal */}
      <ConfirmModal
        open={Boolean(deleteSectionTarget)}
        title="Eliminar sección vacía"
        message={`¿Estás segura de que deseas eliminar la sección «${deleteSectionTarget?.name ?? ''}»?`}
        confirmLabel="Confirmar eliminación"
        cancelLabel="Cancelar"
        destructive
        onCancel={() => setDeleteSectionTarget(null)}
        onConfirm={() => {
          if (deleteSectionTarget) onDeleteEmptySection(deleteSectionTarget.id);
          setDeleteSectionTarget(null);
        }}
      />
    </div>
  );
}
