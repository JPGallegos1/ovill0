import { createServerFn } from '@tanstack/react-start'
import { requireRole } from '@/lib/auth.server'
import { decryptPatientName } from '@/lib/pii.server'

const disciplines = ['speech', 'ot', 'physio'] as const
type Discipline = (typeof disciplines)[number]

export type TherapistPatient = {
  id: string
  displayName: string
  initials: string
  age: number
  disciplines: Discipline[]
  adherencePct: number
  lastCompletedOn: string | null
  atRisk: boolean
}

type PatientPlanRow = {
  id: string
  full_name_enc: string
  plan: { exercise: { discipline: Discipline } }[]
}

export const listTherapistPatients = createServerFn({ method: 'GET' })
  .validator((input: { patientId: string } | undefined) => {
    if (input === undefined) return undefined
    const uuid = /^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i
    if (typeof input?.patientId !== 'string' || !uuid.test(input.patientId)) {
      throw new Error('El paciente no es válido.')
    }
    return { patientId: input.patientId }
  })
  .handler(async ({ data }) => {
    const { supabase, profile } = await requireRole('therapist')
    const loadError = 'No pudimos cargar tus pacientes.'
    const day = await supabase.rpc('app_today')
    if (day.error || typeof day.data !== 'string') throw new Error(loadError)
    const today = day.data

    const patients: TherapistPatient[] = []
    const pageSize = 100
    let lastPatientId: string | undefined

    // Page by ID to stay below the API row limit and keep the name query bounded.
    while (true) {
      let query = supabase.from('patient_adherence')
        .select('id, display_initials, age, adherence_pct, last_completed_on, at_risk')
        .eq('therapist_id', profile.id)
        .order('id')
        .limit(pageSize)

      if (data) query = query.eq('id', data.patientId)
      if (lastPatientId) query = query.gt('id', lastPatientId)

      const stats = await query
      if (stats.error) throw new Error(loadError)
      if (stats.data.length === 0) break

      const plans = await supabase.from('patients')
        .select('id, full_name_enc, plan:assignments(exercise:exercises!inner(discipline))')
        .eq('therapist_id', profile.id)
        .in('id', stats.data.map((patient) => patient.id))
        .lte('plan.start_date', today)
        .or(`end_date.is.null,end_date.gte.${today}`, { referencedTable: 'plan' })
        .overrideTypes<PatientPlanRow[], { merge: false }>()
      if (plans.error) throw new Error(loadError)

      const plansById = new Map(plans.data.map((patient) => [patient.id, patient]))
      for (const statsRow of stats.data) {
        const patient = plansById.get(statsRow.id)
        if (!patient) continue

        const activeDisciplines = new Set(patient.plan.map(({ exercise }) => exercise.discipline))
        patients.push({
          id: statsRow.id,
          displayName: decryptPatientName(patient.full_name_enc, statsRow.display_initials),
          initials: statsRow.display_initials,
          age: statsRow.age,
          disciplines: disciplines.filter((discipline) => activeDisciplines.has(discipline)),
          adherencePct: statsRow.adherence_pct,
          lastCompletedOn: statsRow.last_completed_on,
          atRisk: statsRow.at_risk,
        })
      }

      if (stats.data.length < pageSize) break
      lastPatientId = stats.data[stats.data.length - 1].id
    }

    patients.sort((a, b) => Number(b.atRisk) - Number(a.atRisk) || a.adherencePct - b.adherencePct)
    return { today, profileName: profile.display_name, patients }
  })
