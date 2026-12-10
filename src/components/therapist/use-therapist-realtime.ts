import { useEffect, useState } from 'react'
import { listTherapistPatients } from '@/lib/therapist'
import { subscribeToTherapistChanges } from '@/lib/therapist-realtime'

type LoaderData = Awaited<ReturnType<typeof listTherapistPatients>>
type Dashboard = Pick<LoaderData, 'patients' | 'today'>

export function useTherapistRealtime(loaderData: LoaderData): Dashboard & { isLive: boolean } {
  const [snapshot, setSnapshot] = useState<{
    loaderData: LoaderData
    dashboard: Dashboard
    isLive: boolean
  }>()

  useEffect(() => {
    let dashboard: Dashboard = loaderData
    let isLive = false
    let refreshAll = false
    let request: AbortController | undefined
    let retryTimer: number | undefined
    const changedPatients = new Set<string>()

    function publish() {
      setSnapshot({ loaderData, dashboard, isLive })
    }

    function cancelRefreshes() {
      request?.abort()
      request = undefined
      window.clearTimeout(retryTimer)
      retryTimer = undefined
      refreshAll = false
      changedPatients.clear()
    }

    function retryFullRefresh() {
      refreshAll = true
      retryTimer = window.setTimeout(() => {
        retryTimer = undefined
        void refresh()
      }, 3_000)
    }

    // Serialize reads so a full refresh cannot overwrite a newer patient row.
    // Any events received during a request stay queued for the next read.
    async function refresh() {
      if (!isLive || request || retryTimer !== undefined) return
      const patientId = refreshAll ? undefined : changedPatients.values().next().value
      if (!refreshAll && !patientId) return
      if (patientId) changedPatients.delete(patientId)
      else changedPatients.clear()
      refreshAll = false

      const controller = new AbortController()
      request = controller
      try {
        const updated = await listTherapistPatients({
          data: patientId ? { patientId } : undefined,
          signal: controller.signal,
        })
        if (controller.signal.aborted) return
        if (updated.today < dashboard.today) {
          retryFullRefresh()
          return
        }
        if (patientId && updated.today !== dashboard.today) {
          // Adherence and risk can change for every patient when the day rolls over.
          refreshAll = true
          return
        }

        if (patientId) {
          const patients = dashboard.patients.filter((patient) => patient.id !== patientId)
          patients.push(...updated.patients)
          patients.sort((a, b) =>
            Number(b.atRisk) - Number(a.atRisk) || a.adherencePct - b.adherencePct || a.id.localeCompare(b.id),
          )
          dashboard = { today: updated.today, patients }
        } else {
          dashboard = updated
        }
        publish()
      } catch {
        if (!controller.signal.aborted) retryFullRefresh()
      } finally {
        if (request === controller) {
          request = undefined
          void refresh()
        }
      }
    }

    const unsubscribe = subscribeToTherapistChanges({
      onPatientChange(patientId) {
        changedPatients.add(patientId)
        void refresh()
      },
      onLiveChange(live) {
        if (live === isLive) return
        isLive = live
        publish()
        if (live) {
          // Also close the gap between the route loader and the initial subscription.
          refreshAll = true
          void refresh()
        } else {
          cancelRefreshes()
        }
      },
    })

    return () => {
      unsubscribe()
      cancelRefreshes()
    }
  }, [loaderData])

  const liveSnapshot = snapshot?.loaderData === loaderData ? snapshot : undefined
  const { patients, today } = liveSnapshot?.dashboard ?? loaderData
  return { patients, today, isLive: liveSnapshot?.isLive ?? false }
}
