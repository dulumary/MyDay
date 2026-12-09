import { createContext, useContext, useEffect, useState } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { supabase } from './supabase'

export const AuthUserContext = createContext<User | null>(null)

export function useAuthUserId() {
  const user = useContext(AuthUserContext)
  if (!user) throw new Error('An authenticated user is required')
  return user.id
}

export function useAuthSession() {
  const [session, setSession] = useState<Session | null | undefined>(supabase ? undefined : null)

  useEffect(() => {
    if (!supabase) return

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
    })

    function recheckRestoredPage(event: PageTransitionEvent) {
      if (event.persisted) window.location.reload()
    }

    window.addEventListener('pageshow', recheckRestoredPage)
    return () => {
      window.removeEventListener('pageshow', recheckRestoredPage)
      subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (!session?.expires_at) return

    const expiration = session.expires_at * 1000
    function clearExpiredSession() {
      if (Date.now() < expiration) return
      setSession((current) => current === session ? null : current)
    }

    const timer = window.setTimeout(clearExpiredSession, Math.max(0, expiration - Date.now()))
    return () => window.clearTimeout(timer)
  }, [session])

  return session
}
