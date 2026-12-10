// On an existing demo DB, run before 20261210000002_secure_patient_pii.sql:
// node --env-file=.env scripts/encrypt-patient-names.mjs (Node 22.18+)
// Use the same PII_ENCRYPTION_KEY as the app and existing notes.
import pg from 'pg'
import { decryptPii, encryptPii } from '../src/lib/pii.server.ts'

async function encryptPatientNames(db) {
  // Coordinate with the seed and block other patient writes until the backfill commits.
  await db.query(`select pg_advisory_xact_lock(hashtextextended('ovillo:seed-demo-v1', 0))`)
  await db.query('lock table public.patients in share row exclusive mode')
  const { rows } = await db.query(`
    select p.id, p.full_name_enc,
      (family.raw_app_meta_data ->> 'ovillo_seed' = 'ovillo-demo-v1'
       and therapist.raw_app_meta_data ->> 'ovillo_seed' = 'ovillo-demo-v1') as demo
    from public.patients p
    join auth.users family on family.id = p.family_id
    join auth.users therapist on therapist.id = p.therapist_id
  `)

  let updated = 0
  for (const { id, full_name_enc: name, demo } of rows) {
    if (name.startsWith('v1:')) {
      try {
        if (decryptPii(name).trim()) continue
      } catch {
        throw new Error('A stored patient name could not be authenticated. Check the encryption key and stored format.')
      }
      throw new Error('A stored patient name decrypts to an empty value.')
    }

    if (!demo || !name.trim() || /^v\d+:/i.test(name)) {
      throw new Error('Found a patient name that is not plaintext from a managed demo account.')
    }

    await db.query('update public.patients set full_name_enc = $1 where id = $2', [encryptPii(name), id])
    updated++
  }
  return updated
}

async function main() {
  const databaseUrl = process.env.DATABASE_URL
  if (!databaseUrl) throw new Error('Missing DATABASE_URL')

  const db = new pg.Client({ connectionString: databaseUrl })
  await db.connect()
  try {
    await db.query('begin')
    const updated = await encryptPatientNames(db)
    await db.query('commit')
    console.log(`Encrypted ${updated} existing demo patient name(s).`)
  } catch (error) {
    await db.query('rollback')
    throw error
  } finally {
    await db.end()
  }
}

main().catch((error) => {
  console.error(`Patient name backfill failed: ${error.message}`)
  process.exitCode = 1
})
