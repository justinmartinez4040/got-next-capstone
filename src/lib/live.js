import { useEffect, useRef } from 'react'
import { supabase } from './supabase.js'

// How often to re-read when Realtime is quiet or unavailable (US-2).
export const POLL_MS = 3000

// Keeps a page's data fresh without a manual refresh:
//   * Supabase Realtime pushes a change the moment a row changes, and
//   * a 3-second poll covers the case where Realtime is off or blocked.
// `refresh` is called for either. `tables` are postgres_changes filters,
// e.g. [{ table: 'check_ins', filter: `event_id=eq.${id}` }].
export function useLive(refresh, { key, tables, enabled = true }) {
  const refreshRef = useRef(refresh)
  const tablesRef = useRef(tables)
  useEffect(() => {
    refreshRef.current = refresh
    tablesRef.current = tables
  })

  useEffect(() => {
    if (!enabled) return undefined
    const run = () => refreshRef.current()

    const timer = setInterval(() => { if (!document.hidden) run() }, POLL_MS)
    const onVisible = () => { if (!document.hidden) run() }
    document.addEventListener('visibilitychange', onVisible)

    const channel = supabase.channel(`live-${key}-${Math.random().toString(36).slice(2, 10)}`)
    for (const t of tablesRef.current) {
      channel.on('postgres_changes', { event: '*', schema: 'public', ...t }, run)
    }
    channel.subscribe()

    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
      supabase.removeChannel(channel)
    }
  }, [key, enabled])
}
