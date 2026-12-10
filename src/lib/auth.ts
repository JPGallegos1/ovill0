import { redirect } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { getVerifiedProfile, readOwnProfile, redirectForRole } from './auth.server'
import { createSupabaseServerClient, isSupabaseConfigured } from './supabase.server'

export const redirectSignedIn = createServerFn({ method: 'GET' }).handler(async () => {
  if (!isSupabaseConfigured()) return

  const supabase = createSupabaseServerClient()
  const profile = await getVerifiedProfile(supabase)

  if (profile) throw redirectForRole(profile.role)
})

export const signIn = createServerFn({ method: 'POST' })
  .validator((input: FormData) => (input instanceof FormData ? input : null))
  .handler(async ({ data }) => {
    const emailValue = data?.get('email')
    const email = typeof emailValue === 'string' ? emailValue.trim() : ''
    const password = data?.get('password')

    if (!/^[^\s@]+@[^\s@]+$/.test(email)) return { error: 'email' } as const
    if (typeof password !== 'string' || !password) return { error: 'password' } as const
    if (!isSupabaseConfigured()) return { error: 'unavailable' } as const

    const supabase = createSupabaseServerClient()
    const { data: { user }, error } = await supabase.auth.signInWithPassword({ email, password })

    if (error?.status === 429) return { error: 'rateLimit' } as const
    if (error?.status === 400 || error?.status === 401 || error?.status === 403) {
      return { error: 'credentials' } as const
    }
    if (error || !user) return { error: 'unavailable' } as const

    const { profile, unavailable } = await readOwnProfile(supabase, user.id)

    if (!profile) {
      await supabase.auth.signOut({ scope: 'local' })
      return { error: unavailable ? 'unavailable' : 'noProfile' } as const
    }

    throw redirectForRole(profile.role, true)
  })

export const signOut = createServerFn({ method: 'POST' }).handler(async () => {
  if (!isSupabaseConfigured()) throw redirect({ to: '/login', replace: true, reloadDocument: true })

  const supabase = createSupabaseServerClient()
  const { error } = await supabase.auth.signOut({ scope: 'local' })

  if (error) throw new Error('No pudimos cerrar la sesión. Volvé a intentar.')

  throw redirect({ to: '/login', replace: true, reloadDocument: true })
})
