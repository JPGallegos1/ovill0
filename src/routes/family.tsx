import { createFileRoute, useRouter } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { FamilyAssignmentCard } from '@/components/family/family-assignment-card'
import { Button } from '@/components/ui/button'
import { getTodayForFamily } from '@/lib/family.ts'

const dateFormatter = new Intl.DateTimeFormat('es-AR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
})

export const Route = createFileRoute('/family')({
  loader: () => getTodayForFamily(),
  head: () => ({ meta: [{ title: 'Hoy toca · Ovillo' }] }),
  component: FamilyPage,
  pendingComponent: FamilyPending,
  errorComponent: FamilyError,
})

function FamilyPage() {
  const { today, profileName, patient, assignments } = Route.useLoaderData()
  const pending = assignments.filter((assignment) => assignment.completion === null)
  const done = assignments.filter((assignment) => assignment.completion !== null)
  const allDone = pending.length === 0

  return (
    <FamilyLayout
      profileName={profileName}
      subtitle={
        <>
          {patient && <>{patient.name} · </>}
          <time dateTime={today}>
            {dateFormatter.format(new Date(`${today}T00:00:00Z`))}
          </time>
        </>
      }
    >
      {!patient ? (
        <p className="rounded-xl bg-card p-4">
          Todavía no hay un chico asociado a tu cuenta.
        </p>
      ) : assignments.length === 0 ? (
        <p className="rounded-xl bg-card p-4">Hoy no hay ejercicios. ¡Descansen!</p>
      ) : (
        <>
          <div className="flex items-center gap-3 rounded-xl bg-card p-4">
            <span className="text-4xl font-bold text-success tabular-nums" aria-hidden="true">
              {done.length}/{assignments.length}
            </span>
            <div className="min-w-0 flex-1 space-y-1.5">
              <p id="family-progress-label" className="text-sm font-medium">
                ejercicios hechos hoy
              </p>
              <div
                role="progressbar"
                aria-labelledby="family-progress-label"
                aria-valuemin={0}
                aria-valuemax={assignments.length}
                aria-valuenow={done.length}
                aria-valuetext={`${done.length} de ${assignments.length}`}
                className="h-2 rounded-full bg-muted"
              >
                <div
                  className="h-full rounded-full bg-success"
                  style={{ width: `${(done.length / assignments.length) * 100}%` }}
                />
              </div>
            </div>
          </div>
          <div
            role="status"
            className={allDone ? 'rounded-xl bg-success-soft p-4 text-done' : 'sr-only'}
          >
            {allDone
              ? '¡Ya hicieron todos los ejercicios de hoy!'
              : `${done.length} de ${assignments.length} ejercicios hechos hoy.`}
          </div>
          <ul role="list" className="space-y-5">
            {[...pending, ...done].map((assignment) => (
              <li key={`${today}:${assignment.id}`}>
                <FamilyAssignmentCard assignment={assignment} />
              </li>
            ))}
          </ul>
        </>
      )}
    </FamilyLayout>
  )
}

function FamilyLayout({
  profileName,
  subtitle,
  children,
}: {
  profileName?: string
  subtitle?: ReactNode
  children: ReactNode
}) {
  return (
    <div className="mx-auto min-h-svh max-w-[430px] bg-background">
      <header className="flex min-h-16 items-center justify-between gap-4 px-5 py-2">
        <span className="text-2xl font-bold tracking-tight text-primary">Ovillo</span>
        {profileName && (
          <span className="text-right text-sm text-muted-foreground wrap-anywhere">
            {profileName}
          </span>
        )}
      </header>
      <main className="space-y-5 px-5 pb-[calc(2.5rem+env(safe-area-inset-bottom,0px))]">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight">Hoy toca</h1>
          {subtitle && <p className="text-base text-muted-foreground wrap-anywhere">{subtitle}</p>}
        </div>
        {children}
      </main>
    </div>
  )
}

function FamilyPending() {
  return (
    <FamilyLayout>
      <p role="status" className="rounded-xl bg-card p-4 text-muted-foreground">
        Cargando los ejercicios de hoy…
      </p>
    </FamilyLayout>
  )
}

function FamilyError() {
  const router = useRouter()

  return (
    <FamilyLayout>
      <div className="space-y-3 rounded-xl border border-risk bg-risk-soft p-4">
        <p role="alert" className="text-risk">No pudimos cargar los ejercicios de hoy.</p>
        <Button
          type="button"
          variant="outline"
          className="h-12 w-full touch-manipulation rounded-lg border-input bg-card text-base select-none active:bg-accent"
          onClick={() => void router.invalidate({ sync: true, forcePending: true })}
        >
          Volver a intentar
        </Button>
      </div>
    </FamilyLayout>
  )
}
