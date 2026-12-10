import { createFileRoute, Link, useRouter } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { PatientAssignmentForm, PatientAssignments, PatientCompletionHistory } from '@/components/therapist/patient-detail'
import { adherenceColors } from '@/components/therapist/patient-list'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { getPatient } from '@/lib/patient'
import { cn } from '@/lib/utils'

export const Route = createFileRoute('/therapist_/patients/$id')({
  loader: ({ params }) => getPatient({ data: { id: params.id } }),
  head: () => ({ meta: [{ title: 'Detalle del paciente · Ovillo' }] }),
  component: PatientDetailPage,
  pendingComponent: PatientDetailPending,
  notFoundComponent: PatientDetailNotFound,
  errorComponent: PatientDetailError,
})

function PatientDetailPage() {
  const { patient, assignments, exercises, completions } = Route.useLoaderData()

  return (
    <PatientDetailLayout>
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
        <div className="flex min-w-0 items-center gap-4 lg:gap-5">
          <Avatar aria-hidden="true" className="size-14 border lg:size-16">
            <AvatarFallback className="bg-secondary text-lg font-semibold text-secondary-foreground lg:text-xl">
              {patient.initials.replaceAll('.', '')}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 space-y-1">
            <h1 className="text-3xl font-bold tracking-tight wrap-anywhere lg:text-4xl">{patient.displayName}</h1>
            <p className="text-muted-foreground lg:text-lg">{patient.age} {patient.age === 1 ? 'año' : 'años'}</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <p className={cn('text-4xl leading-none font-bold tabular-nums lg:text-6xl', adherenceColors(patient.adherencePct).text)}>
            {patient.adherencePct}%
          </p>
          <p className="font-medium lg:text-lg">
            adherencia
            <span className="block text-muted-foreground">últimos 7 días</span>
          </p>
        </div>
      </div>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_440px] xl:gap-6">
        <PatientAssignments assignments={assignments} />
        <PatientAssignmentForm key={patient.id} patientId={patient.id} exercises={exercises} />
      </div>
      <PatientCompletionHistory completions={completions} />
    </PatientDetailLayout>
  )
}

function PatientDetailLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
      <header className="flex h-16 items-center lg:h-20">
        <span className="text-2xl font-bold tracking-tight text-primary lg:text-3xl">Ovillo</span>
      </header>
      <main className="space-y-5 pb-[calc(2.5rem+env(safe-area-inset-bottom,0px))] lg:space-y-6">
        <Link
          to="/therapist"
          className="inline-flex min-h-12 touch-manipulation items-center gap-1.5 rounded-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none active:underline lg:min-h-6"
        >
          <ArrowLeft aria-hidden="true" className="size-3.5" />
          Mis pacientes
        </Link>
        {children}
      </main>
    </div>
  )
}

function PatientDetailPending() {
  return (
    <PatientDetailLayout>
      <Card role="status" className="p-5 text-muted-foreground shadow-none">Cargando el detalle del paciente…</Card>
    </PatientDetailLayout>
  )
}

function PatientDetailNotFound() {
  return (
    <PatientDetailLayout>
      <Card className="gap-2 p-5 shadow-none">
        <h1 className="text-2xl font-bold">Paciente no disponible</h1>
        <p className="text-muted-foreground">No encontramos a este paciente en tu lista.</p>
      </Card>
    </PatientDetailLayout>
  )
}

function PatientDetailError() {
  const router = useRouter()

  return (
    <PatientDetailLayout>
      <Card className="items-start gap-3 border-risk bg-risk-soft p-5 shadow-none">
        <h1 className="text-2xl font-bold text-risk">No pudimos cargar el detalle del paciente</h1>
        <Button
          type="button"
          variant="outline"
          className="h-12 touch-manipulation border-input bg-card text-base active:bg-accent"
          onClick={() => void router.invalidate({ sync: true, forcePending: true })}
        >
          Volver a intentar
        </Button>
      </Card>
    </PatientDetailLayout>
  )
}
