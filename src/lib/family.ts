import { createServerFn } from '@tanstack/react-start'
import { requireRole } from './auth.server'
import { removeUnattachedPhoto, uploadCompletionPhoto } from './completion-photos.server'
import { decryptPatientName, decryptPii, encryptPii } from './pii.server'

export type FamilyAssignment = {
  id: string
  title: string
  discipline: 'speech' | 'ot' | 'physio'
  durationMin: number
  videoUrl: string | null
  description: string | null
  frequency: 'daily' | '3x_week'
  completion: { createdAt: string; note: string | null; photoUrl: string | null } | null
}

type AssignmentRow = {
  id: string
  frequency: FamilyAssignment['frequency']
  exercise: {
    title: string
    discipline: FamilyAssignment['discipline']
    duration_min: number
    video_url: string | null
    description: string | null
  }
}

function mondayOf(date: string) {
  const day = new Date(`${date}T00:00:00Z`)
  day.setUTCDate(day.getUTCDate() - (day.getUTCDay() + 6) % 7)
  return day.toISOString().slice(0, 10)
}

export const getTodayForFamily = createServerFn({ method: 'GET' }).handler(async () => {
  const { supabase, profile } = await requireRole('family')
  const [dayResult, patientResult] = await Promise.all([
    supabase.rpc('app_today'),
    supabase.from('patients')
      .select('id, full_name_enc, display_initials')
      .eq('family_id', profile.id)
      .maybeSingle(),
  ])

  const today = dayResult.data
  if (dayResult.error || typeof today !== 'string' || patientResult.error) {
    throw new Error('No pudimos cargar los ejercicios de hoy.')
  }

  const patient = patientResult.data
  const assignments: FamilyAssignment[] = []
  if (!patient) return { today, patient: null, assignments, profileName: profile.display_name }

  const [plan, history] = await Promise.all([
    supabase.from('assignments')
      .select('id, frequency, exercise:exercises!inner(title, discipline, duration_min, video_url, description)')
      .eq('patient_id', patient.id)
      .lte('start_date', today)
      .or(`end_date.is.null,end_date.gte.${today}`)
      .order('start_date')
      .order('id')
      .overrideTypes<AssignmentRow[], { merge: false }>(),
    supabase.from('completions')
      .select('id, assignment_id, completed_on, created_at, note_enc, photo_path')
      .eq('patient_id', patient.id)
      .gte('completed_on', mondayOf(today))
      .lte('completed_on', today),
  ])
  if (plan.error || history.error) throw new Error('No pudimos cargar los ejercicios de hoy.')

  for (const { id, frequency, exercise } of plan.data) {
    const completions = history.data.filter((completion) => completion.assignment_id === id)
    const completedToday = completions.find((completion) => completion.completed_on === today)
    if (!completedToday && frequency === '3x_week' && completions.length >= 3) continue

    assignments.push({
      id,
      title: exercise.title,
      discipline: exercise.discipline,
      durationMin: exercise.duration_min,
      videoUrl: exercise.video_url,
      description: exercise.description,
      frequency,
      completion: completedToday ? {
        createdAt: completedToday.created_at,
        note: completedToday.note_enc ? decryptPii(completedToday.note_enc) : null,
        photoUrl: completedToday.photo_path ? `/completion-photos/${completedToday.id}` : null,
      } : null,
    })
  }

  return {
    today,
    patient: { id: patient.id, name: decryptPatientName(patient.full_name_enc, patient.display_initials) },
    assignments,
    profileName: profile.display_name,
  }
})

type CompletionResult = { ok: true } | { ok: false; message: string; alreadyCompleted?: boolean }

function validateCompletion(input: FormData) {
  const uuid = /^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i
  const assignmentId = input instanceof FormData ? input.get('assignmentId') : null
  const note = (input instanceof FormData ? input.get('note') : null) ?? undefined
  const photo = input instanceof FormData ? input.get('photo') : null

  if (typeof assignmentId !== 'string' || !uuid.test(assignmentId)) {
    throw new Error('El ejercicio no es válido.')
  }
  if (note !== undefined && (typeof note !== 'string' || note.length > 1000)) {
    throw new Error('La nota puede tener hasta 1000 caracteres.')
  }
  if (photo !== null && !(photo instanceof File)) {
    throw new Error('Elegí una foto válida.')
  }
  return { assignmentId, note: note?.trim(), photo }
}

export const createCompletion = createServerFn({ method: 'POST' })
  .validator(validateCompletion)
  .handler(async ({ data }): Promise<CompletionResult> => {
    const { supabase } = await requireRole('family')
    const assignment = await supabase.from('assignments')
      .select('patient_id')
      .eq('id', data.assignmentId)
      .maybeSingle()

    if (assignment.error) return { ok: false, message: 'No pudimos buscar el ejercicio. Probá de nuevo.' }
    if (!assignment.data) return { ok: false, message: 'Ese ejercicio ya no está disponible.' }

    let note: string | null = null
    if (data.note) {
      try {
        note = encryptPii(data.note)
      } catch {
        return { ok: false, message: 'No pudimos guardar la nota. Probá de nuevo o registrá el ejercicio sin nota.' }
      }
    }

    let photoPath: string | undefined
    if (data.photo) {
      try {
        photoPath = await uploadCompletionPhoto(assignment.data.patient_id, data.photo)
      } catch {
        return { ok: false, message: 'No pudimos adjuntar la foto. Elegí una foto JPG, PNG o WebP de hasta 3 MB y volvé a intentar.' }
      }
    }

    const { error, status } = await supabase.from('completions').insert({
      assignment_id: data.assignmentId,
      patient_id: assignment.data.patient_id,
      note_enc: note,
      ...(photoPath ? { photo_path: photoPath } : {}),
    })

    if (!error) return { ok: true }
    // A transport/5xx failure may hide a successful insert. Never delete photos in that case.
    if (photoPath && status >= 400 && status < 500) {
      await removeUnattachedPhoto(photoPath).catch(() => {})
    }
    if (error.code === '23505') {
      return { ok: false, alreadyCompleted: true, message: 'Ese ejercicio ya está registrado hoy.' }
    }
    if (error.code === '23514') return { ok: false, message: 'Ese ejercicio ya no está pendiente.' }
    return { ok: false, message: 'No pudimos registrar el ejercicio. Probá de nuevo.' }
  })
