import { Plus, Trash2, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import {
  QUESTION_TYPE_LABELS,
  type Question,
  type QuestionType,
  type Section,
} from '../types';

interface QuestionFormModalProps {
  open: boolean;
  sections: Section[];
  editingQuestion: Question | null;
  defaultSectionId?: string;
  onSave: (data: {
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
  onClose: () => void;
}

const OPTION_TYPES: QuestionType[] = ['single_choice', 'multiple_choice', 'dropdown'];

export function QuestionFormModal({
  open,
  sections,
  editingQuestion,
  defaultSectionId,
  onSave,
  onClose,
}: QuestionFormModalProps) {
  const [text, setText] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<QuestionType>('short_text');
  const [sectionId, setSectionId] = useState('');
  const [required, setRequired] = useState(true);
  const [options, setOptions] = useState<string[]>(['Opción 1', 'Opción 2']);
  const [newOption, setNewOption] = useState('');
  const [maxSelect, setMaxSelect] = useState<string>('');
  const [followUpLabel, setFollowUpLabel] = useState('');
  const [allowUnknown, setAllowUnknown] = useState(false);
  const [scaleMinLabel, setScaleMinLabel] = useState('Muy bajo');
  const [scaleMaxLabel, setScaleMaxLabel] = useState('Muy alto');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingQuestion) {
      setText(editingQuestion.text);
      setDescription(editingQuestion.description || '');
      setType(editingQuestion.type);
      setSectionId(editingQuestion.sectionId);
      setRequired(editingQuestion.required);
      setOptions(editingQuestion.options.length > 0 ? [...editingQuestion.options] : ['Opción 1', 'Opción 2']);
      setMaxSelect(editingQuestion.maxSelect ? String(editingQuestion.maxSelect) : '');
      setFollowUpLabel(editingQuestion.followUpLabel || '');
      setAllowUnknown(Boolean(editingQuestion.allowUnknown));
      setScaleMinLabel(editingQuestion.scaleMinLabel || 'Muy desorganizada');
      setScaleMaxLabel(editingQuestion.scaleMaxLabel || 'Muy organizada');
    } else {
      setText('');
      setDescription('');
      setType('short_text');
      setSectionId(defaultSectionId || sections[0]?.id || '');
      setRequired(true);
      setOptions(['Opción 1', 'Opción 2']);
      setNewOption('');
      setMaxSelect('');
      setFollowUpLabel('');
      setAllowUnknown(false);
      setScaleMinLabel('Muy bajo');
      setScaleMaxLabel('Muy alto');
    }
  }, [open, editingQuestion, defaultSectionId, sections]);

  if (!open) return null;

  const needsOptions = OPTION_TYPES.includes(type);

  const addOption = () => {
    const trimmed = newOption.trim();
    if (!trimmed) return;
    if (options.includes(trimmed)) {
      setError('Esa opción ya existe.');
      return;
    }
    setOptions((prev) => [...prev, trimmed]);
    setNewOption('');
    setError('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) {
      setError('Escribe el texto de la pregunta.');
      return;
    }
    if (!sectionId) {
      setError('Selecciona una sección.');
      return;
    }
    const cleanOptions =
      type === 'yes_no'
        ? ['Sí', 'No']
        : needsOptions
        ? options.map((o) => o.trim()).filter(Boolean)
        : [];
    if (needsOptions && cleanOptions.length < 2) {
      setError('Agrega al menos dos opciones de respuesta.');
      return;
    }
    const parsedMax = maxSelect ? Number(maxSelect) : undefined;

    onSave({
      id: editingQuestion?.id,
      text: text.trim(),
      description: description.trim(),
      type,
      options: cleanOptions,
      sectionId,
      required,
      maxSelect: type === 'multiple_choice' && parsedMax && parsedMax > 0 ? parsedMax : undefined,
      followUpLabel: followUpLabel.trim() || undefined,
      allowUnknown: type === 'number' ? allowUnknown : undefined,
      scaleMinLabel: type === 'scale_1_5' ? scaleMinLabel.trim() : undefined,
      scaleMaxLabel: type === 'scale_1_5' ? scaleMaxLabel.trim() : undefined,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#342923]/40 backdrop-blur-[2px] no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="question-modal-title"
    >
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white border border-[#e7ddd2] rounded-2xl shadow-xl p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#f2ebe3]">
          <div>
            <h2 id="question-modal-title" className="text-3xl font-semibold text-[#342923]">
              {editingQuestion ? 'Editar pregunta' : 'Agregar pregunta'}
            </h2>
            <p className="mt-1 text-xs text-[#6b5b51]">
              Los cambios se reflejarán automáticamente en el formulario y en una nueva versión.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="p-2 rounded-lg text-[#6b5b51] hover:bg-[#f2ebe3] hover:text-[#342923]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          <div>
            <label htmlFor="q-text" className="block text-sm font-medium text-[#342923] mb-1.5">
              Texto de la pregunta *
            </label>
            <textarea
              id="q-text"
              rows={2}
              required
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Ejemplo: ¿Con qué frecuencia se realiza el conteo físico del inventario?"
              className="w-full px-4 py-2.5 text-sm bg-[#fcf9f6] border border-[#d8c8b8] rounded-xl text-[#342923] focus:border-[#b87c82] focus:bg-white focus:outline-none resize-y"
            />
          </div>

          <div>
            <label htmlFor="q-desc" className="block text-sm font-medium text-[#342923] mb-1.5">
              Descripción u orientación (opcional)
            </label>
            <input
              id="q-desc"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Aclaración breve para ayudar a responder"
              className="w-full px-4 py-2.5 text-sm bg-[#fcf9f6] border border-[#d8c8b8] rounded-xl text-[#342923] focus:border-[#b87c82] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="q-type" className="block text-sm font-medium text-[#342923] mb-1.5">
                Tipo de respuesta
              </label>
              <select
                id="q-type"
                value={type}
                onChange={(e) => setType(e.target.value as QuestionType)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#fcf9f6] border border-[#d8c8b8] rounded-xl text-[#342923] focus:border-[#b87c82] focus:bg-white focus:outline-none"
              >
                {(Object.keys(QUESTION_TYPE_LABELS) as QuestionType[]).map((key) => (
                  <option key={key} value={key}>
                    {QUESTION_TYPE_LABELS[key]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="q-section" className="block text-sm font-medium text-[#342923] mb-1.5">
                Sección
              </label>
              <select
                id="q-section"
                value={sectionId}
                onChange={(e) => setSectionId(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#fcf9f6] border border-[#d8c8b8] rounded-xl text-[#342923] focus:border-[#b87c82] focus:bg-white focus:outline-none"
              >
                {sections.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Options editor */}
          {needsOptions && (
            <div className="p-4 rounded-xl bg-[#f8f3ee] border border-[#e7ddd2] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-[#342923]">Opciones de respuesta</span>
                {type === 'multiple_choice' && (
                  <div className="flex items-center gap-2 text-xs text-[#57483f]">
                    <label htmlFor="q-max-select">Máx. selecciones:</label>
                    <input
                      id="q-max-select"
                      type="number"
                      min={1}
                      max={20}
                      value={maxSelect}
                      onChange={(e) => setMaxSelect(e.target.value)}
                      placeholder="Sin límite"
                      className="w-24 px-2 py-1 bg-white border border-[#d8c8b8] rounded-lg tabular-nums text-xs"
                    />
                  </div>
                )}
              </div>

              <div className="space-y-2">
                {options.map((opt, idx) => (
                  <div key={`${idx}-${opt}`} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={opt}
                      onChange={(e) =>
                        setOptions((prev) =>
                          prev.map((item, i) => (i === idx ? e.target.value : item))
                        )
                      }
                      className="flex-1 px-3 py-2 text-sm bg-white border border-[#d8c8b8] rounded-lg text-[#342923]"
                    />
                    <button
                      type="button"
                      onClick={() => setOptions((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="Eliminar opción"
                      className="p-2 text-[#6b5b51] hover:text-[#9f6369] hover:bg-white rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="text"
                  value={newOption}
                  onChange={(e) => setNewOption(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addOption();
                    }
                  }}
                  placeholder="Agregar nueva opción..."
                  className="flex-1 px-3 py-2 text-sm bg-white border border-[#d8c8b8] rounded-lg text-[#342923]"
                />
                <button
                  type="button"
                  onClick={addOption}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#342923] bg-white border border-[#d8c8b8] rounded-lg hover:bg-[#fcf9f6] whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Agregar
                </button>
              </div>
            </div>
          )}

          {type === 'scale_1_5' && (
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="q-scale-min" className="block text-xs font-medium text-[#57483f] mb-1">
                  Etiqueta para valor 1
                </label>
                <input
                  id="q-scale-min"
                  type="text"
                  value={scaleMinLabel}
                  onChange={(e) => setScaleMinLabel(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#fcf9f6] border border-[#d8c8b8] rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="q-scale-max" className="block text-xs font-medium text-[#57483f] mb-1">
                  Etiqueta para valor 5
                </label>
                <input
                  id="q-scale-max"
                  type="text"
                  value={scaleMaxLabel}
                  onChange={(e) => setScaleMaxLabel(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#fcf9f6] border border-[#d8c8b8] rounded-lg"
                />
              </div>
            </div>
          )}

          {type === 'number' && (
            <label className="inline-flex items-center gap-2.5 text-sm text-[#57483f] cursor-pointer">
              <input
                type="checkbox"
                checked={allowUnknown}
                onChange={(e) => setAllowUnknown(e.target.checked)}
                className="w-4 h-4 accent-[#b87c82]"
              />
              Permitir marcar «No conoce el dato»
            </label>
          )}

          {(type === 'single_choice' || type === 'yes_no') && (
            <div>
              <label htmlFor="q-followup" className="block text-xs font-medium text-[#57483f] mb-1">
                Campo de explicación adicional (opcional)
              </label>
              <input
                id="q-followup"
                type="text"
                value={followUpLabel}
                onChange={(e) => setFollowUpLabel(e.target.value)}
                placeholder="Ej. ¿Por qué? o Explique su respuesta"
                className="w-full px-3.5 py-2 text-sm bg-[#fcf9f6] border border-[#d8c8b8] rounded-xl"
              />
            </div>
          )}

          <label className="inline-flex items-center gap-2.5 text-sm text-[#342923] cursor-pointer">
            <input
              type="checkbox"
              checked={required}
              onChange={(e) => setRequired(e.target.checked)}
              className="w-4 h-4 accent-[#b87c82]"
            />
            Pregunta obligatoria
          </label>

          {error && (
            <p className="text-sm text-[#9f6369] bg-[#faf3f3] border border-[#e5c6c9] rounded-xl px-3.5 py-2">
              {error}
            </p>
          )}

          <div className="pt-4 border-t border-[#f2ebe3] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-sm font-medium text-[#57483f] bg-[#f8f3ee] border border-[#e7ddd2] rounded-xl hover:bg-[#f2ebe3]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 text-sm font-medium text-white bg-[#b87c82] hover:bg-[#9f6369] rounded-xl transition-colors"
            >
              {editingQuestion ? 'Guardar cambios' : 'Guardar pregunta'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
