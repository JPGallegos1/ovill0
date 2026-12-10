import { Link, createFileRoute } from '@tanstack/react-router'
import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import familyPreview from '../../docs/design/familia-390.png'
import therapistPreview from '../../docs/design/terapeuta-1440.png'
import whatsappPreview from '../../docs/design/whatsapp-slide.png'

export const Route = createFileRoute('/')({ component: HomePage })

const statistics = [
  {
    value: '1 h / 167 h',
    description: 'Una hora de terapia por semana. Las otras 167 horas, en casa.',
  },
  {
    value: 'Menos de ½',
    description: 'de las familias sostiene los ejercicios en casa.',
  },
  {
    value: '1 de cada 5',
    description: 'chicos abandona el tratamiento, según estudios internacionales.',
  },
]

const steps = [
  {
    title: 'La terapeuta asigna',
    description: 'Arma un plan para cada chico, con ejercicios y videos para hacerlos en casa.',
  },
  {
    title: 'La familia lo hace y lo marca',
    description: 'Desde el celular, ve qué toca hoy y marca «Lo hicimos» al terminar.',
  },
  {
    title: 'El panel avisa en vivo',
    description: 'La terapeuta ve los registros al instante y sabe quién lleva tres días o más sin registrar ejercicios.',
  },
]

function DemoLink({ compact = false }: { compact?: boolean }) {
  return (
    <Button
      asChild
      className={compact
        ? 'h-12 rounded-lg px-4 font-semibold hover:bg-primary-hover'
        : 'h-14 gap-3 rounded-lg px-5 text-base font-semibold hover:bg-primary-hover has-[>svg]:px-5'}
    >
      <Link to="/login">
        Probar la demo
        {!compact && <ArrowRight aria-hidden="true" className="size-5" />}
      </Link>
    </Button>
  )
}

function HomePage() {
  return (
    <>
      <header className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-5 md:px-12">
        <Link to="/" aria-label="Ovillo, inicio" className="flex items-center gap-2 text-2xl font-bold tracking-tight text-primary">
          <img src="/isotipo.svg" alt="" width={36} height={36} /> Ovillo
        </Link>
        <DemoLink compact />
      </header>

      <main>
        <section className="mx-auto grid max-w-7xl items-center gap-10 px-5 pb-16 pt-10 md:px-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-14 lg:py-24">
          <div>
            <h1 className="text-balance text-[clamp(2.25rem,5vw,4.5rem)] font-bold leading-[1.06] tracking-[-0.04em]">
              La terapia no termina en el consultorio.
            </h1>
            <p className="mt-5 text-xl font-bold text-primary sm:text-2xl">
              Con Ovillo, sigue en casa.
            </p>
            <p className="mt-4 max-w-md text-lg leading-relaxed text-muted-foreground">
              La familia sabe qué ejercicios tocan hoy y la terapeuta puede acompañar el progreso entre sesiones.
            </p>
            <div className="mt-7">
              <DemoLink />
            </div>
          </div>

          <figure>
            <div className="relative pb-[10%] pl-[17%] pt-[5%]">
              <img
                src={therapistPreview}
                alt="Panel de la terapeuta con la adherencia de los últimos siete días y pacientes en riesgo destacados"
                width={1440}
                height={900}
                className="h-auto w-full rounded-xl shadow-lg shadow-primary/15"
              />
              <div className="absolute bottom-0 left-0 aspect-[9/17] w-[24%] overflow-hidden rounded-xl border-[3px] border-primary-hover bg-card shadow-lg shadow-primary/20 sm:border-4">
                <img
                  src={familyPreview}
                  alt="Vista Hoy toca con el progreso del día y un ejercicio marcado como hecho"
                  width={780}
                  height={3482}
                  className="h-auto w-full"
                />
              </div>
            </div>
            <figcaption className="mt-4 text-right text-sm text-muted-foreground">
              Vista de la familia y panel de la terapeuta · Datos ilustrativos
            </figcaption>
          </figure>
        </section>

        <section className="bg-primary text-primary-foreground">
          <div className="mx-auto max-w-7xl px-5 py-14 md:px-12 md:py-20">
            <h2 className="max-w-2xl text-balance text-3xl font-bold tracking-tight sm:text-4xl">
              Entre sesiones, sostener la rutina cuesta
            </h2>
            <ul className="mt-9 grid gap-8 sm:grid-cols-3">
              {statistics.map(({ value, description }) => (
                <li key={value} className="border-t border-white/40 pt-5">
                  <p className="text-3xl font-bold tracking-tight lg:text-5xl">{value}</p>
                  <p className="mt-3 max-w-xs leading-relaxed">{description}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-5 py-16 md:px-12 md:py-24">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Cómo funciona</h2>
          <p className="mt-3 text-lg text-muted-foreground">
            Un mismo plan, entre el consultorio y casa.
          </p>
          <ol className="mt-8 grid gap-x-10 gap-y-6 md:grid-cols-3">
            {steps.map(({ title, description }, index) => (
              <li key={title} className="flex items-start gap-4 border-t pt-5">
                <span aria-hidden="true" className="text-2xl font-bold leading-none text-primary">{index + 1}</span>
                <div>
                  <h3 className="text-xl font-bold leading-tight">{title}</h3>
                  <p className="mt-2 leading-relaxed text-muted-foreground">{description}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="bg-secondary">
          <div className="mx-auto grid max-w-7xl items-center gap-8 px-5 py-16 md:grid-cols-[0.8fr_1.2fr] md:px-12 md:py-20">
            <div>
              <h2 className="max-w-md text-balance text-3xl font-bold tracking-tight sm:text-4xl">
                La familia no necesita instalar una app
              </h2>
              <p className="mt-4 max-w-sm text-lg leading-relaxed text-muted-foreground">
                Ovillo se abre en el navegador del celular, desde un enlace.
              </p>
            </div>
            <figure>
              <div className="relative mx-auto aspect-[840/775] max-w-sm overflow-hidden rounded-xl">
                <img
                  src={whatsappPreview}
                  alt="Ovillo indica el ejercicio del día, la familia responde «listo» y Ovillo confirma el registro."
                  width={1920}
                  height={1080}
                  className="absolute -left-[115%] -top-[20.25%] h-auto w-[228.6%] max-w-none"
                  loading="lazy"
                />
              </div>
              <figcaption className="mt-3 text-sm text-muted-foreground">
                Conversación simulada de WhatsApp. La demo no incluye una integración.
              </figcaption>
            </figure>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-6 px-5 py-12 md:px-12">
        <div className="flex items-center gap-3">
          <img src="/isotipo.svg" alt="" width={40} height={40} />
          <p className="text-xl font-bold tracking-tight">La terapia sigue en casa.</p>
        </div>
        <DemoLink />
      </footer>
    </>
  )
}
