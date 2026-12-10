import { notFound } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { requireRole } from './auth.server'
import { decryptPatientName, decryptPii } from './pii.server'

export type AssignmentFrequency = 'daily' | '3x_week'
type Discipline = 'speech' | 'ot' | 'physio'
type ExerciseRow = { id: string; title: string; discipline: Discipline; duration_min: number }
type AssignmentRow = {
  id: string
  frequency: AssignmentFrequency
  exercise: ExerciseRow
  recent: { id: string }[]
}
type CompletionRow = {
  id: string
  completed_on: string
  note_enc: string | null
  photo_path: string | null
  assignment: { exercise: { title: string } }
}
type AssignmentInput = { patientId: string; exerciseId: string; frequency: AssignmentFrequency }
type AssignmentResult = { ok: true } | { ok: false; message: string }

const uuid = /^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i
const exerciseColumns = 'id, title, discipline, duration_min'
const loadError = 'No pudimos cargar el detalle del paciente.'

function isUuid(value: unknown): value is string {
  return typeof value === 'string' && uuid.test(value)
}

function readNote(value: string | null) {
  if (value === null) return { note: null, noteUnavailable: false }
  try {
    return { note: decryptPii(value), noteUnavailable: false }
  } catch {
    return { note: null, noteUnavailable: true }
  }
}

async function listExercises(supabase: Awaited<ReturnType<typeof requireRole>>['supabase']) {
  const exercises: ExerciseRow[] = []
  const pageSize = 100
  for (let offset = 0; ; offset += pageSize) {
    const page = await supabase.from('exercises')
      .select(exerciseColumns)
      .order('title')
      .order('id')
      .range(offset, offset + pageSize - 1)
      .overrideTypes<ExerciseRow[], { merge: false }>()
    if (page.error) throw new Error(loadError)
    exercises.push(...page.data)
    if (page.data.length < pageSize) return exercises
  }
}

export const getPatient = createServerFn({ method: 'GET' })
  .validator((input: { id: string }) => {
    if (!isUuid(input?.id)) throw notFound()
    return { id: input.id }
  })
  .handler(async ({ data: { id } }) => {
    const { supabase, profile } = await requireRole('therapist')
    const [patient, day] = await Promise.all([
      supabase.from('patients')
        .select('id, full_name_enc, display_initials, age')
        .eq('id', id)
        .eq('therapist_id', profile.id)
        .maybeSingle(),
      supabase.rpc('app_today'),
    ])
    if (patient.error) throw new Error(loadError)
    if (!patient.data) throw notFound()
    if (day.error || typeof day.data !== 'string') throw new Error(loadError)

    // app_today is a Buenos Aires calendar date; do date arithmetic without a timezone shift.
    const today = day.data
    const firstDay = new Date(`${today}T00:00:00Z`)
    firstDay.setUTCDate(firstDay.getUTCDate() - 6)

    const [adherence, plan, history, exercises] = await Promise.all([
      supabase.from('patient_adherence')
        .select('adherence_pct')
        .eq('id', id)
        .eq('therapist_id', profile.id)
        .maybeSingle()
        .overrideTypes<{ adherence_pct: number }, { merge: false }>(),
      supabase.from('assignments')
        .select(`id, frequency, exercise:exercises!inner(${exerciseColumns}), recent:completions(id)`)
        .eq('patient_id', id)
        .gte('recent.completed_on', firstDay.toISOString().slice(0, 10))
        .lte('recent.completed_on', today)
        .order('start_date', { ascending: false })
        .order('id')
        .overrideTypes<AssignmentRow[], { merge: false }>(),
      supabase.from('completions')
        .select('id, completed_on, note_enc, photo_path, assignment:assignments!inner(exercise:exercises!inner(title))')
        .eq('patient_id', id)
        .lte('completed_on', today)
        .order('completed_on', { ascending: false })
        .order('created_at', { ascending: false })
        .order('id')
        .limit(10)
        .overrideTypes<CompletionRow[], { merge: false }>(),
      listExercises(supabase),
    ])
    if (adherence.error || plan.error || history.error) throw new Error(loadError)
    if (!adherence.data) throw notFound()

    return {
      patient: {
        id: patient.data.id,
        displayName: decryptPatientName(patient.data.full_name_enc, patient.data.display_initials),
        initials: patient.data.display_initials,
        age: patient.data.age,
        adherencePct: adherence.data.adherence_pct,
      },
      assignments: plan.data.map(({ id, frequency, exercise, recent }) => ({
        id,
        frequency,
        exercise,
        fulfilledPct: Math.min(100, Math.round(100 * recent.length / (frequency === 'daily' ? 7 : 3))),
      })),
      completions: history.data.map((row) => ({
        id: row.id,
        completedOn: row.completed_on,
        title: row.assignment.exercise.title,
        photoUrl: row.photo_path ? `/completion-photos/${row.id}` : null,
        ...readNote(row.note_enc),
      })),
      exercises,
    }
  })

export type PatientDetail = Awaited<ReturnType<typeof getPatient>>

export const createAssignment = createServerFn({ method: 'POST' })
  .validator((input: AssignmentInput): AssignmentInput => {
    if (!isUuid(input?.patientId)) throw notFound()
    if (!isUuid(input.exerciseId)) throw new Error('El ejercicio no es válido.')
    if (input.frequency !== 'daily' && input.frequency !== '3x_week') {
      throw new Error('La frecuencia no es válida.')
    }
    return { patientId: input.patientId, exerciseId: input.exerciseId, frequency: input.frequency }
  })
  .handler(async ({ data: { patientId, exerciseId, frequency } }): Promise<AssignmentResult> => {
    const { supabase, profile } = await requireRole('therapist')
    const saveError = 'No pudimos asignar el ejercicio. Probá de nuevo.'
    const checkPatient = () => supabase.from('patients')
      .select('id')
      .eq('id', patientId)
      .eq('therapist_id', profile.id)
      .maybeSingle()

    const patient = await checkPatient()
    if (patient.error) return { ok: false, message: saveError }
    if (!patient.data) throw notFound()

    const exercise = await supabase.from('exercises').select('id').eq('id', exerciseId).maybeSingle()
    if (exercise.error) return { ok: false, message: saveError }
    if (!exercise.data) return { ok: false, message: 'Ese ejercicio ya no está disponible.' }

    const { error } = await supabase.from('assignments').insert({
      patient_id: patientId,
      exercise_id: exerciseId,
      frequency,
    })
    if (!error) return { ok: true }
    if (error.code === '42501' || error.code === '23503') {
      const currentPatient = await checkPatient()
      if (!currentPatient.error && !currentPatient.data) throw notFound()
    }
    return { ok: false, message: saveError }
  })
