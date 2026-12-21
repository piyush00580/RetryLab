import type { RequestLog, Violation } from '../api/client'
import { formatTime, statusCodeClasses } from '../lib/format'

interface Props {
  requests: RequestLog[]
  violations: Violation[]
}

export default function RequestLogTable({ requests, violations }: Props) {
  const flagged = new Set(violations.map((v) => v.attempt))

  return (
    <div className="overflow-x-auto rounded-lg border border-zinc-800">
      <table className="w-full text-left text-sm">
        <thead className="bg-zinc-900 text-xs tracking-wide text-zinc-500 uppercase">
          <tr>
            <th className="px-3 py-2 font-medium">Attempt #</th>
            <th className="px-3 py-2 font-medium">Method</th>
            <th className="px-3 py-2 font-medium">Status Code</th>
            <th className="px-3 py-2 text-right font-medium">Gap ms</th>
            <th className="px-3 py-2 text-right font-medium">Retry-After s</th>
            <th className="px-3 py-2 font-medium">Timestamp</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-800/80 font-mono text-xs">
          {requests.length === 0 && (
            <tr>
              <td colSpan={6} className="px-3 py-6 text-center font-sans text-zinc-500">
                No requests recorded.
              </td>
            </tr>
          )}
          {requests.map((r) => (
            <tr key={r.attempt} className={flagged.has(r.attempt) ? 'bg-red-500/5' : 'hover:bg-zinc-900/60'}>
              <td className="px-3 py-2 text-zinc-300">
                <span className="inline-flex items-center gap-1.5">
                  {flagged.has(r.attempt) && <span className="size-1.5 rounded-full bg-red-400" title="Has a violation" />}
                  {r.attempt}
                </span>
              </td>
              <td className="px-3 py-2 text-zinc-400">{r.method}</td>
              <td className="px-3 py-2">
                <span className={`rounded px-1.5 py-0.5 font-semibold ring-1 ring-inset ${statusCodeClasses(r.statusCode)}`}>
                  {r.statusCode}
                </span>
              </td>
              <td className="px-3 py-2 text-right text-zinc-300">{r.gapMs == null ? '—' : r.gapMs.toLocaleString()}</td>
              <td className="px-3 py-2 text-right text-zinc-400">{r.retryAfterSec ?? '—'}</td>
              <td className="px-3 py-2 whitespace-nowrap text-zinc-500" title={r.timestamp}>
                {formatTime(r.timestamp)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
