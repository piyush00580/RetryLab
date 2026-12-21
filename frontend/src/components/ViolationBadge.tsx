import { CircleSlash, Clock, Repeat, TimerOff } from 'lucide-react'
import type { Violation, ViolationType } from '../api/client'
import { formatMs } from '../lib/format'

const META: Record<ViolationType, { label: string; classes: string; Icon: typeof Clock }> = {
  IGNORED_RETRY_AFTER: { label: 'Ignored Retry-After', classes: 'border-red-500/30 bg-red-500/5 text-red-300', Icon: TimerOff },
  PREMATURE_RETRY: { label: 'Premature retry', classes: 'border-orange-500/30 bg-orange-500/5 text-orange-300', Icon: Clock },
  EXCESSIVE_ATTEMPTS: { label: 'Excessive attempts', classes: 'border-amber-500/30 bg-amber-500/5 text-amber-300', Icon: Repeat },
  DID_NOT_RECOVER: { label: 'Did not recover', classes: 'border-fuchsia-500/30 bg-fuchsia-500/5 text-fuchsia-300', Icon: CircleSlash },
}

export default function ViolationBadge({ violation }: { violation: Violation }) {
  const { label, classes, Icon } = META[violation.type]
  const hasTiming = violation.expectedMs != null && violation.actualMs != null

  return (
    <div className={`flex items-start gap-3 rounded-lg border px-3 py-2.5 ${classes}`}>
      <Icon className="mt-0.5 size-4 shrink-0" />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-sm font-semibold">{label}</span>
          <span className="rounded bg-zinc-800/80 px-1.5 py-0.5 font-mono text-[11px] text-zinc-400">
            attempt #{violation.attempt}
          </span>
          {hasTiming && (
            <span className="font-mono text-[11px] text-zinc-400">
              waited {formatMs(violation.actualMs)} / needed {formatMs(violation.expectedMs)}
            </span>
          )}
        </div>
        <p className="mt-0.5 text-xs text-zinc-400">{violation.message}</p>
      </div>
    </div>
  )
}
