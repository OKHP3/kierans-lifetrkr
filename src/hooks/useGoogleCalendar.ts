import { useCallback, useEffect, useRef, useState } from 'react'
import { useApp } from '../context/AppContext'
import { fetchCalendarEvents } from '../lib/googleCalendar'
import { useGoogleAuth } from './useGoogleAuth'

/**
 * Load Google Calendar events (read-only) whenever a page that shows them is
 * open, so Home and Calendar share the same loading behavior.
 */
export function useGoogleCalendar() {
  const { state, dispatch } = useApp()
  const { isConnected, getToken } = useGoogleAuth()
  const [syncing, setSyncing] = useState(false)
  const [syncError, setSyncError] = useState<string | null>(null)
  // Only the newest request may write, so a slow response for a previous
  // account or setting is dropped.
  const latestRequest = useRef(0)
  const { showGoogleCalendar, timezone } = state.settings
  const daysAhead = state.settings.calendarDaysAhead ?? 14
  const userId = state.profile?.sub

  const sync = useCallback(async () => {
    if (!isConnected || !showGoogleCalendar) return
    const request = ++latestRequest.current
    setSyncing(true)
    setSyncError(null)
    try {
      const token = await getToken()
      const events = await fetchCalendarEvents(token, daysAhead, timezone)
      if (request !== latestRequest.current) return
      dispatch({ type: 'SET_CALENDAR_EVENTS', payload: events })
      dispatch({ type: 'SET_LAST_SYNC', payload: new Date().toISOString() })
    } catch {
      if (request === latestRequest.current) setSyncError('Sync failed — tap to retry')
    } finally {
      if (request === latestRequest.current) setSyncing(false)
    }
  }, [isConnected, showGoogleCalendar, getToken, daysAhead, timezone, dispatch])

  useEffect(() => {
    sync()
    return () => {
      latestRequest.current += 1
      setSyncing(false)
    }
  }, [sync, userId])

  return { isConnected, syncing, syncError, sync }
}
