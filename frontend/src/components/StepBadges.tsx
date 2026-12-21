import { ArrowRight } from 'lucide-react'
import { Fragment } from 'react'
import type { Step } from '../api/client'
import { statusCodeClasses } from '../lib/format'

export default function StepBadges({ steps }: { steps: Step[] }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {steps.map((step, i) => (
        <Fragment key={i}>
          {i > 0 && <ArrowRight className="size-3.5 text-zinc-600" />}
          <span
            className={`rounded-md px-2 py-0.5 font-mono text-xs font-semibold ring-1 ring-inset ${statusCodeClasses(step.statusCode)}`}
            title={
              [
                step.retryAfterSec != null && `Retry-After: ${step.retryAfterSec}s`,
                step.expectedMinWaitMs != null && `min wait: ${step.expectedMinWaitMs}ms`,
                step.delayMs > 0 && `delay: ${step.delayMs}ms`,
              ]
                .filter(Boolean)
                .join(' · ') || undefined
            }
          >
            {step.statusCode}
          </span>
        </Fragment>
      ))}
    </div>
  )
}
