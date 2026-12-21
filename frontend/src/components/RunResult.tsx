import { CircleCheck } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Step, TestRun } from '../api/client'
import { formatDateTime } from '../lib/format'
import RequestLogTable from './RequestLogTable'
import StatusBadge from './StatusBadge'
import TimelineChart from './TimelineChart'
import ViolationBadge from './ViolationBadge'

interface Props {
  run: TestRun
  /** The scenario's steps, when known, give exact expected waits on the chart. */
  steps?: Step[]
}

export default function RunResult({ run, steps }: Props) {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <StatusBadge status={run.status} size="lg" />
        <div className="min-w-0">
          <div className="truncate font-medium text-white">{run.label || 'Unlabeled run'}</div>
          <div className="text-xs text-zinc-500">
            {formatDateTime(run.createdAt)} · {run.requests.length} attempt{run.requests.length === 1 ? '' : 's'} ·{' '}
            <span className="font-mono">{run._id}</span>
          </div>
        </div>
      </div>

      <Section title={`Violations (${run.violations.length})`}>
        {run.violations.length === 0 ? (
          <div className="flex items-center gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-3 py-2.5 text-sm text-emerald-300">
            <CircleCheck className="size-4" />
            No violations. The client honored every wait.
          </div>
        ) : (
          <div className="grid gap-2">
            {run.violations.map((v, i) => (
              <ViolationBadge key={`${v.attempt}-${v.type}-${i}`} violation={v} />
            ))}
          </div>
        )}
      </Section>

      <Section title="Retry timeline: gap vs. expected wait">
        <TimelineChart run={run} steps={steps} />
      </Section>

      <Section title="Request log">
        <RequestLogTable requests={run.requests} violations={run.violations} />
      </Section>
    </div>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="mb-2 text-xs font-semibold tracking-wider text-zinc-500 uppercase">{title}</h3>
      {children}
    </section>
  )
}
