import { Check, CloudOff, Copy } from 'lucide-react';
import { useState } from 'react';
import { getFirebaseStatus } from '../lib/storage';

const FIRESTORE_RULES_SNIPPET = `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if false;
    }

    function isSignedIn() {
      return request.auth != null;
    }

    function isAdmin() {
      return isSignedIn()
        && request.auth.token.email_verified == true
        && exists(/databases/$(database)/documents/admins/$(request.auth.uid));
    }

    match /secciones/{sectionId} {
      allow read: if true;
      allow write: if isAdmin();
    }

    match /preguntas/{questionId} {
      allow read: if true;
      allow write: if isAdmin();
    }

    match /versiones/{versionId} {
      allow read: if isAdmin();
      allow write: if isAdmin();
    }

    match /entrevistas/{interviewId} {
      allow create: if request.resource.data.keys().hasAll([
        'id', 'createdAt', 'status', 'versionNumber', 'answers', 'snapshotQuestions', 'snapshotSections'
      ]);
      allow read, update, delete: if isAdmin();
    }
  }
}`;

export function FirebaseGuideModule() {
  const status = getFirebaseStatus();
  const [copied, setCopied] = useState(false);

  const handleCopyRules = async () => {
    try {
      await navigator.clipboard.writeText(FIRESTORE_RULES_SNIPPET);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-semibold text-[#342923]">Conexión con Firebase</h2>
        <p className="mt-1 text-sm text-[#6b5b51] max-w-2xl">
          Estado real del enlace en la nube y pasos para habilitar sincronización entre celulares,
          tabletas y computadores.
        </p>
      </div>

      {/* Honest status banner */}
      <div className="bg-[#faf5ec] border border-[#d5be95] rounded-2xl p-6 flex items-start gap-4">
        <div className="p-2.5 rounded-xl bg-white border border-[#e7ddd2] text-[#96723e] shrink-0">
          <CloudOff className="w-5 h-5" aria-hidden="true" />
        </div>
        <div>
          <h3 className="text-2xl font-semibold text-[#342923]">
            Firebase no está conectado actualmente
          </h3>
          <p className="mt-1.5 text-sm text-[#57483f] leading-relaxed max-w-2xl">
            {status.reason} No se simula ninguna conexión exitosa en la nube. Todas las funciones
            del formulario, editor, historial de versiones, exportación y análisis ABC están
            operativas de forma local en este dispositivo.
          </p>
        </div>
      </div>

      {/* Collections Architecture */}
      <section className="bg-white border border-[#e7ddd2] rounded-2xl p-6 sm:p-7 space-y-4">
        <h3 className="text-2xl font-semibold text-[#342923]">
          Estructura de colecciones recomendada en Cloud Firestore
        </h3>
        <div className="grid sm:grid-cols-2 gap-4 text-sm">
          {[
            {
              name: 'secciones',
              fields: 'id, nombre, descripcion, orden, estado (activa/inactiva)',
            },
            {
              name: 'preguntas',
              fields:
                'id, texto, descripcion, tipo, opciones[], seccionId, orden, estado, obligatoria, createdAt, updatedAt',
            },
            {
              name: 'entrevistas',
              fields:
                'id, fechaCreacion, estado, versionFormulario, snapshotSecciones[], snapshotPreguntas[], respuestas{}, entrevistada',
            },
            {
              name: 'versiones',
              fields: 'id, numeroVersion, fechaCreacion, descripcionCambios, secciones[], preguntas[]',
            },
          ].map((col) => (
            <div key={col.name} className="p-4 rounded-xl bg-[#fcf9f6] border border-[#e7ddd2]">
              <p className="font-mono text-xs font-medium text-[#9f6369]">{col.name}</p>
              <p className="mt-1.5 text-xs text-[#57483f] leading-relaxed">{col.fields}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Setup Steps */}
      <section className="bg-white border border-[#e7ddd2] rounded-2xl p-6 sm:p-7 space-y-4">
        <h3 className="text-2xl font-semibold text-[#342923]">Pasos para conectar tu proyecto</h3>
        <ol className="space-y-3 text-sm text-[#57483f] list-decimal list-inside leading-relaxed">
          <li>
            Crea un proyecto en <strong className="text-[#342923]">Firebase Console</strong> y
            registra una aplicación web para obtener las credenciales públicas del cliente.
          </li>
          <li>
            Activa <strong className="text-[#342923]">Firebase Authentication</strong> (proveedor
            Google o correo electrónico) y crea el documento de la administradora en la colección{' '}
            <code className="font-mono text-xs bg-[#f2ebe3] px-1.5 py-0.5 rounded">
              admins/&#123;uid&#125;
            </code>
            .
          </li>
          <li>
            Crea una base de datos en <strong className="text-[#342923]">Cloud Firestore</strong> y
            activa <strong className="text-[#342923]">Firebase Storage</strong> si deseas almacenar
            planos y fotografías adjuntas de la boutique.
          </li>
          <li>
            Publica las reglas de seguridad sugeridas abajo para impedir que usuarios no autorizados
            modifiquen las preguntas o consulten entrevistas privadas.
          </li>
          <li>
            Solicita conectar Firebase en una nueva sesión o añade la configuración cliente mediante
            variables de entorno seguras (nunca claves privadas ni contraseñas en el navegador).
          </li>
        </ol>
      </section>

      {/* Security Rules Snippet */}
      <section className="bg-white border border-[#e7ddd2] rounded-2xl overflow-hidden">
        <div className="px-6 py-4 bg-[#f8f3ee] border-b border-[#e7ddd2] flex items-center justify-between gap-4">
          <h3 className="text-xl font-semibold text-[#342923]">
            Reglas base de seguridad (firestore.rules)
          </h3>
          <button
            type="button"
            onClick={handleCopyRules}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#342923] bg-white border border-[#d8c8b8] rounded-lg hover:bg-[#fcf9f6] whitespace-nowrap shrink-0"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#96723e]" aria-hidden="true" />
                Copiado
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                Copiar reglas
              </>
            )}
          </button>
        </div>
        <pre className="p-5 overflow-x-auto text-xs font-mono text-[#342923] bg-[#fcf9f6] leading-relaxed">
          {FIRESTORE_RULES_SNIPPET}
        </pre>
      </section>
    </div>
  );
}
