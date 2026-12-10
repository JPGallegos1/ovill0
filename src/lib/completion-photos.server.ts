import '@tanstack/react-start/server-only'

import { randomUUID } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'
import { getVerifiedProfile } from './auth.server'
import { createSupabaseServerClient, isSupabaseConfigured } from './supabase.server'

const bucket = 'family-photos'
const maxPhotoBytes = 3_000_000
const uuid = /^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i
const extensions = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}

function detectPhotoType(bytes: Buffer) {
  if ([0xff, 0xd8, 0xff].every((byte, index) => bytes[index] === byte)) {
    return 'image/jpeg'
  }
  if ([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((byte, index) => bytes[index] === byte)) {
    return 'image/png'
  }
  const webpChunk = bytes.toString('latin1', 12, 16)
  if (
    bytes.length >= 20 &&
    bytes.toString('latin1', 0, 4) === 'RIFF' &&
    bytes.readUInt32LE(4) === bytes.length - 8 &&
    bytes.toString('latin1', 8, 12) === 'WEBP' &&
    ['VP8 ', 'VP8L', 'VP8X'].includes(webpChunk)
  ) {
    return 'image/webp'
  }
  return null
}

function privilegedPhotoStorage() {
  const url = import.meta.env.VITE_SUPABASE_URL
  const key = process.env.SUPABASE_SECRET_KEY
  if (!url || !key) throw new Error('No pudimos acceder al almacenamiento de fotos.')

  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  }).storage.from(bucket)
}

// The caller must authenticate the family and look up the assignment under RLS.
export async function uploadCompletionPhoto(patientId: string, photo: File): Promise<string> {
  if (!uuid.test(patientId)) throw new Error('El paciente no es válido.')
  if (photo.size === 0 || photo.size > maxPhotoBytes) {
    throw new Error('Elegí una foto de hasta 3 MB.')
  }

  const contents = await photo.arrayBuffer()
  const contentType = detectPhotoType(Buffer.from(contents))
  if (!contentType || contentType !== photo.type) {
    throw new Error('La foto debe estar en formato JPG, PNG o WebP.')
  }

  const path = `${patientId.toLowerCase()}/${randomUUID()}.${extensions[contentType]}`
  const { error } = await privilegedPhotoStorage().upload(path, contents, {
    contentType,
    cacheControl: '0',
    upsert: false,
  })
  if (error) throw new Error('No pudimos guardar la foto. Probá de nuevo.')

  return path
}

// Only pass the path returned by uploadCompletionPhoto after a definitive insert failure.
export async function removeUnattachedPhoto(path: string): Promise<void> {
  const { error } = await privilegedPhotoStorage().remove([path])
  if (error) throw new Error('No pudimos eliminar la foto sin registrar.')
}

const photoHeaders = {
  'Cache-Control': 'private, no-store',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'X-Content-Type-Options': 'nosniff',
}

export async function downloadCompletionPhoto(completionId: string): Promise<Response> {
  const notFound = () => new Response(null, { status: 404, headers: photoHeaders })
  if (!uuid.test(completionId) || !isSupabaseConfigured()) return notFound()

  const supabase = createSupabaseServerClient()
  if (!(await getVerifiedProfile(supabase))) return notFound()

  const completion = await supabase.from('completions')
    .select('photo_path')
    .eq('id', completionId)
    .maybeSingle()
  const path = completion.data?.photo_path
  if (completion.error || !path) return notFound()

  const { data, error } = await supabase.storage.from(bucket).download(path, {}, { cache: 'no-store' })
  if (error || !Object.hasOwn(extensions, data.type)) return notFound()

  return new Response(data, {
    headers: { ...photoHeaders, 'Content-Type': data.type },
  })
}
