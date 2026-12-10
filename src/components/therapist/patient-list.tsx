import { Link } from '@tanstack/react-router'
import { Check, TriangleAlert } from 'lucide-react'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { TherapistPatient } from '@/lib/therapist'
import { cn } from '@/lib/utils'

const specialties = {
  speech: { label: 'Fonoaudiología', colors: 'bg-fono-soft text-fono', dot: 'bg-fono-solid' },
  ot: { label: 'Terapia ocupacional', colors: 'bg-to-soft text-to', dot: 'bg-to-solid' },
  physio: { label: 'Kinesiología', colors: 'bg-kine-soft text-kine', dot: 'bg-kine-solid' },
} satisfies Record<TherapistPatient['disciplines'][number], { label: string; colors: string; dot: string }>

const dateFormatter = new Intl.DateTimeFormat('es-AR', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})
const relativeDateFormatter = new Intl.RelativeTimeFormat('es-AR', { numeric: 'auto' })

export function adherenceColors(percent: number) {
  if (percent >= 80) return { text: 'text-adh-high', bar: 'bg-adh-high' }
  if (percent >= 50) return { text: 'text-adh-mid', bar: 'bg-adh-mid' }
  return { text: 'text-adh-low', bar: 'bg-adh-low' }
}

export function TherapistPatientList({
  patients,
  today,
}: {
  patients: TherapistPatient[]
  today: string
}) {
  if (patients.length === 0) {
    return <Card className="p-5 text-muted-foreground shadow-none">Todavía no tenés pacientes asignados.</Card>
  }

  return (
    <section aria-label="Listado de pacientes">
      <Card className="hidden overflow-hidden p-0 shadow-none xl:block">
        <Table aria-label="Adherencia y último registro por paciente" className="table-fixed text-base">
          <colgroup>
            <col className="w-1/5" />
            <col className="w-[29.3%]" />
            <col className="w-[25.3%]" />
            <col className="w-[11.2%]" />
            <col />
          </colgroup>
          <TableHeader>
            <TableRow className="hover:bg-card">
              <TableHead scope="col" className="h-14 pl-6">Paciente</TableHead>
              <TableHead scope="col" className="h-14">Especialidad</TableHead>
              <TableHead scope="col" className="h-14">Adherencia 7 días</TableHead>
              <TableHead scope="col" className="h-14">Último registro</TableHead>
              <TableHead scope="col" className="h-14">Estado</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {patients.map((patient) => (
              <TableRow
                key={patient.id}
                className={cn('h-[68px] hover:bg-card', patient.atRisk && 'bg-risk-soft hover:bg-risk-soft')}
              >
                <th
                  scope="row"
                  className={cn('border-l-4 border-transparent py-2 pr-2 pl-5 text-left align-middle font-normal',
                    patient.atRisk && 'border-risk')}
                >
                  <PatientIdentity patient={patient} />
                </th>
                <TableCell><PatientDisciplines disciplines={patient.disciplines} /></TableCell>
                <TableCell><PatientAdherence percent={patient.adherencePct} /></TableCell>
                <TableCell><LastRecord patient={patient} today={today} /></TableCell>
                <TableCell><PatientStatus atRisk={patient.atRisk} /></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <ul role="list" className="grid gap-3 md:grid-cols-2 xl:hidden">
        {patients.map((patient) => (
          <li key={patient.id}>
            <Card className={cn('h-full gap-3 p-4 shadow-none',
              patient.atRisk && 'border-risk bg-risk-soft')}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-36 flex-1">
                  <PatientIdentity patient={patient} />
                </div>
                <PatientStatus atRisk={patient.atRisk} />
              </div>
              <PatientDisciplines disciplines={patient.disciplines} />
              <dl className="grid grid-cols-2 gap-3 border-t pt-2">
                <div className="space-y-1">
                  <dt className="text-sm text-muted-foreground">Adherencia 7 días</dt>
                  <dd><PatientAdherence percent={patient.adherencePct} /></dd>
                </div>
                <div className="space-y-1">
                  <dt className="text-sm text-muted-foreground">Último registro</dt>
                  <dd><LastRecord patient={patient} today={today} /></dd>
                </div>
              </dl>
            </Card>
          </li>
        ))}
      </ul>
    </section>
  )
}

function PatientIdentity({ patient }: { patient: TherapistPatient }) {
  return (
    <div className="flex items-center gap-3">
      <Avatar aria-hidden="true" className="size-9 border">
        <AvatarFallback className="bg-secondary font-semibold text-secondary-foreground">
          {patient.initials.replaceAll('.', '')}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0">
        <Link
          to="/therapist/patients/$id"
          params={{ id: patient.id }}
          className="rounded-sm leading-snug font-semibold wrap-anywhere text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {patient.displayName}
        </Link>
        <p className="text-sm text-muted-foreground">{patient.age} {patient.age === 1 ? 'año' : 'años'}</p>
      </div>
    </div>
  )
}

function PatientDisciplines({ disciplines }: { disciplines: TherapistPatient['disciplines'] }) {
  if (disciplines.length === 0) {
    return <span className="text-base text-muted-foreground">Sin ejercicios activos</span>
  }

  return (
    <div className="flex flex-wrap gap-1.5">
      {disciplines.map((discipline) => {
        const { label, colors, dot } = specialties[discipline]
        return (
          <Badge key={discipline} className={cn('h-7 gap-1.5 px-3 text-sm', colors)}>
            <span aria-hidden="true" className={cn('size-2 rounded-full', dot)} />
            {label}
          </Badge>
        )
      })}
    </div>
  )
}

function PatientAdherence({ percent }: { percent: number }) {
  const colors = adherenceColors(percent)

  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 xl:flex-nowrap xl:gap-3">
      <span className={cn('text-2xl leading-none font-bold tabular-nums xl:w-[5.25rem] xl:shrink-0 xl:text-3xl',
        colors.text)}>
        {percent}%
      </span>
      <div aria-hidden="true" className="h-2 min-w-8 flex-1 rounded-full bg-muted xl:h-3">
        <div className={cn('h-full rounded-full', colors.bar)} style={{ width: `${percent}%` }} />
      </div>
    </div>
  )
}

function LastRecord({ patient, today }: { patient: TherapistPatient; today: string }) {
  const { atRisk, lastCompletedOn } = patient
  const statusColor = atRisk ? 'font-semibold text-risk' : ''
  if (!lastCompletedOn) return <span className={statusColor}>Sin registros</span>

  const date = new Date(`${lastCompletedOn}T00:00:00Z`)
  const daysAgo = (Date.parse(`${today}T00:00:00Z`) - date.getTime()) / 86_400_000
  const label = dateFormatter.format(date)

  return (
    <time dateTime={lastCompletedOn} className={cn('block leading-snug', statusColor)}>
      {daysAgo >= 0 && daysAgo < 7 ? (
        <>
          <span className="block first-letter:uppercase">{relativeDateFormatter.format(-daysAgo, 'day')}</span>
          <span className={cn('block text-sm font-normal', !atRisk && 'text-muted-foreground')}>{label}</span>
        </>
      ) : label}
    </time>
  )
}

function PatientStatus({ atRisk }: { atRisk: boolean }) {
  if (atRisk) {
    return (
      <Badge className="h-8 gap-1.5 border-2 border-risk bg-risk-soft px-2.5 text-sm font-bold text-risk xl:h-9 xl:px-3.5 xl:text-base [&>svg]:size-4!">
        <TriangleAlert aria-hidden="true" />
        En riesgo
      </Badge>
    )
  }

  return (
    <span className="inline-flex min-h-8 items-center gap-1.5 text-sm font-medium text-done xl:text-base">
      <Check aria-hidden="true" className="size-4" />
      Sin alerta
    </span>
  )
}
