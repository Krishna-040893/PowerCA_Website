'use client'

import { useEffect, useState } from 'react'

// One request per page load, shared by the desktop and mobile header menus.
let statusRequest: Promise<boolean> | null = null

function fetchWebinarEnabled(): Promise<boolean> {
  statusRequest ??= fetch('/api/webinar/status')
    .then((res) => (res.ok ? res.json() : { enabled: false }))
    .then((data: { enabled?: unknown }) => data.enabled === true)
    .catch(() => false)
  return statusRequest
}

/**
 * Whether the admin has the live webinar switched on. Starts false, so the header
 * button only appears once the site has confirmed it, rather than flashing and
 * disappearing when the webinar is off.
 */
export function useWebinarEnabled(): boolean {
  const [enabled, setEnabled] = useState(false)

  useEffect(() => {
    let active = true
    fetchWebinarEnabled().then((value) => {
      if (active) setEnabled(value)
    })
    return () => {
      active = false
    }
  }, [])

  return enabled
}
