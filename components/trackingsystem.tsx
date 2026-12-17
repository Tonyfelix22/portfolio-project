'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import {
  initTracking,
  observeProjects,
  trackPageview,
} from '@/lib/tracking'

export default function TrackingProvider() {
  const pathname = usePathname()

  // Start the tracking listeners once
  useEffect(() => {
    const stopTracking = initTracking()
    const stopObserving = observeProjects()

    return () => {
      stopTracking()
      stopObserving()
    }
  }, [])

  // Record a pageview on initial load and route changes
  useEffect(() => {
    trackPageview()
  }, [pathname])

  return null
}