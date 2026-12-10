import { isNotFound, useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { CompletionPhotoLink } from '@/components/completion-photo-link'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { createAssignment } from '@/lib/patient'
import type { AssignmentFrequency, PatientDetail } from '@/lib/patient'
import { cn } from '@/lib/utils'

type Discipline = PatientDetail['exercises'][number]['discipline']
const disciplines: Discipline[] = ['speech', 'ot', 'physio']
const specialties = {
  speech: { label: 'Fonoaudiología', colors: 'bg-fono-soft text-fono', dot: 'bg-fono-solid' },
  ot: { label: 'Terapia ocupacional', colors: 'bg-to-soft text-to', dot: 'bg-to-solid' },
  physio: { label: 'Kinesiología', colors: 'bg-kine-soft text-kine', dot: 'bg-kine-solid' },
} satisfies Record<Discipline, { label: string; colors: string; dot: string }>
const frequencies = {
  daily: 'Todos los días',
  '3x_week': '3 veces por semana',
} satisfies Record<AssignmentFrequency, string>

const dateFormatter = new Intl.DateTimeFormat('es-AR', { dateStyle: 'medium', timeZone: 'UTC' })

function SpecialtyBadge({ discipline }: { discipline: Discipline }) {
  const { label, colors, dot } = specialties[discipline]
  return (
    <Badge className={cn('h-7 gap-1.5 px-3 text-sm', colors)}>
      <span aria-hidden="true" className={cn('size-2 rounded-full', dot)} />
      {label}
    </Badge>
  )
}

export function PatientAssignments({ assignments }: { assignments: PatientDetail['assignments'] }) {
  return (
    <section aria-labelledby="patient-assignments" className="min-w-0">
      <Card className="h-full gap-0 overflow-hidden p-0 shadow-none">
        <h2 id="patient-assignments" className="px-4 pt-5 pb-4 text-xl font-semibold lg:px-6 lg:pt-6 lg:text-2xl">
          Ejercicios asignados
        </h2>
        {assignments.length === 0 ? (
          <p className="px-4 pb-5 text-muted-foreground lg:px-6">Todavía no hay ejercicios asignados.</p>
        ) : (
          <>
            <div className="hidden lg:block">
              <Table aria-labelledby="patient-assignments" className="text-base">
                <TableHeader>
                  <TableRow className="hover:bg-card">
                    <TableHead scope="col" className="h-12 pl-6">Ejercicio</TableHead>
                    <TableHead scope="col" className="h-12">Especialidad</TableHead>
                    <TableHead scope="col" className="h-12">Frecuencia</TableHead>
                    <TableHead scope="col" className="h-12 pr-6">
                      Cumplido<span className="sr-only"> en los últimos 7 días</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {assignments.map(({ id, exercise, frequency, fulfilledPct }) => (
                    <TableRow key={id} className="h-[68px] hover:bg-card">
                      <th scope="row" className="py-3 pr-2 pl-6 text-left align-middle font-semibold wrap-anywhere">
                        {exercise.title}
                      </th>
                      <TableCell><SpecialtyBadge discipline={exercise.discipline} /></TableCell>
                      <TableCell className="whitespace-normal">{frequencies[frequency]} · {exercise.duration_min} min</TableCell>
                      <TableCell className="pr-6 text-xl font-bold tabular-nums">{fulfilledPct}%</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <ul role="list" className="divide-y border-t lg:hidden">
              {assignments.map(({ id, exercise, frequency, fulfilledPct }) => (
                <li key={id} className="space-y-2 px-4 py-4">
                  <p className="font-semibold wrap-anywhere">{exercise.title}</p>
                  <SpecialtyBadge discipline={exercise.discipline} />
                  <p className="text-muted-foreground">{frequencies[frequency]} · {exercise.duration_min} min</p>
                  <p className="text-sm text-muted-foreground">
                    <span className="font-bold text-foreground tabular-nums">{fulfilledPct}%</span> cumplido en los últimos 7 días
                  </p>
                </li>
              ))}
            </ul>
          </>
        )}
      </Card>
    </section>
  )
}

export function PatientCompletionHistory({ completions }: { completions: PatientDetail['completions'] }) {
  return (
    <section aria-labelledby="patient-history">
      <Card className="gap-0 p-0 shadow-none">
        <h2 id="patient-history" className="px-4 pt-5 pb-4 text-xl font-semibold lg:px-6 lg:pt-6 lg:text-2xl">
          Registros recientes
        </h2>
        {completions.length === 0 ? (
          <p className="px-4 pb-5 text-muted-foreground lg:px-6">Todavía no hay registros de la familia.</p>
        ) : (
          <ul role="list" className="divide-y border-t">
            {completions.map(({ id, completedOn, title, note, noteUnavailable, photoUrl }) => (
              <li key={id} className="space-y-1 px-4 py-3 lg:px-6">
                <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                  <p className="font-semibold wrap-anywhere">{title}</p>
                  <time dateTime={completedOn} className="text-sm text-muted-foreground lg:text-base">
                    {dateFormatter.format(new Date(`${completedOn}T00:00:00Z`))}
                  </time>
                </div>
                {note !== null && <p className="max-w-[70ch] wrap-anywhere whitespace-pre-wrap">{note}</p>}
                {noteUnavailable && <p className="text-muted-foreground">No pudimos leer la nota de este registro.</p>}
                {photoUrl && <CompletionPhotoLink href={photoUrl} />}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </section>
  )
}

const selectTriggerClass = 'w-full rounded-lg bg-card text-base shadow-none data-[size=default]:h-12'
const selectItemClass = 'min-h-11 text-base wrap-anywhere'
const selectContentClass = 'max-w-(--radix-select-trigger-width) motion-reduce:animate-none'

export function PatientAssignmentForm({
  patientId,
  exercises,
}: {
  patientId: string
  exercises: PatientDetail['exercises']
}) {
  const router = useRouter()
  const assign = useServerFn(createAssignment)
  const availableDisciplines = disciplines.filter((discipline) => exercises.some((exercise) => exercise.discipline === discipline))
  const [selectedDiscipline, setSelectedDiscipline] = useState<string>(availableDisciplines[0] ?? '')
  const [selectedExerciseId, setSelectedExerciseId] = useState('')
  const [frequency, setFrequency] = useState<AssignmentFrequency>('daily')
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState<{ kind: 'error' | 'success'; message: string } | null>(null)

  const discipline = availableDisciplines.find((value) => value === selectedDiscipline) ?? availableDisciplines[0] ?? ''
  const matchingExercises = exercises.filter((exercise) => exercise.discipline === discipline)
  const exerciseId = matchingExercises.find((exercise) => exercise.id === selectedExerciseId)?.id ?? ''

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving || !exerciseId) return

    setSaving(true)
    setFeedback(null)
    let saved = false
    try {
      const result = await assign({ data: { patientId, exerciseId, frequency } })
      if (!result?.ok) {
        if (result) setFeedback({ kind: 'error', message: result.message })
        return
      }
      saved = true
      setSelectedExerciseId('')
      await router.invalidate({ sync: true })
      setFeedback({ kind: 'success', message: 'Ejercicio asignado.' })
    } catch (error) {
      if (isNotFound(error)) await router.invalidate({ sync: true })
      setFeedback({
        kind: 'error',
        message: saved ? 'El ejercicio se asignó, pero no pudimos actualizar el detalle.' : 'No pudimos asignar el ejercicio. Probá de nuevo.',
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <section aria-labelledby="patient-assign" className="min-w-0">
      <Card className="gap-4 p-4 shadow-none xl:h-full">
        <div className="space-y-1">
          <h2 id="patient-assign" className="text-xl font-semibold lg:text-2xl">Asignar ejercicio</h2>
          <p className="text-muted-foreground">
            {exercises.length ? 'Elegí uno de la biblioteca.' : 'Todavía no hay ejercicios en la biblioteca.'}
          </p>
        </div>
        {exercises.length > 0 && (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <Label htmlFor="assignment-discipline" className="text-base">Especialidad</Label>
              <Select
                value={discipline}
                disabled={saving}
                onValueChange={(value) => {
                  setSelectedDiscipline(value)
                  setSelectedExerciseId('')
                  setFeedback(null)
                }}
              >
                <SelectTrigger id="assignment-discipline" className={selectTriggerClass}><SelectValue /></SelectTrigger>
                <SelectContent position="popper" className={selectContentClass}>
                  {availableDisciplines.map((value) => (
                    <SelectItem key={value} value={value} className={selectItemClass}>{specialties[value].label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="assignment-exercise" className="text-base">Ejercicio</Label>
              <Select
                value={exerciseId}
                disabled={saving}
                onValueChange={(value) => {
                  setSelectedExerciseId(value)
                  setFeedback(null)
                }}
              >
                <SelectTrigger id="assignment-exercise" className={selectTriggerClass}>
                  <SelectValue placeholder="Elegí un ejercicio" />
                </SelectTrigger>
                <SelectContent position="popper" className={selectContentClass}>
                  {matchingExercises.map((exercise) => (
                    <SelectItem key={exercise.id} value={exercise.id} className={selectItemClass}>{exercise.title}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="assignment-frequency" className="text-base">Frecuencia</Label>
              <Select
                value={frequency}
                disabled={saving}
                onValueChange={(value: AssignmentFrequency) => {
                  setFrequency(value)
                  setFeedback(null)
                }}
              >
                <SelectTrigger id="assignment-frequency" className={selectTriggerClass}><SelectValue /></SelectTrigger>
                <SelectContent position="popper" className={selectContentClass}>
                  <SelectItem value="daily" className={selectItemClass}>{frequencies.daily}</SelectItem>
                  <SelectItem value="3x_week" className={selectItemClass}>{frequencies['3x_week']}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button
              type="submit"
              aria-disabled={saving || !exerciseId}
              className="h-12 w-full touch-manipulation rounded-lg text-base font-semibold select-none active:bg-primary-hover aria-disabled:opacity-50"
            >
              {saving ? 'Asignando…' : 'Asignar'}
            </Button>
            <p role="status" className={cn('text-done', feedback?.kind !== 'success' && 'sr-only')}>
              {feedback?.kind === 'success' && feedback.message}
            </p>
            <p role="alert" className={cn('text-risk', feedback?.kind !== 'error' && 'sr-only')}>
              {feedback?.kind === 'error' && feedback.message}
            </p>
          </form>
        )}
      </Card>
    </section>
  )
}
