import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { Step, TestRun, ViolationType } from '../api/client'
import { expectedWaitMs, formatMs, isSuccess } from '../lib/format'

const COLORS = {
  violation: '#f87171', // red-400
  excessive: '#fbbf24', // amber-400
  success: '#34d399', // emerald-400
  ok: '#38bdf8', // sky-400
  expected: '#52525b', // zinc-600
}

const TIMING: ViolationType[] = ['IGNORED_RETRY_AFTER', 'PREMATURE_RETRY']

interface Point {
  label: string
  attempt: number
  statusCode: number
  gap: number
  expected: number | null
  color: string
  verdict: string
}

interface Props {
  run: TestRun
  steps?: Step[]
}

export default function TimelineChart({ run, steps }: Props) {
  const data: Point[] = run.requests
    .filter((r) => r.gapMs != null)
    .map((r) => {
      const forAttempt = run.violations.filter((v) => v.attempt === r.attempt)
      const timing = forAttempt.find((v) => TIMING.includes(v.type))
      const excessive = forAttempt.some((v) => v.type === 'EXCESSIVE_ATTEMPTS')

      let color = COLORS.ok
      let verdict = 'Waited long enough'
      if (timing) {
        color = COLORS.violation
        verdict = timing.type === 'IGNORED_RETRY_AFTER' ? 'Ignored Retry-After' : 'Retried too early'
      } else if (excessive) {
        color = COLORS.excessive
        verdict = 'Over max attempts'
      } else if (isSuccess(r.statusCode)) {
        color = COLORS.success
        verdict = 'Recovered'
      }

      return {
        label: `#${r.attempt}`,
        attempt: r.attempt,
        statusCode: r.statusCode,
        gap: r.gapMs ?? 0,
        expected: expectedWaitMs(r.attempt, run.requests, run.violations, steps),
        color,
        verdict,
      }
    })

  if (data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-lg border border-dashed border-zinc-800 text-sm text-zinc-500">
        Only one attempt was made, so there are no gaps to plot.
      </div>
    )
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-zinc-400">
        <LegendDot color={COLORS.expected} label="Expected wait" />
        <LegendDot color={COLORS.ok} label="Actual gap (ok)" />
        <LegendDot color={COLORS.success} label="Recovered (2xx)" />
        <LegendDot color={COLORS.violation} label="Timing violation" />
        <LegendDot color={COLORS.excessive} label="Excessive attempt" />
      </div>
      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, bottom: 4, left: 4 }} barGap={4}>
            <CartesianGrid stroke="#27272a" strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="label"
              stroke="#71717a"
              tick={{ fill: '#a1a1aa', fontSize: 12 }}
              tickLine={false}
              axisLine={{ stroke: '#3f3f46' }}
            />
            <YAxis
              stroke="#71717a"
              tick={{ fill: '#a1a1aa', fontSize: 12 }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v: number) => formatMs(v)}
              width={56}
            />
            <Tooltip
              cursor={{ fill: 'rgba(255,255,255,0.04)' }}
              content={({ active, payload }) => {
                const p = payload?.[0]?.payload as Point | undefined
                if (!active || !p) return null
                return (
                  <div className="rounded-lg border border-zinc-700 bg-zinc-900/95 px-3 py-2 text-xs shadow-xl">
                    <div className="mb-1 font-semibold text-white">
                      Attempt {p.attempt} <span className="font-mono text-zinc-400">→ {p.statusCode}</span>
                    </div>
                    <div className="font-mono text-zinc-300">gap: {formatMs(p.gap)}</div>
                    <div className="font-mono text-zinc-400">expected: {formatMs(p.expected)}</div>
                    <div className="mt-1 font-medium" style={{ color: p.color }}>
                      {p.verdict}
                    </div>
                  </div>
                )
              }}
            />
            <Bar dataKey="expected" name="Expected wait" fill={COLORS.expected} radius={[4, 4, 0, 0]} maxBarSize={36} />
            <Bar dataKey="gap" name="Actual gap" radius={[4, 4, 0, 0]} maxBarSize={36}>
              {data.map((d) => (
                <Cell key={d.attempt} fill={d.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="size-2.5 rounded-sm" style={{ backgroundColor: color }} />
      {label}
    </span>
  )
}
