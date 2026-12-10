// Node 22.18+: node --env-file=.env scripts/seed-demo.mjs (after migrations).
// Requires SUPABASE_SECRET_KEY, DATABASE_URL, DEMO_PASSWORD, PII_ENCRYPTION_KEY
// and the matching VITE_SUPABASE_URL (or SUPABASE_URL).
import { createHash, randomBytes } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'
import pg from 'pg'
import { encryptPii } from '../src/lib/pii.server.ts'

const seedMarker = 'ovillo-demo-v1'
const therapist = {
  email: 'terapeuta@ovillo.demo',
  displayName: 'Lic. Laura Pérez',
}

// All names and document identifiers in this script are synthetic.
const patients = [
  { key: 1, slug: 'tomas', name: 'Tomás Gómez', initials: 'T.G.', age: 4 },
  { key: 2, slug: 'martina', name: 'Martina Díaz', initials: 'M.D.', age: 5 },
  { key: 3, slug: 'julia', name: 'Julia Torres', initials: 'J.T.', age: 6 },
  { key: 4, slug: 'nicolas', name: 'Nicolás Ríos', initials: 'N.R.', age: 7 },
]

const exercises = [
  { key: 1, title: 'Soplar velitas', discipline: 'speech', minutes: 4, description: 'Imaginá las velitas de una torta y soplá suave para apagarlas.' },
  { key: 2, title: 'Encastre de formas', discipline: 'ot', minutes: 5, description: 'Buscá dónde encajan el círculo, el cuadrado y el triángulo.' },
  { key: 3, title: 'Caminar en línea', discipline: 'physio', minutes: 5, description: 'Recorré una línea en el piso a tu ritmo, paso a paso.' },
  { key: 4, title: 'Hacer eco de sonidos', discipline: 'speech', minutes: 3, description: 'Jugá a repetir los sonidos que hace la persona que te acompaña.' },
  { key: 5, title: 'Separar por colores', discipline: 'ot', minutes: 6, description: 'Armá grupos con objetos del mismo color.' },
  { key: 6, title: 'Pasar la pelota', discipline: 'physio', minutes: 5, description: 'Sentate enfrente de tu acompañante y rueden la pelota de un lado al otro.' },
]
// Self-hosted synthetic playback placeholder until exercise videos are ready.
const placeholderVideo = '/video-demo.mp4'

const assignments = [
  { key: 1, patient: 1, exercise: 1, frequency: 'daily', daysAgo: [0, 1, 2, 3, 4, 5, 6] },
  { key: 2, patient: 1, exercise: 2, frequency: 'daily', daysAgo: [1, 2, 3, 4, 5, 6] },
  { key: 3, patient: 2, exercise: 3, frequency: 'daily', daysAgo: [4, 5, 6] },
  { key: 4, patient: 3, exercise: 4, frequency: 'daily', daysAgo: [0, 2, 5] },
  { key: 5, patient: 3, exercise: 5, frequency: '3x_week', daysAgo: [] },
  { key: 6, patient: 4, exercise: 6, frequency: 'daily', daysAgo: [2, 5] },
]

// Explicit fixture keys keep existing IDs stable on rerun or when extending this list.
function fixtureId(collection, key) {
  const suffix = String(collection * 100 + key).padStart(12, '0')
  return `3218b092-0137-45da-9cf3-${suffix}`
}

function hashDemoDocument(key) {
  const salt = randomBytes(16)
  const digest = createHash('sha256').update(salt).update(`OVILLO-DEMO-DOCUMENT-${key}`).digest('hex')
  return `sha256:${salt.toString('hex')}:${digest}`
}

function requiredEnv(name) {
  const value = process.env[name]
  if (!value) throw new Error(`Missing ${name}`)
  return value
}

async function ensureAccount(db, auth, password, { email, displayName, role }) {
  const { rows } = await db.query(
    `select id, raw_app_meta_data ->> 'ovillo_seed' as seed
     from auth.users where lower(email) = $1`,
    [email],
  )
  if (rows.length > 1 || (rows[0] && rows[0].seed !== seedMarker)) {
    throw new Error(`Refusing to reuse an unmanaged Auth account: ${email}`)
  }

  let userId = rows[0]?.id
  if (!userId) {
    const { data, error } = await auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      app_metadata: { ovillo_seed: seedMarker },
    })
    if (error || !data.user) {
      throw new Error(`Could not create demo Auth account ${email}: ${error?.message ?? 'missing user'}`)
    }
    userId = data.user.id
  }

  const account = await db.query(
    `select 1 from auth.users
     where id = $1 and lower(email) = $2 and raw_app_meta_data ->> 'ovillo_seed' = $3`,
    [userId, email, seedMarker],
  )
  if (account.rowCount !== 1) {
    throw new Error('The Auth URL and DATABASE_URL must point to the same project')
  }

  await db.query(
    `insert into public.profiles (id, display_name, role)
     values ($1, $2, $3) on conflict (id) do nothing`,
    [userId, displayName, role],
  )
  const profile = await db.query('select 1 from public.profiles where id = $1 and role = $2', [userId, role])
  if (profile.rowCount !== 1) throw new Error(`Existing demo profile has a different role: ${email}`)
  return userId
}

async function seed(db, auth, password) {
  // Check encryption before creating Auth accounts, which are outside this transaction.
  const patientRecords = patients.map(({ name, ...patient }) => ({
    ...patient,
    encryptedName: encryptPii(name),
    documentHash: hashDemoDocument(patient.key),
  }))

  // Serialize seed runs, and use the same Buenos Aires day for every fixture.
  await db.query(`select pg_advisory_xact_lock(hashtextextended('ovillo:seed-demo-v1', 0))`)
  const { rows: [{ today }] } = await db.query('select public.app_today()::text as today')
  const therapistId = await ensureAccount(db, auth, password, { ...therapist, role: 'therapist' })

  for (const patient of patientRecords) {
    const patientId = fixtureId(1, patient.key)
    const familyId = await ensureAccount(db, auth, password, {
      email: `familia.${patient.slug}@ovillo.demo`,
      displayName: `Familia ${patient.initials}`,
      role: 'family',
    })
    await db.query(
      `insert into public.patients (id, family_id, therapist_id, full_name_enc, display_initials, age, document_hash)
       values ($1, $2, $3, $4, $5, $6, $7)
       on conflict (id) do update set document_hash = excluded.document_hash
       where patients.document_hash is null
         and patients.family_id = excluded.family_id and patients.therapist_id = excluded.therapist_id`,
      [patientId, familyId, therapistId, patient.encryptedName, patient.initials, patient.age, patient.documentHash],
    )
    const existing = await db.query(
      'select 1 from public.patients where id = $1 and family_id = $2 and therapist_id = $3',
      [patientId, familyId, therapistId],
    )
    if (existing.rowCount !== 1) throw new Error(`Demo patient ownership differs for ${patient.slug}`)
  }

  for (const exercise of exercises) {
    await db.query(
      `insert into public.exercises (id, title, discipline, duration_min, description, video_url)
       values ($1, $2, $3, $4, $5, $6) on conflict (id) do nothing`,
      [fixtureId(2, exercise.key), exercise.title, exercise.discipline, exercise.minutes, exercise.description, placeholderVideo],
    )
  }

  for (const assignment of assignments) {
    const assignmentId = fixtureId(3, assignment.key)
    const patientId = fixtureId(1, assignment.patient)
    const exerciseId = fixtureId(2, assignment.exercise)
    await db.query(
      `insert into public.assignments (id, patient_id, exercise_id, frequency, start_date)
       values ($1, $2, $3, $4, $5::date - 6) on conflict (id) do nothing`,
      [assignmentId, patientId, exerciseId, assignment.frequency, today],
    )
    const existing = await db.query(
      'select 1 from public.assignments where id = $1 and patient_id = $2 and exercise_id = $3 and frequency = $4',
      [assignmentId, patientId, exerciseId, assignment.frequency],
    )
    if (existing.rowCount !== 1) throw new Error(`Demo assignment ${assignment.key} does not match the fixture`)

    // Preserve any existing records, including those created during a previous demo.
    await db.query(
      `insert into public.completions (assignment_id, patient_id, completed_on)
       select $1::uuid, $2::uuid, $3::date - days_ago from unnest($4::integer[]) as history(days_ago)
       on conflict (assignment_id, completed_on) do nothing`,
      [assignmentId, patientId, today, assignment.daysAgo],
    )
  }
  return today
}

async function main() {
  const url = process.env.SUPABASE_URL || requiredEnv('VITE_SUPABASE_URL')
  const secret = requiredEnv('SUPABASE_SECRET_KEY')
  const password = requiredEnv('DEMO_PASSWORD')
  const databaseUrl = requiredEnv('DATABASE_URL')
  const supabase = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } })
  const db = new pg.Client({ connectionString: databaseUrl })
  await db.connect()
  try {
    await db.query('begin')
    const today = await seed(db, supabase.auth, password)
    await db.query('commit')
    console.log(`Synthetic Ovillo demo seeded for ${today} (Buenos Aires).`)
  } catch (error) {
    await db.query('rollback')
    throw error
  } finally {
    await db.end()
  }
}

main().catch((error) => {
  console.error(`Demo seed failed: ${error.message}`)
  process.exitCode = 1
})
