import '@tanstack/react-start/server-only'

import { createServerClient } from '@supabase/ssr'
import {
  getCookies,
  getRequestProtocol,
  setCookie,
  setResponseHeader,
  setResponseHeaders,
} from '@tanstack/react-start/server'

export function isSupabaseConfigured() {
  return Boolean(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY)
}

export function createSupabaseServerClient() {
  // Authenticated responses are private even when no cookies need refreshing.
  setResponseHeader('cache-control', 'private, no-store')

  const cookies = new Map(Object.entries(getCookies()))

  return createServerClient(
    import.meta.env.VITE_SUPABASE_URL,
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    {
      cookieOptions: {
        httpOnly: true,
        path: '/',
        sameSite: 'lax',
        secure: getRequestProtocol() === 'https',
      },
      cookies: {
        getAll: () => Array.from(cookies, ([name, value]) => ({ name, value })),
        setAll(cookiesToSet, headers) {
          setResponseHeaders(new Headers(headers))

          for (const { name, value, options } of cookiesToSet) {
            setCookie(name, value, options)

            // Later auth operations in this request must see the pending writes.
            if (options.maxAge === 0) {
              cookies.delete(name)
            } else {
              cookies.set(name, value)
            }
          }
        },
      },
    },
  )
}
