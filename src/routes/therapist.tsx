import { createFileRoute, useRouter } from '@tanstack/react-router'
import { TriangleAlert } from 'lucide-react'
import type { ReactNode } from 'react'
import { adherenceColors, TherapistPatientList } from '@/components/therapist/patient-list'
import { useTherapistRealtime } from '@/components/therapist/use-therapist-realtime'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { listTherapistPatients } from '@/lib/therapist'
import { cn } from '@/lib/utils'

export const Route = createFileRoute('/therapist')({
  loader: () => listTherapistPatients(),
  head: () => ({ meta: [{ title: 'Mis pacientes · Ovillo' }] }),
  component: TherapistPage,
  pendingComponent: TherapistPending,
  errorComponent: TherapistError,
})

function TherapistPage() {
  const data = Route.useLoaderData()
  const { patients, today, isLive } = useTherapistRealtime(data)
  const average = patients.length
    ? Math.round(patients.reduce((total, patient) => total + patient.adherencePct, 0) / patients.length)
    : null
  const atRiskCount = patients.filter((patient) => patient.atRisk).length

  return (
    <TherapistLayout profileName={data.profileName} isLive={isLive}>
      <section aria-label="Resumen de adherencia" className="grid gap-3 sm:grid-cols-2 sm:gap-5">
        <Card className="min-h-20 flex-row items-center gap-4 p-4 shadow-none lg:min-h-[98px] lg:gap-5">
          <span className={cn('text-4xl leading-none font-bold tabular-nums lg:text-6xl',
            average === null ? 'text-muted-foreground' : adherenceColors(average).text)}>
            {average === null ? '—' : `${average}%`}
          </span>
          <p className="font-medium lg:text-lg">
            adherencia promedio
            <span className="block text-muted-foreground">últimos 7 días</span>
          </p>
        </Card>
        <Card className={cn('min-h-20 flex-row items-center gap-4 p-4 shadow-none lg:min-h-[98px] lg:gap-5',
          atRiskCount > 0 && 'border-2 border-risk bg-risk-soft text-risk')}>
          {atRiskCount > 0 && <TriangleAlert aria-hidden="true" className="size-8 shrink-0 lg:size-12" />}
          <span className="text-4xl leading-none font-bold tabular-nums lg:text-6xl">{atRiskCount}</span>
          <p className="font-semibold lg:text-lg">
            {atRiskCount === 0 ? 'Nadie en riesgo' : atRiskCount === 1 ? 'paciente en riesgo' : 'pacientes en riesgo'}
            {atRiskCount > 0 && <span className="block font-medium">3 o más días sin registros</span>}
          </p>
        </Card>
      </section>
      <TherapistPatientList patients={patients} today={today} />
    </TherapistLayout>
  )
}

function TherapistLayout({ children, profileName, isLive }: {
  children: ReactNode
  profileName?: string
  isLive?: boolean
}) {
  return (
    <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
      <header className="flex h-16 items-center justify-between lg:h-20">
        <span className="text-2xl font-bold tracking-tight text-primary lg:text-3xl">Ovillo</span>
        {isLive !== undefined && (
          <span
            role="status"
            className={cn(
              'inline-flex items-center gap-2 rounded-full px-4 py-2 font-semibold',
              isLive ? 'bg-success-soft text-success' : 'bg-muted text-muted-foreground',
            )}
          >
            {isLive && <span aria-hidden="true" className="size-2.5 rounded-full bg-success" />}
            {isLive ? 'En vivo' : 'Sin conexión en vivo'}
          </span>
        )}
      </header>
      <main className="space-y-5 pb-[calc(2.5rem+env(safe-area-inset-bottom,0px))]">
        <div className="space-y-1 pb-1">
          <h1 className="text-3xl font-bold tracking-tight lg:text-4xl">Mis pacientes</h1>
          <p className="text-muted-foreground wrap-anywhere lg:text-lg">
            Adherencia de los últimos 7 días{profileName && ` · ${profileName}`}
          </p>
        </div>
        {children}
      </main>
    </div>
  )
}

function TherapistPending() {
  return (
    <TherapistLayout>
      <Card role="status" className="p-5 text-muted-foreground shadow-none">Cargando tus pacientes…</Card>
    </TherapistLayout>
  )
}

function TherapistError() {
  const router = useRouter()

  return (
    <TherapistLayout>
      <Card className="items-start gap-3 border-risk bg-risk-soft p-5 shadow-none">
        <p role="alert" className="text-risk">No pudimos cargar tus pacientes.</p>
        <Button
          type="button"
          variant="outline"
          className="h-12 touch-manipulation border-input bg-card text-base active:bg-accent"
          onClick={() => void router.invalidate({ sync: true, forcePending: true })}
        >
          Volver a intentar
        </Button>
      </Card>
    </TherapistLayout>
  )
}
