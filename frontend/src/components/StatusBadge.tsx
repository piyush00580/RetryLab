import { CircleCheck, CircleX, LoaderCircle } from 'lucide-react'
import type { RunStatus } from '../api/client'

const STYLES: Record<RunStatus, { label: string; classes: string; Icon: typeof CircleCheck }> = {
  passed: { label: 'PASSED', classes: 'bg-emerald-500/10 text-emerald-300 ring-emerald-500/40', Icon: CircleCheck },
  failed: { label: 'FAILED', classes: 'bg-red-500/10 text-red-300 ring-red-500/40', Icon: CircleX },
  running: { label: 'RUNNING', classes: 'bg-sky-500/10 text-sky-300 ring-sky-500/40', Icon: LoaderCircle },
}

export default function StatusBadge({ status, size = 'sm' }: { status: RunStatus; size?: 'sm' | 'lg' }) {
  const { label, classes, Icon } = STYLES[status]
  const sizing = size === 'lg' ? 'px-3 py-1 text-sm gap-1.5' : 'px-2 py-0.5 text-xs gap-1'
  return (
    <span className={`inline-flex items-center rounded-full font-semibold tracking-wide ring-1 ring-inset ${sizing} ${classes}`}>
      <Icon className={`${size === 'lg' ? 'size-4' : 'size-3.5'} ${status === 'running' ? 'animate-spin' : ''}`} />
      {label}
    </span>
  )
}
