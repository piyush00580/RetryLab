import { FlaskConical, History, LayoutGrid, RotateCw } from 'lucide-react'
import { useState } from 'react'
import DashboardView from './views/DashboardView'
import HistoryView from './views/HistoryView'
import ScenarioDetailView from './views/ScenarioDetailView'

type View = 'dashboard' | 'detail' | 'history'

const TABS: { id: View; label: string; Icon: typeof LayoutGrid }[] = [
  { id: 'dashboard', label: 'Scenarios', Icon: LayoutGrid },
  { id: 'detail', label: 'Detail & Sandbox', Icon: FlaskConical },
  { id: 'history', label: 'History', Icon: History },
]

export default function App() {
  const [view, setView] = useState<View>('dashboard')
  const [scenarioId, setScenarioId] = useState<string | null>(null)

  function openScenario(id: string) {
    setScenarioId(id)
    setView('detail')
  }

  return (
    <div className="min-h-screen">
      <nav className="sticky top-0 z-40 border-b border-zinc-800/80 bg-zinc-950/85 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-6 px-4 sm:px-6">
          <button type="button" onClick={() => setView('dashboard')} className="flex shrink-0 items-center gap-2">
            <span className="flex size-7 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-sky-500">
              <RotateCw className="size-4 text-white" strokeWidth={2.5} />
            </span>
            <span className="font-semibold tracking-tight text-white">RetryLab</span>
          </button>

          <div className="flex min-w-0 gap-1 overflow-x-auto" role="tablist">
            {TABS.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={view === id}
                onClick={() => setView(id)}
                className={`inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium whitespace-nowrap transition ${
                  view === id ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200'
                }`}
              >
                <Icon className="size-4" />
                <span className="hidden sm:inline">{label}</span>
              </button>
            ))}
          </div>
        </div>
      </nav>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {view === 'dashboard' && <DashboardView onOpenScenario={openScenario} />}
        {view === 'detail' && <ScenarioDetailView key={scenarioId ?? 'none'} scenarioId={scenarioId} onBack={() => setView('dashboard')} />}
        {view === 'history' && <HistoryView />}
      </main>
    </div>
  )
}
