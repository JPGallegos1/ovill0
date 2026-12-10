import { RealtimeClient } from '@supabase/supabase-js'
import { isRedirect } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { requireRole } from '@/lib/auth.server'

export const getTherapistRealtimeToken = createServerFn({ method: 'POST' }).handler(async () => {
  const { supabase, profile } = await requireRole('therapist')
  const { data: { session } } = await supabase.auth.getSession()
  const tokenError = 'No pudimos conectar las actualizaciones en vivo.'
  if (!session) throw new Error(tokenError)

  // The SSR cookie can supply a token, but only verified claims can authorize it.
  const { data } = await supabase.auth.getClaims(session.access_token)
  const claims = data?.claims
  if (!claims || claims.sub !== profile.id || claims.role !== 'authenticated') {
    throw new Error(tokenError)
  }
  const expiresInMs = claims.exp * 1000 - Date.now()
  if (!Number.isFinite(expiresInMs) || expiresInMs <= 0) throw new Error(tokenError)

  return { accessToken: session.access_token, expiresInMs }
})

type TherapistRealtimeCallbacks = {
  onPatientChange: (patientId: string) => void
  onLiveChange: (isLive: boolean) => void
}

export function subscribeToTherapistChanges({
  onPatientChange,
  onLiveChange,
}: TherapistRealtimeCallbacks) {
  const url = import.meta.env.VITE_SUPABASE_URL
  const apikey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
  if (!url || !apikey) return () => {}

  const endpoint = new URL(`${url.replace(/\/+$/, '')}/realtime/v1`)
  endpoint.protocol = endpoint.protocol.replace(/^http/, 'ws')

  const retryDelay = 5_000
  const renewBeforeExpiry = 60_000
  let client: RealtimeClient | undefined
  let request: AbortController | undefined
  let timer: number | undefined
  let renewAt = Infinity
  let expiresAt = 0
  let disposed = false

  function disconnect() {
    const socket = client
    client = undefined
    if (!disposed) onLiveChange(false)
    if (socket) {
      void socket.disconnect().then(() => socket.removeAllChannels()).catch(() => {})
    }
  }

  function scheduleRenewal(delay: number) {
    window.clearTimeout(timer)
    renewAt = Date.now() + delay
    timer = window.setTimeout(() => void authorize(), delay)
  }

  async function authorize() {
    if (disposed) return
    if (client && expiresAt <= Date.now()) disconnect()
    if (request) return

    window.clearTimeout(timer)
    const controller = new AbortController()
    request = controller
    const timeout = window.setTimeout(() => controller.abort(), 15_000)
    const requestedAt = Date.now()
    try {
      const { accessToken, expiresInMs } = await getTherapistRealtimeToken({ signal: controller.signal })
      if (disposed) return
      const remaining = requestedAt + expiresInMs - Date.now()
      if (controller.signal.aborted || remaining <= 0) throw new Error('Realtime token expired')

      const existing = client
      // Realtime-only client: no browser auth session, refresh token, or persistence.
      const socket = existing ?? new RealtimeClient(endpoint.href, { params: { apikey } })
      await socket.setAuth(accessToken)
      if (disposed) return
      expiresAt = requestedAt + expiresInMs
      if (!existing) {
        client = socket
        const patientChanged = ({ new: row }: { new: { patient_id?: unknown } }) => {
          if (client === socket && Date.now() < expiresAt && typeof row.patient_id === 'string') {
            onPatientChange(row.patient_id)
          }
        }
        socket.channel('therapist-patients', { config: { postgres_changes_options: { wait: true } } })
          .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'completions' }, patientChanged)
          .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'assignments' }, patientChanged)
          .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'assignments' }, patientChanged)
          .subscribe((status) => {
            if (client !== socket) return
            // The SDK rejoins after errors/timeouts, but a server-closed channel won't rejoin.
            if (status === 'CLOSED') {
              disconnect()
              scheduleRenewal(retryDelay)
              return
            }
            onLiveChange(status === 'SUBSCRIBED' && Date.now() < expiresAt)
          })
      }
      // SSR Auth refreshes cookies when their access token is close to expiring.
      scheduleRenewal(Math.min(remaining, Math.max(retryDelay, remaining - renewBeforeExpiry)))
    } catch (error) {
      if (disposed) return
      disconnect()
      renewAt = Infinity
      if (!isRedirect(error)) scheduleRenewal(retryDelay)
    } finally {
      window.clearTimeout(timeout)
      request = undefined
    }
  }

  function renewOnReturn() {
    if (document.visibilityState === 'visible' && Date.now() >= renewAt) void authorize()
  }

  document.addEventListener('visibilitychange', renewOnReturn)
  void authorize()
  return () => {
    disposed = true
    window.clearTimeout(timer)
    request?.abort()
    document.removeEventListener('visibilitychange', renewOnReturn)
    disconnect()
  }
}
