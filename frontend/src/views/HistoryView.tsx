import { History, RefreshCw } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { errorMessage, getScenario, listRuns, scenarioIdOf, type Step, type TestRun } from '../api/client'
import ErrorBanner from '../components/ErrorBanner'
import Modal from '../components/Modal'
import RunResult from '../components/RunResult'
import Spinner from '../components/Spinner'
import StatusBadge from '../components/StatusBadge'
import { formatDateTime } from '../lib/format'

function scenarioName(run: TestRun): string | null {
  return run.scenarioId && typeof run.scenarioId === 'object' ? run.scenarioId.name : null
}

export default function HistoryView() {
  const [runs, setRuns] = useState<TestRun[] | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [openRun, setOpenRun] = useState<TestRun | null>(null)
  const [stepsFor, setStepsFor] = useState<{ runId: string; steps: Step[] } | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setRuns(await listRuns())
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let ignore = false
    listRuns()
      .then((data) => !ignore && setRuns(data))
      .catch((err: unknown) => !ignore && setError(errorMessage(err)))
      .finally(() => !ignore && setLoading(false))
    return () => {
      ignore = true
    }
  }, [])

  function openRunDetails(run: TestRun) {
    setOpenRun(run)
    // Fetch the scenario's steps so the chart can show exact expected waits.
    const id = scenarioIdOf(run)
    if (!id) return
    getScenario(id)
      .then((data) => setStepsFor({ runId: run._id, steps: data.scenario.steps }))
      .catch(() => {
        /* scenario may have been deleted; the chart falls back to what the run recorded */
      })
  }

  const closeRun = useCallback(() => setOpenRun(null), [])

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white">History</h1>
          <p className="mt-1 text-sm text-zinc-400">The 30 most recent test runs across all scenarios. Click a run to inspect it.</p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-zinc-800 px-3 py-2 text-sm text-zinc-300 transition hover:bg-zinc-900 disabled:opacity-50"
        >
          <RefreshCw className={`size-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      {runs === null && loading && (
        <div className="flex items-center justify-center gap-2 py-20 text-sm text-zinc-500">
          <Spinner /> Loading runs…
        </div>
      )}

      {runs?.length === 0 && (
        <div className="flex flex-col items-center rounded-xl border border-dashed border-zinc-800 px-6 py-16 text-center">
          <History className="size-10 text-zinc-600" />
          <h2 className="mt-3 font-medium text-white">No runs yet</h2>
          <p className="mt-1 text-sm text-zinc-400">Runs appear here once a client or the sandbox hits a mock endpoint.</p>
        </div>
      )}

      {runs && runs.length > 0 && (
        <div className="overflow-x-auto rounded-xl border border-zinc-800">
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-900 text-xs tracking-wide text-zinc-500 uppercase">
              <tr>
                <th className="px-4 py-3 font-medium">Scenario</th>
                <th className="px-4 py-3 font-medium">Label</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 text-right font-medium">Attempts</th>
                <th className="px-4 py-3 text-right font-medium">Violations</th>
                <th className="px-4 py-3 font-medium">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/80">
              {runs.map((run) => {
                const name = scenarioName(run)
                return (
                  <tr
                    key={run._id}
                    onClick={() => openRunDetails(run)}
                    onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), openRunDetails(run))}
                    tabIndex={0}
                    className="cursor-pointer transition hover:bg-zinc-900/70 focus-visible:bg-zinc-900 focus-visible:outline-none"
                  >
                    <td className="px-4 py-3">
                      {name ? (
                        <span className="font-medium text-zinc-100">{name}</span>
                      ) : (
                        <span className="text-zinc-500 italic">Deleted scenario</span>
                      )}
                      <span className="block font-mono text-[11px] text-zinc-500">{run.scenarioSlug}</span>
                    </td>
                    <td className="px-4 py-3 text-zinc-300">{run.label || <span className="text-zinc-600">—</span>}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={run.status} />
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-zinc-300">{run.requests.length}</td>
                    <td className={`px-4 py-3 text-right font-mono ${run.violations.length ? 'text-red-300' : 'text-zinc-500'}`}>
                      {run.violations.length}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-zinc-400">{formatDateTime(run.createdAt)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {openRun && (
        <Modal title={scenarioName(openRun) ?? openRun.scenarioSlug} onClose={closeRun} wide>
          <RunResult run={openRun} steps={stepsFor?.runId === openRun._id ? stepsFor.steps : undefined} />
        </Modal>
      )}
    </div>
  )
}
