import { AlertTriangle, X } from 'lucide-react';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  destructive = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#342923]/40 backdrop-blur-[2px] animate-soft-in no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
    >
      <div className="w-full max-w-md bg-white border border-[#e7ddd2] rounded-2xl shadow-xl p-6 sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            {destructive && (
              <div className="mt-0.5 p-2 rounded-xl bg-[#faf3f3] text-[#9f6369] shrink-0">
                <AlertTriangle className="w-5 h-5" aria-hidden="true" />
              </div>
            )}
            <div>
              <h3
                id="confirm-modal-title"
                className="text-2xl font-semibold text-[#342923] leading-snug"
              >
                {title}
              </h3>
              <p className="mt-2 text-sm text-[#6b5b51] leading-relaxed">{message}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cerrar ventana"
            className="p-1.5 rounded-lg text-[#6b5b51] hover:text-[#342923] hover:bg-[#f2ebe3] transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2.5 text-sm font-medium text-[#57483f] bg-[#f8f3ee] border border-[#e7ddd2] rounded-xl hover:bg-[#f2ebe3] transition-colors whitespace-nowrap shrink-0"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2.5 text-sm font-medium text-white rounded-xl transition-colors whitespace-nowrap shrink-0 ${
              destructive
                ? 'bg-[#9f6369] hover:bg-[#8a5157]'
                : 'bg-[#b87c82] hover:bg-[#9f6369]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
