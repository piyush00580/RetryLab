import { ArrowLeft, Bug, FlaskConical, ShieldCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import {
  errorMessage,
  getScenario,
  runSandbox,
  type SandboxMode,
  type Scenario,
  type TestRun,
} from '../api/client'
import ErrorBanner from '../components/ErrorBanner'
import MockUrl from '../components/MockUrl'
import RunResult from '../components/RunResult'
import Spinner from '../components/Spinner'
import StatusBadge from '../components/StatusBadge'
import StepBadges from '../components/StepBadges'
import { formatDateTime, statusCodeClasses } from '../lib/format'

interface Props {
  scenarioId: string | null
  onBack: () => void
}

export default function ScenarioDetailView({ scenarioId, onBack }: Props) {
  const [scenario, setScenario] = useState<Scenario | null>(null)
  const [runs, setRuns] = useState<TestRun[]>([])
  const [selectedRunId, setSelectedRunId] = useState<string | null>(null)
  const [loading, setLoading] = useState(scenarioId !== null)
  const [runningMode, setRunningMode] = useState<SandboxMode | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!scenarioId) return
    let ignore = false

    getScenario(scenarioId)
      .then((data) => {
        if (ignore) return
        setScenario(data.scenario)
        setRuns(data.runs)
        setSelectedRunId(data.runs[0]?._id ?? null)
      })
      .catch((err: unknown) => !ignore && setError(errorMessage(err)))
      .finally(() => !ignore && setLoading(false))

    return () => {
      ignore = true
    }
  }, [scenarioId])

  async function handleRun(mode: SandboxMode) {
    if (!scenario) return
    setRunningMode(mode)
    setError(null)
    try {
      const run = await runSandbox(scenario._id, mode)
      setRuns((prev) => [run, ...prev.filter((r) => r._id !== run._id)])
      setSelectedRunId(run._id)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setRunningMode(null)
    }
  }

  if (!scenarioId) {
    return (
      <div className="flex flex-col items-center rounded-xl border border-dashed border-zinc-800 px-6 py-20 text-center">
        <FlaskConical className="size-10 text-zinc-600" />
        <h2 className="mt-3 font-medium text-white">No scenario selected</h2>
        <p className="mt-1 text-sm text-zinc-400">Pick a scenario from the dashboard to run the sandbox against it.</p>
        <button type="button" onClick={onBack} className="mt-5 rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-500">
          Go to scenarios
        </button>
      </div>
    )
  }

  const selectedRun = runs.find((r) => r._id === selectedRunId) ?? null

  return (
    <div className="space-y-6">
      <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 text-sm text-zinc-400 hover:text-white">
        <ArrowLeft className="size-4" /> All scenarios
      </button>

      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      {loading && (
        <div className="flex items-center justify-center gap-2 py-20 text-sm text-zinc-500">
          <Spinner /> Loading scenario…
        </div>
      )}

      {scenario && (
        <>
          <header className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
              <div className="min-w-0 flex-1 space-y-3">
                <div>
                  <h1 className="text-2xl font-semibold tracking-tight text-white">{scenario.name}</h1>
                  {scenario.description && <p className="mt-1 text-sm text-zinc-400">{scenario.description}</p>}
                </div>
                <MockUrl slug={scenario.slug} />
                <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-500">
                  <StepBadges steps={scenario.steps} />
                  <span>max {scenario.maxAttempts} attempts</span>
                  <span>±{scenario.toleranceMs}ms tolerance</span>
                </div>
              </div>

              <div className="grid shrink-0 gap-3 sm:grid-cols-2 lg:w-[26rem]">
                <SandboxButton
                  mode="correct"
                  runningMode={runningMode}
                  onClick={() => void handleRun('correct')}
                  title="Run Correct Retry"
                  subtitle="Honors Retry-After & backoff"
                />
                <SandboxButton
                  mode="faulty"
                  runningMode={runningMode}
                  onClick={() => void handleRun('faulty')}
                  title="Run Faulty Retry"
                  subtitle="Fixed 500ms, ignores headers"
                />
              </div>
            </div>
          </header>

          <div className="grid gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
            <aside className="space-y-6">
              <section>
                <h2 className="mb-2 text-xs font-semibold tracking-wider text-zinc-500 uppercase">Step sequence</h2>
                <div className="overflow-hidden rounded-lg border border-zinc-800">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-zinc-900 text-zinc-500">
                      <tr>
                        <th className="px-3 py-2 font-medium">#</th>
                        <th className="px-3 py-2 font-medium">Status</th>
                        <th className="px-3 py-2 text-right font-medium">Delay</th>
                        <th className="px-3 py-2 text-right font-medium">Retry-After</th>
                        <th className="px-3 py-2 text-right font-medium">Min wait</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800/80 font-mono">
                      {scenario.steps.map((s, i) => (
                        <tr key={i}>
                          <td className="px-3 py-2 text-zinc-500">{i + 1}</td>
                          <td className="px-3 py-2">
                            <span className={`rounded px-1.5 py-0.5 font-semibold ring-1 ring-inset ${statusCodeClasses(s.statusCode)}`}>
                              {s.statusCode}
                            </span>
                          </td>
                          <td className="px-3 py-2 text-right text-zinc-400">{s.delayMs ? `${s.delayMs}ms` : '—'}</td>
                          <td className="px-3 py-2 text-right text-zinc-300">{s.retryAfterSec != null ? `${s.retryAfterSec}s` : '—'}</td>
                          <td className="px-3 py-2 text-right text-zinc-300">{s.expectedMinWaitMs != null ? `${s.expectedMinWaitMs}ms` : '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <section>
                <h2 className="mb-2 text-xs font-semibold tracking-wider text-zinc-500 uppercase">Runs ({runs.length})</h2>
                {runs.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-zinc-800 px-3 py-6 text-center text-sm text-zinc-500">
                    No runs yet. Try a sandbox run.
                  </p>
                ) : (
                  <ul className="max-h-96 space-y-1 overflow-y-auto pr-1">
                    {runs.map((r) => (
                      <li key={r._id}>
                        <button
                          type="button"
                          onClick={() => setSelectedRunId(r._id)}
                          className={`flex w-full items-center gap-3 rounded-lg border px-3 py-2 text-left transition ${
                            r._id === selectedRunId
                              ? 'border-violet-500/50 bg-violet-500/10'
                              : 'border-transparent hover:border-zinc-800 hover:bg-zinc-900'
                          }`}
                        >
                          <StatusBadge status={r.status} />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm text-zinc-200">{r.label || 'Unlabeled run'}</span>
                            <span className="block text-[11px] text-zinc-500">
                              {formatDateTime(r.createdAt)} · {r.requests.length} req · {r.violations.length} viol.
                            </span>
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </aside>

            <section className="min-w-0 rounded-xl border border-zinc-800 bg-zinc-900/40 p-5">
              {runningMode ? (
                <div className="flex flex-col items-center justify-center gap-3 py-24 text-center">
                  <Spinner className={`size-8 ${runningMode === 'correct' ? 'text-emerald-400' : 'text-red-400'}`} />
                  <p className="font-medium text-white">
                    Running {runningMode === 'correct' ? 'correct' : 'faulty'} retry client…
                  </p>
                  <p className="max-w-sm text-sm text-zinc-400">
                    Real HTTP requests are hitting the mock endpoint. A correct client waits as told, so this can take several seconds.
                  </p>
                </div>
              ) : selectedRun ? (
                <RunResult run={selectedRun} steps={scenario.steps} />
              ) : (
                <div className="flex flex-col items-center justify-center py-24 text-center text-sm text-zinc-500">
                  <p>Run the sandbox to see a retry timeline here.</p>
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  )
}

interface SandboxButtonProps {
  mode: SandboxMode
  runningMode: SandboxMode | null
  onClick: () => void
  title: string
  subtitle: string
}

function SandboxButton({ mode, runningMode, onClick, title, subtitle }: SandboxButtonProps) {
  const isCorrect = mode === 'correct'
  const Icon = isCorrect ? ShieldCheck : Bug
  const busy = runningMode === mode
  const colors = isCorrect
    ? 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-900/40 focus-visible:ring-emerald-400'
    : 'bg-red-600 hover:bg-red-500 shadow-red-900/40 focus-visible:ring-red-400'

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={runningMode !== null}
      className={`flex items-center gap-3 rounded-xl px-4 py-3.5 text-left text-white shadow-lg transition focus-visible:ring-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 ${colors}`}
    >
      {busy ? <Spinner className="size-6 shrink-0" /> : <Icon className="size-6 shrink-0" />}
      <span>
        <span className="block font-semibold">{title}</span>
        <span className="block text-xs text-white/75">{subtitle}</span>
      </span>
    </button>
  )
}
