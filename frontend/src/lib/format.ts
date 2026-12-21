import type { RequestLog, Step, Violation } from '../api/client'

export const isSuccess = (code: number) => code >= 200 && code < 300

/** Tailwind classes for an HTTP status code chip. */
export function statusCodeClasses(code: number): string {
  if (isSuccess(code)) return 'bg-emerald-500/10 text-emerald-300 ring-emerald-500/30'
  if (code === 429) return 'bg-amber-500/10 text-amber-300 ring-amber-500/30'
  if (code >= 500) return 'bg-red-500/10 text-red-300 ring-red-500/30'
  if (code >= 400) return 'bg-orange-500/10 text-orange-300 ring-orange-500/30'
  return 'bg-zinc-500/10 text-zinc-300 ring-zinc-500/30'
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

export function formatTime(iso: string): string {
  const d = new Date(iso)
  const ms = String(d.getMilliseconds()).padStart(3, '0')
  return `${d.toLocaleTimeString(undefined, { hour12: false })}.${ms}`
}

export function formatMs(ms: number | null | undefined): string {
  if (ms == null) return '—'
  return ms >= 1000 ? `${(ms / 1000).toFixed(2)}s` : `${Math.round(ms)}ms`
}

/**
 * The wait the client owed before `attempt`, using the same precedence as the
 * backend evaluator: the previous step's Retry-After, then its expectedMinWaitMs.
 * Falls back to what the run itself recorded when the scenario's steps are unknown.
 */
export function expectedWaitMs(
  attempt: number,
  requests: RequestLog[],
  violations: Violation[],
  steps?: Step[],
): number | null {
  if (attempt <= 1) return null

  if (steps?.length) {
    const prev = steps[Math.min(attempt - 2, steps.length - 1)]
    if (prev.retryAfterSec != null) return prev.retryAfterSec * 1000
    if (prev.expectedMinWaitMs != null) return prev.expectedMinWaitMs
    return null
  }

  const flagged = violations.find((v) => v.attempt === attempt && v.expectedMs != null)
  if (flagged?.expectedMs != null) return flagged.expectedMs

  const prevRequest = requests.find((r) => r.attempt === attempt - 1)
  if (prevRequest?.retryAfterSec != null) return prevRequest.retryAfterSec * 1000
  return null
}
