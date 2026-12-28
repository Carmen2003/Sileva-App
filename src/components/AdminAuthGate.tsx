import { ArrowLeft, Info, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { hashPassphrase, verifyPassphrase } from '../lib/crypto';
import type { AdminCredentialRecord } from '../types';

interface AdminAuthGateProps {
  credential: AdminCredentialRecord | null;
  onSaveCredential: (record: AdminCredentialRecord) => void;
  onAuthenticated: (email: string) => void;
  onBack: () => void;
}

export function AdminAuthGate({
  credential,
  onSaveCredential,
  onAuthenticated,
  onBack,
}: AdminAuthGateProps) {
  const isSetupMode = !credential;
  const [email, setEmail] = useState(credential?.email || '');
  const [passphrase, setPassphrase] = useState('');
  const [confirmPassphrase, setConfirmPassphrase] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Ingresa un correo electrónico válido para el registro del administrador.');
      return;
    }

    if (passphrase.length < 6) {
      setError('La clave de acceso debe tener al menos 6 caracteres.');
      return;
    }

    setLoading(true);
    try {
      if (isSetupMode) {
        if (passphrase !== confirmPassphrase) {
          setError('Las claves ingresadas no coinciden.');
          setLoading(false);
          return;
        }
        const { saltHex, hashHex } = await hashPassphrase(passphrase);
        const record: AdminCredentialRecord = {
          email: trimmedEmail,
          saltHex,
          hashHex,
          createdAt: new Date().toISOString(),
        };
        onSaveCredential(record);
        onAuthenticated(trimmedEmail);
      } else {
        if (trimmedEmail !== credential.email) {
          setError('El correo no coincide con el administrador configurado en este navegador.');
          setLoading(false);
          return;
        }
        const valid = await verifyPassphrase(passphrase, credential.saltHex, credential.hashHex);
        if (!valid) {
          setError('La clave de acceso no es correcta.');
          setLoading(false);
          return;
        }
        onAuthenticated(trimmedEmail);
      }
    } catch {
      setError('Ocurrió un error al validar la clave de acceso en el navegador.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto px-4 sm:px-6 py-12 sm:py-16 animate-soft-in">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm text-[#6b5b51] hover:text-[#342923] transition-colors mb-8"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        Volver al inicio
      </button>

      <div className="bg-white border border-[#e7ddd2] rounded-2xl shadow-sm p-6 sm:p-9">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-11 h-11 rounded-xl bg-[#faf3f3] border border-[#e5c6c9] flex items-center justify-center text-[#9f6369]">
            <Lock className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-3xl font-semibold text-[#342923] leading-none">
              {isSetupMode ? 'Configurar acceso administrativo' : 'Acceso de administración'}
            </h1>
            <p className="mt-1 text-xs text-[#6b5b51]">
              SILEVA STORE · Panel de gestión del formulario
            </p>
          </div>
        </div>

        {/* Honest Firebase Authentication status notice */}
        <div className="mt-5 p-4 rounded-xl bg-[#faf5ec] border border-[#e7ddd2] flex items-start gap-3">
          <Info className="w-4 h-4 text-[#96723e] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="text-xs text-[#57483f] leading-relaxed">
            <strong className="font-semibold text-[#342923]">
              Firebase Authentication no está conectado.
            </strong>{' '}
            Como la configuración en la nube fue omitida, este panel protege la edición en este
            navegador mediante una clave cifrada con SHA-256 (sin almacenar contraseñas en texto
            plano ni incluir claves en el código fuente). Dentro del panel encontrarás la guía para
            conectar Firebase Authentication y Firestore real.
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-7 space-y-5">
          <div>
            <label htmlFor="admin-email" className="block text-sm font-medium text-[#342923] mb-1.5">
              Correo de la administradora
            </label>
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="administracion@silevastore.com"
              className="w-full px-4 py-2.5 text-sm bg-[#fcf9f6] border border-[#d8c8b8] rounded-xl text-[#342923] placeholder:text-[#9c8d82] focus:border-[#b87c82] focus:bg-white focus:outline-none transition-colors"
            />
          </div>

          <div>
            <label
              htmlFor="admin-passphrase"
              className="block text-sm font-medium text-[#342923] mb-1.5"
            >
              {isSetupMode ? 'Crea una clave de acceso local' : 'Clave de acceso'}
            </label>
            <input
              id="admin-passphrase"
              type="password"
              required
              autoComplete={isSetupMode ? 'new-password' : 'current-password'}
              value={passphrase}
              onChange={(e) => setPassphrase(e.target.value)}
              placeholder="Mínimo 6 caracteres"
              className="w-full px-4 py-2.5 text-sm bg-[#fcf9f6] border border-[#d8c8b8] rounded-xl text-[#342923] placeholder:text-[#9c8d82] focus:border-[#b87c82] focus:bg-white focus:outline-none transition-colors"
            />
          </div>

          {isSetupMode && (
            <div>
              <label
                htmlFor="admin-passphrase-confirm"
                className="block text-sm font-medium text-[#342923] mb-1.5"
              >
                Confirmar clave de acceso
              </label>
              <input
                id="admin-passphrase-confirm"
                type="password"
                required
                autoComplete="new-password"
                value={confirmPassphrase}
                onChange={(e) => setConfirmPassphrase(e.target.value)}
                placeholder="Repite la clave"
                className="w-full px-4 py-2.5 text-sm bg-[#fcf9f6] border border-[#d8c8b8] rounded-xl text-[#342923] placeholder:text-[#9c8d82] focus:border-[#b87c82] focus:bg-white focus:outline-none transition-colors"
              />
            </div>
          )}

          {error && (
            <p className="text-sm text-[#9f6369] bg-[#faf3f3] border border-[#e5c6c9] rounded-xl px-3.5 py-2.5">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium text-white bg-[#b87c82] hover:bg-[#9f6369] disabled:opacity-60 rounded-xl transition-colors"
          >
            {isSetupMode ? (
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            ) : (
              <KeyRound className="w-4 h-4" aria-hidden="true" />
            )}
            {loading
              ? 'Verificando...'
              : isSetupMode
              ? 'Crear acceso y abrir panel'
              : 'Iniciar sesión en el panel'}
          </button>
        </form>
      </div>
    </div>
  );
}
