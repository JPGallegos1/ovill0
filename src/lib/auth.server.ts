import '@tanstack/react-start/server-only'

import { redirect } from '@tanstack/react-router'
import { createSupabaseServerClient, isSupabaseConfigured } from './supabase.server'

type Role = 'therapist' | 'family'
type Profile = { id: string; role: Role; display_name: string }
type Supabase = ReturnType<typeof createSupabaseServerClient>

export function redirectForRole(role: Role, reloadDocument = false) {
  return redirect({
    href: role === 'family' ? '/family' : '/therapist',
    replace: true,
    reloadDocument,
  })
}

export async function readOwnProfile(supabase: Supabase, userId: string) {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, role, display_name')
    .eq('id', userId)
    .maybeSingle()

  const profile: Profile | null =
    !error && data && (data.role === 'therapist' || data.role === 'family')
      ? { id: data.id, role: data.role, display_name: data.display_name }
      : null

  return { profile, unavailable: error !== null }
}

export async function getVerifiedProfile(supabase: Supabase) {
  const { data: { user }, error } = await supabase.auth.getUser()

  if (error || !user) return null

  const { profile } = await readOwnProfile(supabase, user.id)
  return profile
}

export async function requireRole(role: Role) {
  if (!isSupabaseConfigured()) throw redirect({ to: '/login', replace: true })

  const supabase = createSupabaseServerClient()
  const profile = await getVerifiedProfile(supabase)

  if (!profile) throw redirect({ to: '/login', replace: true })
  if (profile.role !== role) throw redirectForRole(profile.role)

  return { supabase, profile }
}
