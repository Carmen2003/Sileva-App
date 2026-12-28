import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  Paperclip,
  Printer,
  RotateCcw,
  Save,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useState, type ChangeEvent } from 'react';
import type {
  AttachmentMeta,
  Interview,
  InterviewAnswer,
  Question,
  Section,
} from '../types';

interface InterviewModuleProps {
  sections: Section[];
  questions: Question[];
  versionNumber: number;
  versionId: string;
  initialDraft: Interview | null;
  previewMode?: boolean;
  onSaveDraft: (draft: Interview) => void;
  onSubmitInterview: (completed: Interview) => void;
  onExit: () => void;
}

export function InterviewModule({
  sections,
  questions,
  versionNumber,
  versionId,
  initialDraft,
  previewMode = false,
  onSaveDraft,
  onSubmitInterview,
  onExit,
}: InterviewModuleProps) {
  const activeSections = useMemo(() => {
    const source = !previewMode && initialDraft ? initialDraft.snapshotSections : sections;
    return [...source].filter((s) => s.active).sort((a, b) => a.order - b.order);
  }, [sections, initialDraft, previewMode]);

  const activeQuestions = useMemo(() => {
    const source = !previewMode && initialDraft ? initialDraft.snapshotQuestions : questions;
    return [...source].filter((q) => q.active).sort((a, b) => a.order - b.order);
  }, [questions, initialDraft, previewMode]);

  const [interviewId] = useState<string>(
    () => initialDraft?.id || `ent-${Date.now()}`
  );
  const [createdAt] = useState<string>(
    () => initialDraft?.createdAt || new Date().toISOString()
  );
  const [step, setStep] = useState<'intro' | 'section' | 'review' | 'done'>(
    initialDraft ? 'section' : 'intro'
  );
  const [sectionIndex, setSectionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, InterviewAnswer>>(
    () => initialDraft?.answers || {}
  );
  const [attachments, setAttachments] = useState<AttachmentMeta[]>(
    () => initialDraft?.attachments || []
  );
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const [saveNotice, setSaveNotice] = useState<string>('');
  const [lastCompleted, setLastCompleted] = useState<Interview | null>(null);

  const currentSection = activeSections[sectionIndex] || activeSections[0];
  const currentQuestions = useMemo(
    () =>
      currentSection
        ? activeQuestions
            .filter((q) => q.sectionId === currentSection.id)
            .sort((a, b) => a.order - b.order)
        : [],
    [activeQuestions, currentSection]
  );

  const isAnswered = (q: Question): boolean => {
    const ans = answers[q.id];
    if (!ans) return false;
    if (q.allowUnknown && ans.unknown) return true;
    if (Array.isArray(ans.value)) return ans.value.length > 0;
    if (ans.value === null || ans.value === undefined) return false;
    return String(ans.value).trim().length > 0;
  };

  const answeredCount = activeQuestions.filter(isAnswered).length;
  const progressPercent =
    activeQuestions.length > 0
      ? Math.round((answeredCount / activeQuestions.length) * 100)
      : 0;

  useEffect(() => {
    if (!saveNotice) return;
    const t = window.setTimeout(() => setSaveNotice(''), 3200);
    return () => window.clearTimeout(t);
  }, [saveNotice]);

  const updateAnswer = (qId: string, patch: Partial<InterviewAnswer>) => {
    setAnswers((prev) => {
      const current = prev[qId] || { value: null };
      return {
        ...prev,
        [qId]: { ...current, ...patch },
      };
    });
    if (validationErrors[qId]) {
      setValidationErrors((prev) => {
        const next = { ...prev };
        delete next[qId];
        return next;
      });
    }
  };

  const toggleMultiOption = (q: Question, option: string) => {
    const current = Array.isArray(answers[q.id]?.value)
      ? ([...(answers[q.id].value as string[])] as string[])
      : [];
    const exists = current.includes(option);
    if (exists) {
      updateAnswer(q.id, { value: current.filter((item) => item !== option) });
      return;
    }
    if (q.maxSelect && current.length >= q.maxSelect) {
      setValidationErrors((prev) => ({
        ...prev,
        [q.id]: `Puedes seleccionar máximo ${q.maxSelect} opciones.`,
      }));
      return;
    }
    updateAnswer(q.id, { value: [...current, option] });
  };

  const buildSnapshot = (status: 'in_progress' | 'completed'): Interview => {
    const nameQ = activeQuestions.find((q) => q.id === 'q-01') || activeQuestions[0];
    const rawName = nameQ ? answers[nameQ.id]?.value : '';
    const respondentName = typeof rawName === 'string' && rawName.trim() ? rawName.trim() : undefined;

    return {
      id: interviewId,
      createdAt,
      updatedAt: new Date().toISOString(),
      submittedAt: status === 'completed' ? new Date().toISOString() : undefined,
      status,
      respondentName,
      versionNumber: initialDraft && !previewMode ? initialDraft.versionNumber : versionNumber,
      versionId: initialDraft && !previewMode ? initialDraft.versionId : versionId,
      snapshotSections: JSON.parse(JSON.stringify(activeSections)) as Section[],
      snapshotQuestions: JSON.parse(JSON.stringify(activeQuestions)) as Question[],
      answers,
      attachments,
    };
  };

  const handleSaveProgress = () => {
    if (previewMode) {
      setSaveNotice('Modo vista previa: no se guardan respuestas reales.');
      return;
    }
    onSaveDraft(buildSnapshot('in_progress'));
    setSaveNotice('Progreso guardado en este navegador.');
  };

  const validateSectionQuestions = (targetQuestions: Question[]): boolean => {
    if (previewMode) return true;
    const errs: Record<string, string> = {};
    targetQuestions.forEach((q) => {
      if (q.required && !isAnswered(q)) {
        errs[q.id] = 'Esta pregunta es obligatoria.';
      }
      if (q.maxSelect && Array.isArray(answers[q.id]?.value)) {
        const len = (answers[q.id].value as string[]).length;
        if (len > q.maxSelect) {
          errs[q.id] = `Selecciona máximo ${q.maxSelect} opciones.`;
        }
      }
    });
    setValidationErrors(errs);
    if (Object.keys(errs).length > 0) {
      const firstId = Object.keys(errs)[0];
      const el = document.getElementById(`question-card-${firstId}`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return false;
    }
    return true;
  };

  const handleNext = () => {
    if (!validateSectionQuestions(currentQuestions)) return;
    if (!previewMode) {
      onSaveDraft(buildSnapshot('in_progress'));
    }
    if (sectionIndex < activeSections.length - 1) {
      setSectionIndex((i) => i + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      setStep('review');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handlePrev = () => {
    if (step === 'review') {
      setStep('section');
      setSectionIndex(activeSections.length - 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (sectionIndex > 0) {
      setSectionIndex((i) => i - 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      setStep('intro');
    }
  };

  const handleFinish = () => {
    if (previewMode) {
      setSaveNotice('Vista previa completada. Ninguna respuesta fue registrada.');
      return;
    }
    const missingRequired = activeQuestions.filter((q) => q.required && !isAnswered(q));
    if (missingRequired.length > 0) {
      const firstMissing = missingRequired[0];
      const secIdx = activeSections.findIndex((s) => s.id === firstMissing.sectionId);
      if (secIdx >= 0) {
        setSectionIndex(secIdx);
        setStep('section');
        setValidationErrors({ [firstMissing.id]: 'Completa esta pregunta obligatoria antes de finalizar.' });
        window.setTimeout(() => {
          document
            .getElementById(`question-card-${firstMissing.id}`)
            ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 120);
      }
      return;
    }

    const completed = buildSnapshot('completed');
    onSubmitInterview(completed);
    setLastCompleted(completed);
    setStep('done');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFilePick = (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const added: AttachmentMeta[] = Array.from(files).map((file, idx) => ({
      id: `att-${Date.now()}-${idx}`,
      name: file.name,
      size: file.size,
      type: file.type || 'archivo',
      addedAt: new Date().toISOString(),
    }));
    setAttachments((prev) => [...prev, ...added]);
    e.target.value = '';
  };

  const formatAnswerText = (q: Question): string => {
    const ans = answers[q.id];
    if (!ans) return 'Sin responder';
    if (q.allowUnknown && ans.unknown) return q.unknownLabel || 'No conoce el dato';
    const base = Array.isArray(ans.value)
      ? ans.value.length > 0
        ? ans.value.join(', ')
        : 'Sin responder'
      : ans.value !== null && ans.value !== undefined && String(ans.value).trim() !== ''
      ? String(ans.value)
      : 'Sin responder';
    return base;
  };

  const showFollowUp = (q: Question): boolean => {
    if (!q.followUpLabel) return false;
    if (!q.followUpTriggers || q.followUpTriggers.length === 0) return true;
    const val = answers[q.id]?.value;
    if (typeof val === 'string') return q.followUpTriggers.includes(val);
    if (Array.isArray(val)) return val.some((v) => q.followUpTriggers?.includes(v));
    return false;
  };

  if (activeSections.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <h2 className="text-3xl font-semibold text-[#342923]">No hay secciones activas</h2>
        <p className="mt-2 text-sm text-[#6b5b51]">
          Agrega al menos una sección y una pregunta desde el panel de administración.
        </p>
        <button
          type="button"
          onClick={onExit}
          className="mt-6 px-5 py-2.5 text-sm font-medium text-white bg-[#b87c82] rounded-xl hover:bg-[#9f6369]"
        >
          Volver
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 animate-soft-in">
      {previewMode && (
        <div className="mb-6 px-4 py-3 rounded-xl bg-[#faf5ec] border border-[#d5be95] flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
          <div className="flex items-center gap-2.5 text-sm text-[#57483f]">
            <Eye className="w-4 h-4 text-[#96723e] shrink-0" aria-hidden="true" />
            <span>
              <strong className="text-[#342923]">Modo vista previa:</strong> así verá la
              entrevistada el formulario. Las respuestas no se guardarán.
            </span>
          </div>
          <button
            type="button"
            onClick={onExit}
            className="text-xs font-medium text-[#96723e] hover:text-[#342923] underline underline-offset-4 whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            Salir de vista previa
          </button>
        </div>
      )}

      {/* Progress Header (hidden on done screen) */}
      {step !== 'done' && (
        <div className="mb-8 no-print">
          <div className="flex items-center justify-between gap-4 mb-2.5">
            <button
              type="button"
              onClick={onExit}
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-[#6b5b51] hover:text-[#342923] transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              {previewMode ? 'Volver al editor' : 'Inicio'}
            </button>
            <div className="text-xs text-[#6b5b51] tabular-nums">
              {answeredCount} de {activeQuestions.length} respondidas ·{' '}
              <span className="font-semibold text-[#342923]">{progressPercent}%</span>
            </div>
          </div>
          <div className="h-2 w-full bg-[#f2ebe3] rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#c99297] to-[#b28c54] transition-all duration-300 rounded-full"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          {step !== 'intro' && (
            <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
              {activeSections.map((sec, idx) => {
                const secQs = activeQuestions.filter((q) => q.sectionId === sec.id);
                const secDone = secQs.length > 0 && secQs.every(isAnswered);
                const isActive = step === 'section' && idx === sectionIndex;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => {
                      setSectionIndex(idx);
                      setStep('section');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border whitespace-nowrap shrink-0 transition-colors ${
                      isActive
                        ? 'bg-[#342923] text-white border-[#342923]'
                        : secDone
                        ? 'bg-[#faf5ec] text-[#57483f] border-[#d5be95] hover:border-[#b28c54]'
                        : 'bg-white text-[#6b5b51] border-[#e7ddd2] hover:border-[#c99297]'
                    }`}
                  >
                    <span className="tabular-nums">{idx + 1}</span>
                    {secDone && <Check className="w-3 h-3" aria-hidden="true" />}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setStep('review')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border whitespace-nowrap shrink-0 transition-colors ${
                  step === 'review'
                    ? 'bg-[#342923] text-white border-[#342923]'
                    : 'bg-white text-[#6b5b51] border-[#e7ddd2] hover:border-[#c99297]'
                }`}
              >
                Revisión
              </button>
            </div>
          )}
        </div>
      )}

      {/* Save notice toast */}
      {saveNotice && (
        <div className="mb-5 px-4 py-2.5 rounded-xl bg-white border border-[#d5be95] text-sm text-[#342923] flex items-center gap-2 shadow-sm animate-soft-in no-print">
          <CheckCircle2 className="w-4 h-4 text-[#96723e] shrink-0" aria-hidden="true" />
          <span>{saveNotice}</span>
        </div>
      )}

      {/* STEP: INTRO */}
      {step === 'intro' && (
        <div className="bg-white border border-[#e7ddd2] rounded-2xl p-7 sm:p-10 shadow-sm">
          <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#96723e]">
            Entrevista a la propietaria · Versión v{versionNumber}
          </p>
          <h1 className="mt-3 text-4xl sm:text-5xl font-semibold text-[#342923] leading-tight">
            Diagnóstico de distribución en planta
          </h1>
          <p className="mt-4 text-[15px] text-[#57483f] leading-relaxed max-w-2xl">
            Esta entrevista está dividida en {activeSections.length} secciones y recopila
            información clave sobre el espacio físico, la atención al cliente, el flujo de
            mercancía y las categorías de mayor movimiento en SILEVA STORE. Puedes guardar tu
            progreso en cualquier momento.
          </p>

          <div className="mt-8 divide-y divide-[#f2ebe3] border-y border-[#e7ddd2]">
            {activeSections.map((sec, idx) => {
              const count = activeQuestions.filter((q) => q.sectionId === sec.id).length;
              return (
                <div key={sec.id} className="py-3.5 flex items-baseline justify-between gap-4">
                  <div>
                    <span className="font-mono text-xs text-[#96723e] mr-2.5 tabular-nums">
                      0{idx + 1}.
                    </span>
                    <span className="text-sm font-medium text-[#342923]">{sec.name}</span>
                  </div>
                  <span className="text-xs text-[#6b5b51] whitespace-nowrap shrink-0 tabular-nums">
                    {count} {count === 1 ? 'pregunta' : 'preguntas'}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
            <p className="text-xs text-[#6b5b51]">
              Los campos marcados con asterisco (*) son obligatorios.
            </p>
            <button
              type="button"
              onClick={() => {
                setStep('section');
                setSectionIndex(0);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="inline-flex items-center gap-2 px-7 py-3.5 text-sm font-medium text-white bg-[#b87c82] hover:bg-[#9f6369] rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              Comenzar
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* STEP: SECTION */}
      {step === 'section' && currentSection && (
        <div className="space-y-6">
          <header className="bg-white border border-[#e7ddd2] rounded-2xl p-6 sm:p-8 shadow-sm">
            <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#96723e] tabular-nums">
              Sección {sectionIndex + 1} de {activeSections.length}
            </p>
            <h2 className="mt-2 text-3xl sm:text-4xl font-semibold text-[#342923] leading-tight">
              {currentSection.name}
            </h2>
            {currentSection.description && (
              <p className="mt-2 text-sm text-[#6b5b51] leading-relaxed max-w-2xl">
                {currentSection.description}
              </p>
            )}
          </header>

          {currentQuestions.length === 0 ? (
            <div className="bg-white border border-[#e7ddd2] rounded-2xl p-8 text-center text-sm text-[#6b5b51]">
              Esta sección aún no tiene preguntas activas.
            </div>
          ) : (
            <div className="space-y-5">
              {currentQuestions.map((q) => {
                const ans = answers[q.id] || { value: null };
                const err = validationErrors[q.id];
                const globalIndex = activeQuestions.findIndex((item) => item.id === q.id) + 1;

                return (
                  <article
                    key={q.id}
                    id={`question-card-${q.id}`}
                    className={`bg-white border rounded-2xl p-6 sm:p-7 transition-colors ${
                      err ? 'border-[#b87c82] bg-[#faf3f3]/30' : 'border-[#e7ddd2]'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <span className="font-mono text-xs text-[#96723e] mt-1 tabular-nums shrink-0">
                        {globalIndex < 10 ? `0${globalIndex}` : globalIndex}
                      </span>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-sans text-[15px] sm:text-base font-medium text-[#342923] leading-relaxed">
                          {q.text}
                          {q.required && (
                            <span className="text-[#9f6369] ml-1" title="Obligatoria">
                              *
                            </span>
                          )}
                        </h3>
                        {q.description && (
                          <p className="mt-1.5 text-xs sm:text-sm text-[#6b5b51] leading-relaxed">
                            {q.description}
                          </p>
                        )}

                        <div className="mt-4">
                          {/* SHORT TEXT */}
                          {q.type === 'short_text' && (
                            <input
                              type="text"
                              value={typeof ans.value === 'string' ? ans.value : ''}
                              onChange={(e) => updateAnswer(q.id, { value: e.target.value })}
                              placeholder="Escribe tu respuesta aquí"
                              className="w-full px-4 py-3 text-sm bg-[#fcf9f6] border border-[#d8c8b8] rounded-xl text-[#342923] placeholder:text-[#9c8d82] focus:border-[#b87c82] focus:bg-white focus:outline-none transition-colors"
                            />
                          )}

                          {/* LONG TEXT */}
                          {q.type === 'long_text' && (
                            <textarea
                              rows={4}
                              value={typeof ans.value === 'string' ? ans.value : ''}
                              onChange={(e) => updateAnswer(q.id, { value: e.target.value })}
                              placeholder="Describe con el mayor detalle que consideres útil..."
                              className="w-full px-4 py-3 text-sm bg-[#fcf9f6] border border-[#d8c8b8] rounded-xl text-[#342923] placeholder:text-[#9c8d82] focus:border-[#b87c82] focus:bg-white focus:outline-none transition-colors resize-y"
                            />
                          )}

                          {/* NUMBER */}
                          {q.type === 'number' && (
                            <div className="space-y-3">
                              <input
                                type="number"
                                min={0}
                                step="any"
                                disabled={Boolean(q.allowUnknown && ans.unknown)}
                                value={
                                  ans.unknown
                                    ? ''
                                    : ans.value !== null && ans.value !== undefined
                                    ? String(ans.value)
                                    : ''
                                }
                                onChange={(e) =>
                                  updateAnswer(q.id, {
                                    value: e.target.value === '' ? null : Number(e.target.value),
                                    unknown: false,
                                  })
                                }
                                placeholder="Ingresa un valor numérico"
                                className="w-full sm:max-w-xs px-4 py-3 text-sm bg-[#fcf9f6] border border-[#d8c8b8] rounded-xl text-[#342923] tabular-nums disabled:opacity-50 placeholder:text-[#9c8d82] focus:border-[#b87c82] focus:bg-white focus:outline-none transition-colors"
                              />
                              {q.allowUnknown && (
                                <label className="inline-flex items-center gap-2.5 text-sm text-[#57483f] cursor-pointer select-none">
                                  <input
                                    type="checkbox"
                                    checked={Boolean(ans.unknown)}
                                    onChange={(e) =>
                                      updateAnswer(q.id, {
                                        unknown: e.target.checked,
                                        value: e.target.checked ? null : ans.value,
                                      })
                                    }
                                    className="w-4 h-4 rounded accent-[#b87c82]"
                                  />
                                  {q.unknownLabel || 'No conoce el dato'}
                                </label>
                              )}
                            </div>
                          )}

                          {/* DATE */}
                          {q.type === 'date' && (
                            <input
                              type="date"
                              value={typeof ans.value === 'string' ? ans.value : ''}
                              onChange={(e) => updateAnswer(q.id, { value: e.target.value })}
                              className="w-full sm:max-w-xs px-4 py-3 text-sm bg-[#fcf9f6] border border-[#d8c8b8] rounded-xl text-[#342923] tabular-nums focus:border-[#b87c82] focus:bg-white focus:outline-none transition-colors"
                            />
                          )}

                          {/* DROPDOWN */}
                          {q.type === 'dropdown' && (
                            <select
                              value={typeof ans.value === 'string' ? ans.value : ''}
                              onChange={(e) => updateAnswer(q.id, { value: e.target.value })}
                              className="w-full sm:max-w-md px-4 py-3 text-sm bg-[#fcf9f6] border border-[#d8c8b8] rounded-xl text-[#342923] focus:border-[#b87c82] focus:bg-white focus:outline-none transition-colors"
                            >
                              <option value="">Selecciona una opción</option>
                              {q.options.map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                          )}

                          {/* SINGLE CHOICE & YES/NO */}
                          {(q.type === 'single_choice' || q.type === 'yes_no') && (
                            <div className="grid sm:grid-cols-2 gap-2.5">
                              {(q.type === 'yes_no' && q.options.length === 0
                                ? ['Sí', 'No']
                                : q.options
                              ).map((opt) => {
                                const selected = ans.value === opt;
                                return (
                                  <button
                                    key={opt}
                                    type="button"
                                    onClick={() => updateAnswer(q.id, { value: opt })}
                                    className={`min-h-[44px] text-left px-4 py-2.5 rounded-xl border text-sm transition-colors flex items-center gap-3 ${
                                      selected
                                        ? 'bg-[#faf3f3] border-[#b87c82] text-[#342923] font-medium'
                                        : 'bg-[#fcf9f6] border-[#e7ddd2] text-[#57483f] hover:border-[#d8c8b8] hover:bg-white'
                                    }`}
                                  >
                                    <span
                                      className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                                        selected
                                          ? 'border-[#b87c82] bg-[#b87c82]'
                                          : 'border-[#c9bcb0] bg-white'
                                      }`}
                                      aria-hidden="true"
                                    >
                                      {selected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                                    </span>
                                    <span>{opt}</span>
                                  </button>
                                );
                              })}
                            </div>
                          )}

                          {/* MULTIPLE CHOICE */}
                          {q.type === 'multiple_choice' && (
                            <div className="space-y-2.5">
                              {q.maxSelect && (
                                <p className="text-xs text-[#96723e] tabular-nums">
                                  Seleccionadas:{' '}
                                  {Array.isArray(ans.value) ? ans.value.length : 0} / {q.maxSelect}{' '}
                                  máximo
                                </p>
                              )}
                              <div className="grid sm:grid-cols-2 gap-2.5">
                                {q.options.map((opt) => {
                                  const selected =
                                    Array.isArray(ans.value) && ans.value.includes(opt);
                                  return (
                                    <button
                                      key={opt}
                                      type="button"
                                      onClick={() => toggleMultiOption(q, opt)}
                                      className={`min-h-[44px] text-left px-4 py-2.5 rounded-xl border text-sm transition-colors flex items-center gap-3 ${
                                        selected
                                          ? 'bg-[#faf3f3] border-[#b87c82] text-[#342923] font-medium'
                                          : 'bg-[#fcf9f6] border-[#e7ddd2] text-[#57483f] hover:border-[#d8c8b8] hover:bg-white'
                                      }`}
                                    >
                                      <span
                                        className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                                          selected
                                            ? 'border-[#b87c82] bg-[#b87c82] text-white'
                                            : 'border-[#c9bcb0] bg-white'
                                        }`}
                                        aria-hidden="true"
                                      >
                                        {selected && <Check className="w-3 h-3" />}
                                      </span>
                                      <span>{opt}</span>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {/* SCALE 1-5 */}
                          {q.type === 'scale_1_5' && (
                            <div className="space-y-2.5">
                              <div className="grid grid-cols-5 gap-2 sm:gap-3 max-w-md">
                                {[1, 2, 3, 4, 5].map((n) => {
                                  const selected = Number(ans.value) === n;
                                  return (
                                    <button
                                      key={n}
                                      type="button"
                                      onClick={() => updateAnswer(q.id, { value: n })}
                                      className={`h-12 rounded-xl border text-base font-medium tabular-nums transition-colors ${
                                        selected
                                          ? 'bg-[#b87c82] border-[#b87c82] text-white shadow-sm'
                                          : 'bg-[#fcf9f6] border-[#e7ddd2] text-[#342923] hover:border-[#b87c82]'
                                      }`}
                                    >
                                      {n}
                                    </button>
                                  );
                                })}
                              </div>
                              <div className="flex justify-between max-w-md text-xs text-[#6b5b51]">
                                <span>1 = {q.scaleMinLabel || 'Muy bajo'}</span>
                                <span>5 = {q.scaleMaxLabel || 'Muy alto'}</span>
                              </div>
                            </div>
                          )}

                          {/* FOLLOW-UP TEXT */}
                          {showFollowUp(q) && q.followUpLabel && (
                            <div className="mt-4 pt-3 border-t border-[#f2ebe3]">
                              <label
                                htmlFor={`followup-${q.id}`}
                                className="block text-xs font-medium text-[#6b5b51] mb-1.5"
                              >
                                {q.followUpLabel}
                              </label>
                              <textarea
                                id={`followup-${q.id}`}
                                rows={2}
                                value={ans.followUp || ''}
                                onChange={(e) => updateAnswer(q.id, { followUp: e.target.value })}
                                placeholder="Escribe una breve explicación (opcional)"
                                className="w-full px-3.5 py-2.5 text-sm bg-[#fcf9f6] border border-[#e7ddd2] rounded-xl text-[#342923] placeholder:text-[#9c8d82] focus:border-[#b87c82] focus:bg-white focus:outline-none transition-colors resize-y"
                              />
                            </div>
                          )}
                        </div>

                        {err && <p className="mt-2.5 text-xs font-medium text-[#9f6369]">{err}</p>}
                      </div>
                    </div>
                  </article>
                );
              })}

              {/* Section 6: optional attachment references */}
              {sectionIndex === activeSections.length - 1 && (
                <article className="bg-[#f8f3ee] border border-[#e7ddd2] rounded-2xl p-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h3 className="font-sans text-sm font-semibold text-[#342923]">
                        Referencia de plano, croquis o fotografías (opcional)
                      </h3>
                      <p className="mt-1 text-xs text-[#6b5b51] max-w-lg leading-relaxed">
                        Registra aquí los nombres de los archivos que deseas asociar al diagnóstico.
                        Para subir los archivos a la nube se requiere conectar Firebase Storage.
                      </p>
                    </div>
                    <label className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-[#342923] bg-white border border-[#d8c8b8] rounded-xl hover:bg-[#fcf9f6] cursor-pointer whitespace-nowrap shrink-0 transition-colors">
                      <Paperclip className="w-3.5 h-3.5 text-[#96723e]" aria-hidden="true" />
                      Adjuntar referencia
                      <input
                        type="file"
                        multiple
                        accept="image/*,.pdf"
                        onChange={handleFilePick}
                        className="sr-only"
                      />
                    </label>
                  </div>

                  {attachments.length > 0 && (
                    <ul className="mt-4 divide-y divide-[#e7ddd2] bg-white rounded-xl border border-[#e7ddd2]">
                      {attachments.map((att) => (
                        <li
                          key={att.id}
                          className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs"
                        >
                          <span className="text-[#342923] truncate">{att.name}</span>
                          <div className="flex items-center gap-3 shrink-0">
                            <span className="text-[#6b5b51] tabular-nums">
                              {(att.size / 1024).toFixed(0)} KB
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setAttachments((prev) => prev.filter((item) => item.id !== att.id))
                              }
                              aria-label={`Quitar ${att.name}`}
                              className="text-[#6b5b51] hover:text-[#9f6369]"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </article>
              )}
            </div>
          )}

          {/* Navigation Bar */}
          <div className="pt-4 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 no-print">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handlePrev}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium text-[#57483f] bg-white border border-[#d8c8b8] rounded-xl hover:bg-[#f8f3ee] transition-colors whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                Anterior
              </button>
              <button
                type="button"
                onClick={handleSaveProgress}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium text-[#57483f] bg-[#f8f3ee] border border-[#e7ddd2] rounded-xl hover:bg-[#f2ebe3] transition-colors whitespace-nowrap shrink-0"
              >
                <Save className="w-4 h-4 text-[#96723e]" aria-hidden="true" />
                Guardar progreso
              </button>
            </div>

            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-medium text-white bg-[#b87c82] hover:bg-[#9f6369] rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              {sectionIndex < activeSections.length - 1 ? 'Siguiente' : 'Revisar respuestas'}
              {sectionIndex < activeSections.length - 1 ? (
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              ) : (
                <ClipboardCheck className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      )}

      {/* STEP: REVIEW */}
      {step === 'review' && (
        <div className="space-y-6">
          <div className="bg-white border border-[#e7ddd2] rounded-2xl p-6 sm:p-8 shadow-sm">
            <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#96723e]">
              Verificación final
            </p>
            <h2 className="mt-2 text-3xl sm:text-4xl font-semibold text-[#342923]">
              Revisar respuestas
            </h2>
            <p className="mt-2 text-sm text-[#6b5b51]">
              Verifica la información registrada antes de finalizar la entrevista. Esta copia
              conservará la estructura exacta de la versión v{versionNumber}.
            </p>
          </div>

          <div className="space-y-5">
            {activeSections.map((sec, idx) => {
              const secQs = activeQuestions
                .filter((q) => q.sectionId === sec.id)
                .sort((a, b) => a.order - b.order);
              return (
                <section
                  key={sec.id}
                  className="bg-white border border-[#e7ddd2] rounded-2xl p-6 shadow-sm print-clean"
                >
                  <div className="flex items-center justify-between gap-4 pb-3 border-b border-[#f2ebe3]">
                    <h3 className="text-2xl font-semibold text-[#342923]">
                      {idx + 1}. {sec.name}
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        setSectionIndex(idx);
                        setStep('section');
                      }}
                      className="text-xs font-medium text-[#9f6369] hover:text-[#342923] underline underline-offset-4 whitespace-nowrap shrink-0 no-print"
                    >
                      Editar sección
                    </button>
                  </div>
                  <dl className="mt-4 space-y-4">
                    {secQs.map((q) => {
                      const answered = isAnswered(q);
                      const follow = answers[q.id]?.followUp?.trim();
                      return (
                        <div key={q.id} className="text-sm">
                          <dt className="font-medium text-[#342923]">
                            {q.text}
                            {q.required && !answered && (
                              <span className="ml-2 text-xs text-[#9f6369]">(Obligatoria sin responder)</span>
                            )}
                          </dt>
                          <dd
                            className={`mt-1 ${
                              answered ? 'text-[#57483f]' : 'text-[#9c8d82] italic'
                            }`}
                          >
                            {formatAnswerText(q)}
                          </dd>
                          {follow && (
                            <dd className="mt-1 text-xs text-[#6b5b51]">
                              Observación: {follow}
                            </dd>
                          )}
                        </div>
                      );
                    })}
                  </dl>
                </section>
              );
            })}
          </div>

          <div className="pt-2 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 no-print">
            <button
              type="button"
              onClick={handlePrev}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium text-[#57483f] bg-white border border-[#d8c8b8] rounded-xl hover:bg-[#f8f3ee] transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              Anterior
            </button>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <button
                type="button"
                onClick={handleSaveProgress}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium text-[#57483f] bg-[#f8f3ee] border border-[#e7ddd2] rounded-xl hover:bg-[#f2ebe3] transition-colors whitespace-nowrap shrink-0"
              >
                <Save className="w-4 h-4 text-[#96723e]" aria-hidden="true" />
                Guardar progreso
              </button>
              <button
                type="button"
                onClick={handleFinish}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-medium text-white bg-[#b87c82] hover:bg-[#9f6369] rounded-xl transition-colors whitespace-nowrap shrink-0"
              >
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                Finalizar entrevista
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STEP: DONE */}
      {step === 'done' && (
        <div className="bg-white border border-[#e7ddd2] rounded-2xl p-8 sm:p-12 shadow-sm text-center">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#faf5ec] border border-[#d5be95] flex items-center justify-center text-[#96723e]">
            <CheckCircle2 className="w-7 h-7" aria-hidden="true" />
          </div>
          <h2 className="mt-5 text-4xl font-semibold text-[#342923]">
            Entrevista registrada
          </h2>
          <p className="mt-3 text-sm sm:text-[15px] text-[#57483f] max-w-lg mx-auto leading-relaxed">
            Gracias por completar el diagnóstico de SILEVA STORE. Tus respuestas han sido guardadas
            con la estructura de la versión v{lastCompleted?.versionNumber ?? versionNumber} para su
            posterior análisis de distribución en planta.
          </p>
          {lastCompleted && (
            <p className="mt-3 text-xs text-[#6b5b51] tabular-nums">
              Fecha: {new Date(lastCompleted.submittedAt || lastCompleted.updatedAt).toLocaleString('es-CO')} ·{' '}
              Referencia: {lastCompleted.id}
            </p>
          )}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3 no-print">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-[#342923] bg-[#f8f3ee] border border-[#d8c8b8] rounded-xl hover:bg-[#f2ebe3] transition-colors whitespace-nowrap shrink-0"
            >
              <Printer className="w-4 h-4" aria-hidden="true" />
              Imprimir resumen
            </button>
            <button
              type="button"
              onClick={() => {
                setAnswers({});
                setAttachments([]);
                setSectionIndex(0);
                setStep('intro');
                setLastCompleted(null);
              }}
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-[#342923] bg-white border border-[#d8c8b8] rounded-xl hover:bg-[#f8f3ee] transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              Nueva entrevista
            </button>
            <button
              type="button"
              onClick={onExit}
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-white bg-[#b87c82] hover:bg-[#9f6369] rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              Volver al inicio
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
