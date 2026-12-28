import { ArrowRight, Boxes, ClipboardList, Layers, Lock, Ruler, Shirt } from 'lucide-react';
import { SafeImage } from './SafeImage';

interface WelcomeScreenProps {
  sectionCount: number;
  questionCount: number;
  versionNumber: number;
  hasDraft: boolean;
  onStartInterview: () => void;
  onResumeDraft: () => void;
  onOpenAdmin: () => void;
}

const BOUTIQUE_ZONES = [
  {
    src: '/src/assets/images/sileva_rack_detail_1798486899436.jpg',
    alt: 'Exhibidores con blusas, blazer crema, pantalones beige y vestido satín de SILEVA STORE',
    label: 'Exhibición y prendas',
    detail: 'Categorías, visibilidad y rotación comercial',
  },
  {
    src: '/src/assets/images/sileva_fitting_area_1798486900602.jpg',
    alt: 'Área de probadores minimalista con espejo dorado y cortinas de lino beige',
    label: 'Probadores y recorrido',
    detail: 'Fluidez de pasillos y experiencia de compra',
  },
  {
    src: '/src/assets/images/sileva_storage_studio_1798486900867.jpg',
    alt: 'Bodega organizada con cajas de lino crema y estanterías de madera clara',
    label: 'Bodega y almacenamiento',
    detail: 'Recepción, clasificación y tiempos de búsqueda',
  },
];

export function WelcomeScreen({
  sectionCount,
  questionCount,
  versionNumber,
  hasDraft,
  onStartInterview,
  onResumeDraft,
  onOpenAdmin,
}: WelcomeScreenProps) {
  return (
    <div className="animate-soft-in">
      {/* Hero Split */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-14 lg:pt-14 lg:pb-20">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-medium tracking-[0.18em] text-[#96723e] uppercase">
              Diagnóstico de boutique
            </p>
            <h1 className="mt-3 text-5xl sm:text-6xl lg:text-[64px] font-semibold tracking-[0.04em] text-[#342923] leading-[1.05]">
              SILEVA STORE
            </h1>
            <p className="mt-4 font-serif text-2xl sm:text-[28px] italic text-[#6b5b51] leading-snug max-w-xl">
              Sistema de diagnóstico y análisis de distribución en planta.
            </p>
            <p className="mt-6 text-[15px] sm:text-base text-[#57483f] leading-relaxed max-w-xl">
              Bienvenida a SILEVA STORE. Esta herramienta permite conocer el funcionamiento de
              nuestro establecimiento, identificar oportunidades de mejora y recopilar información
              para optimizar la distribución de los espacios, la organización de los productos y los
              procesos internos.
            </p>

            {/* Primary & Secondary Actions */}
            <div className="mt-9 flex flex-col sm:flex-row sm:items-center gap-3.5">
              <button
                type="button"
                onClick={onStartInterview}
                className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 text-sm font-medium tracking-wide text-white bg-[#b87c82] hover:bg-[#9f6369] rounded-xl shadow-sm transition-colors whitespace-nowrap shrink-0"
              >
                <ClipboardList className="w-4 h-4" aria-hidden="true" />
                REALIZAR ENTREVISTA
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={onOpenAdmin}
                className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 text-sm font-medium tracking-wide text-[#342923] bg-white hover:bg-[#f8f3ee] border border-[#d8c8b8] rounded-xl transition-colors whitespace-nowrap shrink-0"
              >
                <Lock className="w-4 h-4 text-[#96723e]" aria-hidden="true" />
                ADMINISTRAR FORMULARIO
              </button>
            </div>

            {hasDraft && (
              <div className="mt-5">
                <button
                  type="button"
                  onClick={onResumeDraft}
                  className="text-sm text-[#9f6369] hover:text-[#342923] underline underline-offset-4 transition-colors"
                >
                  Continuar entrevista incompleta guardada en este navegador
                </button>
              </div>
            )}

            {/* Quiet unboxed metadata line */}
            <div className="mt-10 pt-6 border-t border-[#e7ddd2] flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#6b5b51] tabular-nums">
              <span>{sectionCount} secciones estructuradas</span>
              <span aria-hidden="true" className="text-[#d8c8b8]">·</span>
              <span>{questionCount} preguntas activas</span>
              <span aria-hidden="true" className="text-[#d8c8b8]">·</span>
              <span>Versión v{versionNumber}</span>
              <span aria-hidden="true" className="text-[#d8c8b8]">·</span>
              <span>Almacenamiento local activo</span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <SafeImage
              src="/src/assets/images/sileva_hero_boutique_1798486901833.jpg"
              alt="Interior elegante de la boutique SILEVA STORE con percheros dorados y prendas en tonos rosa palo y crema"
              containerClassName="relative h-[320px] sm:h-[420px] lg:h-full lg:min-h-[480px] rounded-2xl overflow-hidden shadow-md bg-[#f2ebe3]"
              className="w-full h-full object-cover object-center"
              fallbackLabel="Boutique SILEVA STORE"
            />
          </div>
        </div>
      </section>

      {/* Architectural 3-Column Boutique Study Scope */}
      <section className="border-t border-[#e7ddd2] bg-[#f8f3ee]/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-16">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <h2 className="text-3xl sm:text-4xl font-semibold text-[#342923]">
                Áreas que abarca el diagnóstico
              </h2>
              <p className="mt-2 text-sm text-[#6b5b51] max-w-xl">
                Cada sección de la entrevista recopila evidencia operativa para diseñar una
                distribución física más cómoda, ágil y rentable.
              </p>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-6 lg:gap-8">
            {BOUTIQUE_ZONES.map((zone) => (
              <article
                key={zone.label}
                className="group bg-white rounded-2xl overflow-hidden border border-[#e7ddd2] flex flex-col"
              >
                <SafeImage
                  src={zone.src}
                  alt={zone.alt}
                  containerClassName="aspect-[4/3] w-full overflow-hidden bg-[#f2ebe3]"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  fallbackLabel={zone.label}
                />
                <div className="p-5 sm:p-6">
                  <h3 className="text-2xl font-semibold text-[#342923]">{zone.label}</h3>
                  <p className="mt-1.5 text-sm text-[#6b5b51] leading-relaxed">{zone.detail}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Quiet Editorial Process Strip */}
      <section className="border-t border-[#e7ddd2] bg-[#fcf9f6]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="space-y-2">
              <Shirt className="w-5 h-5 text-[#b28c54] stroke-[1.5]" aria-hidden="true" />
              <h3 className="text-xl font-semibold text-[#342923]">01. Entrevista guiada</h3>
              <p className="text-sm text-[#6b5b51] leading-relaxed">
                Formulario de 6 secciones dirigido a la propietaria, con guardado de progreso y
                revisión final.
              </p>
            </div>
            <div className="space-y-2">
              <Ruler className="w-5 h-5 text-[#b28c54] stroke-[1.5]" aria-hidden="true" />
              <h3 className="text-xl font-semibold text-[#342923]">02. Distribución física</h3>
              <p className="text-sm text-[#6b5b51] leading-relaxed">
                Identificación de zonas congestionadas, recorridos de clientes, obstáculos y
                cercanía de bodega.
              </p>
            </div>
            <div className="space-y-2">
              <Boxes className="w-5 h-5 text-[#b28c54] stroke-[1.5]" aria-hidden="true" />
              <h3 className="text-xl font-semibold text-[#342923]">03. Metodología ABC</h3>
              <p className="text-sm text-[#6b5b51] leading-relaxed">
                Espacio cuantitativo para importar ventas en Excel o CSV y visualizar el diagrama de
                Pareto real.
              </p>
            </div>
            <div className="space-y-2">
              <Layers className="w-5 h-5 text-[#b28c54] stroke-[1.5]" aria-hidden="true" />
              <h3 className="text-xl font-semibold text-[#342923]">04. Gestión flexible</h3>
              <p className="text-sm text-[#6b5b51] leading-relaxed">
                Panel protegido para editar preguntas, reorganizar secciones y conservar versiones
                históricas.
              </p>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-[#e7ddd2] bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#6b5b51]">
          <p>SILEVA STORE · Herramienta de diagnóstico de distribución en planta</p>
          <p>Los datos actuales se almacenan localmente hasta conectar un proyecto de Firebase.</p>
        </div>
      </footer>
    </div>
  );
}
