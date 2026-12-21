import { Plus, Sparkles, Trash2 } from 'lucide-react'
import { useState, type FormEvent, type ReactNode } from 'react'
import { createScenario, errorMessage, type Scenario, type Step } from '../api/client'
import ErrorBanner from './ErrorBanner'
import Spinner from './Spinner'

/** Inputs are kept as strings so optional fields can be left blank. */
interface StepDraft {
  statusCode: string
  delayMs: string
  retryAfterSec: string
  expectedMinWaitMs: string
}

const emptyStep = (statusCode = '503'): StepDraft => ({
  statusCode,
  delayMs: '0',
  retryAfterSec: '',
  expectedMinWaitMs: '',
})

const PRESET = {
  name: 'Flaky upstream: 503 → 429 → 200',
  description:
    'Service is briefly unavailable, then rate-limits with Retry-After, then recovers. A good client backs off at least 1s, then honors Retry-After: 2.',
  maxAttempts: '5',
  toleranceMs: '150',
  steps: [
    { statusCode: '503', delayMs: '0', retryAfterSec: '', expectedMinWaitMs: '1000' },
    { statusCode: '429', delayMs: '0', retryAfterSec: '2', expectedMinWaitMs: '' },
    { statusCode: '200', delayMs: '0', retryAfterSec: '', expectedMinWaitMs: '' },
  ],
}

interface Props {
  onCreated: (scenario: Scenario) => void
  onCancel: () => void
}

export default function ScenarioForm({ onCreated, onCancel }: Props) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [maxAttempts, setMaxAttempts] = useState('5')
  const [toleranceMs, setToleranceMs] = useState('150')
  const [steps, setSteps] = useState<StepDraft[]>([emptyStep('503'), emptyStep('200')])
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  function loadPreset() {
    setName(PRESET.name)
    setDescription(PRESET.description)
    setMaxAttempts(PRESET.maxAttempts)
    setToleranceMs(PRESET.toleranceMs)
    setSteps(PRESET.steps.map((s) => ({ ...s })))
    setError(null)
  }

  function updateStep(index: number, field: keyof StepDraft, value: string) {
    setSteps((prev) => prev.map((s, i) => (i === index ? { ...s, [field]: value } : s)))
  }

  function validate(): { steps: Step[]; maxAttempts: number; toleranceMs: number } | string {
    if (!name.trim()) return 'Give the scenario a name.'

    const max = Number(maxAttempts)
    if (!Number.isInteger(max) || max < 1 || max > 20) return 'Max attempts must be a whole number from 1 to 20.'
    const tolerance = Number(toleranceMs)
    if (!Number.isInteger(tolerance) || tolerance < 0) return 'Tolerance must be a whole number of ms, 0 or more.'
    if (steps.length === 0) return 'Add at least one step.'

    const parsed: Step[] = []
    for (const [i, s] of steps.entries()) {
      const n = i + 1
      const statusCode = Number(s.statusCode)
      if (!Number.isInteger(statusCode) || statusCode < 100 || statusCode > 599)
        return `Step ${n}: status code must be between 100 and 599.`

      const delayMs = s.delayMs.trim() === '' ? 0 : Number(s.delayMs)
      if (!Number.isInteger(delayMs) || delayMs < 0) return `Step ${n}: delay must be a whole number of ms.`

      const step: Step = { statusCode, delayMs }
      if (s.retryAfterSec.trim() !== '') {
        const v = Number(s.retryAfterSec)
        if (!Number.isFinite(v) || v < 0) return `Step ${n}: Retry-After must be 0 or more seconds.`
        step.retryAfterSec = v
      }
      if (s.expectedMinWaitMs.trim() !== '') {
        const v = Number(s.expectedMinWaitMs)
        if (!Number.isInteger(v) || v < 0) return `Step ${n}: min wait must be a whole number of ms.`
        step.expectedMinWaitMs = v
      }
      parsed.push(step)
    }
    return { steps: parsed, maxAttempts: max, toleranceMs: tolerance }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const result = validate()
    if (typeof result === 'string') {
      setError(result)
      return
    }

    setSaving(true)
    setError(null)
    try {
      const scenario = await createScenario({
        name: name.trim(),
        description: description.trim(),
        ...result,
      })
      onCreated(scenario)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <button
        type="button"
        onClick={loadPreset}
        className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-violet-500/40 bg-violet-500/5 px-3 py-2.5 text-sm font-medium text-violet-300 transition hover:border-violet-400/60 hover:bg-violet-500/10"
      >
        <Sparkles className="size-4" />
        Load 503 → 429 → 200 Preset
      </button>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name" className="sm:col-span-2">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Payment API outage" className={inputCls} autoFocus />
        </Field>
        <Field label="Description" className="sm:col-span-2">
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            placeholder="What failure does this simulate?"
            className={`${inputCls} resize-y`}
          />
        </Field>
        <Field label="Max attempts" hint="1–20">
          <input type="number" min={1} max={20} value={maxAttempts} onChange={(e) => setMaxAttempts(e.target.value)} className={inputCls} />
        </Field>
        <Field label="Tolerance (ms)" hint="slack allowed on waits">
          <input type="number" min={0} value={toleranceMs} onChange={(e) => setToleranceMs(e.target.value)} className={inputCls} />
        </Field>
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-xs font-semibold tracking-wider text-zinc-500 uppercase">Response steps</h3>
          <span className="text-xs text-zinc-500">The last step repeats after the sequence ends.</span>
        </div>

        <div className="space-y-2">
          <div className="hidden grid-cols-[2rem_repeat(4,minmax(0,1fr))_2rem] gap-2 px-1 text-[11px] font-medium text-zinc-500 sm:grid">
            <span>#</span>
            <span>Status code</span>
            <span>Delay ms</span>
            <span>Retry-After s</span>
            <span>Min wait ms</span>
            <span />
          </div>
          {steps.map((step, i) => (
            <div
              key={i}
              className="grid grid-cols-2 items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-950/60 p-2 sm:grid-cols-[2rem_repeat(4,minmax(0,1fr))_2rem] sm:border-0 sm:bg-transparent sm:p-0"
            >
              <span className="col-span-2 font-mono text-xs text-zinc-500 sm:col-span-1 sm:text-center">{i + 1}</span>
              <StepInput label="Status code" value={step.statusCode} onChange={(v) => updateStep(i, 'statusCode', v)} min={100} max={599} />
              <StepInput label="Delay ms" value={step.delayMs} onChange={(v) => updateStep(i, 'delayMs', v)} />
              <StepInput label="Retry-After s" value={step.retryAfterSec} onChange={(v) => updateStep(i, 'retryAfterSec', v)} placeholder="—" step="any" />
              <StepInput label="Min wait ms" value={step.expectedMinWaitMs} onChange={(v) => updateStep(i, 'expectedMinWaitMs', v)} placeholder="—" />
              <button
                type="button"
                onClick={() => setSteps((prev) => prev.filter((_, j) => j !== i))}
                disabled={steps.length === 1}
                className="justify-self-end rounded-md p-1.5 text-zinc-500 transition hover:bg-red-500/10 hover:text-red-400 disabled:pointer-events-none disabled:opacity-30 sm:justify-self-center"
                aria-label={`Remove step ${i + 1}`}
              >
                <Trash2 className="size-4" />
              </button>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setSteps((prev) => [...prev, emptyStep('200')])}
          className="mt-2 inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-sm text-zinc-400 transition hover:bg-zinc-800 hover:text-white"
        >
          <Plus className="size-4" /> Add step
        </button>
      </div>

      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      <div className="flex justify-end gap-2 border-t border-zinc-800 pt-4">
        <button type="button" onClick={onCancel} className="rounded-lg px-4 py-2 text-sm font-medium text-zinc-300 hover:bg-zinc-800">
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:opacity-60"
        >
          {saving && <Spinner />}
          Create scenario
        </button>
      </div>
    </form>
  )
}

const inputCls =
  'w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-violet-500 focus:ring-2 focus:ring-violet-500/30 focus:outline-none'

function Field({ label, hint, className = '', children }: { label: string; hint?: string; className?: string; children: ReactNode }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 flex items-baseline gap-2 text-xs font-medium text-zinc-400">
        {label}
        {hint && <span className="font-normal text-zinc-600">{hint}</span>}
      </span>
      {children}
    </label>
  )
}

interface StepInputProps {
  label: string
  value: string
  onChange: (value: string) => void
  min?: number
  max?: number
  placeholder?: string
  step?: string
}

function StepInput({ label, value, onChange, min = 0, max, placeholder, step }: StepInputProps) {
  return (
    <label className="block">
      <span className="mb-0.5 block text-[11px] text-zinc-500 sm:sr-only">{label}</span>
      <input
        type="number"
        value={value}
        min={min}
        max={max}
        step={step}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        aria-label={label}
        className={`${inputCls} font-mono`}
      />
    </label>
  )
}
