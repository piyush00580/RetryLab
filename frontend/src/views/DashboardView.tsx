import { FlaskConical, Play, Plus, RefreshCw, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { deleteScenario, errorMessage, listScenarios, type Scenario } from '../api/client'
import ErrorBanner from '../components/ErrorBanner'
import MockUrl from '../components/MockUrl'
import Modal from '../components/Modal'
import ScenarioForm from '../components/ScenarioForm'
import Spinner from '../components/Spinner'
import StepBadges from '../components/StepBadges'

interface Props {
  onOpenScenario: (id: string) => void
}

export default function DashboardView({ onOpenScenario }: Props) {
  const [scenarios, setScenarios] = useState<Scenario[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setScenarios(await listScenarios())
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let ignore = false
    listScenarios()
      .then((data) => !ignore && setScenarios(data))
      .catch((err: unknown) => !ignore && setError(errorMessage(err)))
      .finally(() => !ignore && setLoading(false))
    return () => {
      ignore = true
    }
  }, [])

  async function handleDelete(scenario: Scenario) {
    if (!window.confirm(`Delete "${scenario.name}" and all of its test runs?`)) return
    setDeletingId(scenario._id)
    try {
      await deleteScenario(scenario._id)
      setScenarios((prev) => prev?.filter((s) => s._id !== scenario._id) ?? null)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setDeletingId(null)
    }
  }

  const closeForm = useCallback(() => setShowForm(false), [])

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white">Scenarios</h1>
          <p className="mt-1 text-sm text-zinc-400">
            Each scenario is a mock endpoint that fails in a scripted way. Point a client at it, or run the sandbox, and RetryLab grades its retries.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-zinc-800 px-3 py-2 text-sm text-zinc-300 transition hover:bg-zinc-900 disabled:opacity-50"
            aria-label="Refresh scenarios"
          >
            <RefreshCw className={`size-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-violet-900/30 transition hover:bg-violet-500"
          >
            <Plus className="size-4" />
            New Scenario
          </button>
        </div>
      </div>

      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      {scenarios === null && loading && (
        <div className="flex items-center justify-center gap-2 py-20 text-sm text-zinc-500">
          <Spinner /> Loading scenarios…
        </div>
      )}

      {scenarios?.length === 0 && (
        <div className="flex flex-col items-center rounded-xl border border-dashed border-zinc-800 px-6 py-16 text-center">
          <FlaskConical className="size-10 text-zinc-600" />
          <h2 className="mt-3 font-medium text-white">No scenarios yet</h2>
          <p className="mt-1 max-w-sm text-sm text-zinc-400">
            Create one to get a mock URL. The 503 → 429 → 200 preset is a quick way to start.
          </p>
          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-500"
          >
            <Plus className="size-4" /> New Scenario
          </button>
        </div>
      )}

      {scenarios && scenarios.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {scenarios.map((s) => (
            <article
              key={s._id}
              className="flex flex-col rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 transition hover:border-zinc-700"
            >
              <div className="flex items-start justify-between gap-3">
                <h2 className="min-w-0 font-semibold text-white">{s.name}</h2>
                <button
                  type="button"
                  onClick={() => void handleDelete(s)}
                  disabled={deletingId === s._id}
                  className="-mt-1 -mr-1 rounded-md p-1.5 text-zinc-500 transition hover:bg-red-500/10 hover:text-red-400 disabled:opacity-50"
                  aria-label={`Delete ${s.name}`}
                >
                  {deletingId === s._id ? <Spinner /> : <Trash2 className="size-4" />}
                </button>
              </div>
              <p className="mt-1 line-clamp-2 min-h-10 text-sm text-zinc-400">
                {s.description || <span className="text-zinc-600 italic">No description</span>}
              </p>

              <div className="mt-4 space-y-3">
                <MockUrl slug={s.slug} />
                <StepBadges steps={s.steps} />
                <div className="flex gap-3 text-xs text-zinc-500">
                  <span>max {s.maxAttempts} attempts</span>
                  <span>±{s.toleranceMs}ms tolerance</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onOpenScenario(s._id)}
                className="mt-4 inline-flex items-center justify-center gap-2 rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-sm font-medium text-white transition hover:border-violet-500/60 hover:bg-violet-600/20"
              >
                <Play className="size-4" />
                View & Sandbox
              </button>
            </article>
          ))}
        </div>
      )}

      {showForm && (
        <Modal title="New Scenario" onClose={closeForm}>
          <ScenarioForm
            onCancel={closeForm}
            onCreated={(scenario) => {
              setScenarios((prev) => [scenario, ...(prev ?? [])])
              setShowForm(false)
            }}
          />
        </Modal>
      )}
    </div>
  )
}
