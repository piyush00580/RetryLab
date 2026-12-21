import axios, { isAxiosError } from 'axios'

export const API_BASE_URL = 'http://localhost:5000/api'

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
})

// ---------- Types (mirror the backend Mongoose models) ----------

export interface Step {
  statusCode: number
  delayMs: number
  retryAfterSec?: number
  expectedMinWaitMs?: number
  responseBody?: unknown
}

export interface Scenario {
  _id: string
  name: string
  description: string
  slug: string
  maxAttempts: number
  toleranceMs: number
  steps: Step[]
  createdAt: string
  updatedAt: string
}

export interface RequestLog {
  attempt: number
  method: string
  timestamp: string
  gapMs: number | null
  statusCode: number
  retryAfterSec?: number
}

export type ViolationType =
  | 'IGNORED_RETRY_AFTER'
  | 'PREMATURE_RETRY'
  | 'EXCESSIVE_ATTEMPTS'
  | 'DID_NOT_RECOVER'

export interface Violation {
  attempt: number
  type: ViolationType
  message: string
  expectedMs?: number
  actualMs?: number
}

export type RunStatus = 'running' | 'passed' | 'failed'

/** `GET /runs` populates scenarioId with name + slug (null if the scenario was deleted). */
export type ScenarioRef = Pick<Scenario, '_id' | 'name' | 'slug'>

export interface TestRun {
  _id: string
  scenarioId: string | ScenarioRef | null
  scenarioSlug: string
  label: string
  currentStep: number
  status: RunStatus
  requests: RequestLog[]
  violations: Violation[]
  createdAt: string
  updatedAt: string
}

export interface ScenarioWithRuns {
  scenario: Scenario
  runs: TestRun[]
}

export interface CreateScenarioInput {
  name: string
  description?: string
  maxAttempts?: number
  toleranceMs?: number
  steps: Step[]
}

export type SandboxMode = 'correct' | 'faulty'

// ---------- Helpers ----------

export const mockUrl = (slug: string) => `${API_BASE_URL}/mock/${slug}`

export function scenarioIdOf(run: TestRun): string | null {
  if (!run.scenarioId) return null
  return typeof run.scenarioId === 'string' ? run.scenarioId : run.scenarioId._id
}

export function errorMessage(err: unknown): string {
  if (isAxiosError(err)) {
    const data = err.response?.data as { error?: string } | undefined
    if (data?.error) return data.error
    if (!err.response) return 'Cannot reach the RetryLab API at ' + API_BASE_URL
    return err.message
  }
  return err instanceof Error ? err.message : 'Something went wrong'
}

// ---------- API calls ----------

export async function listScenarios(): Promise<Scenario[]> {
  const { data } = await api.get<Scenario[]>('/scenarios')
  return data
}

export async function getScenario(id: string): Promise<ScenarioWithRuns> {
  const { data } = await api.get<ScenarioWithRuns>(`/scenarios/${id}`)
  return data
}

export async function createScenario(input: CreateScenarioInput): Promise<Scenario> {
  const { data } = await api.post<Scenario>('/scenarios', input)
  return data
}

export async function deleteScenario(id: string): Promise<void> {
  await api.delete(`/scenarios/${id}`)
}

export async function listRuns(): Promise<TestRun[]> {
  const { data } = await api.get<TestRun[]>('/runs')
  return data
}

export async function runSandbox(scenarioId: string, mode: SandboxMode): Promise<TestRun> {
  const { data } = await api.post<TestRun>('/sandbox/run', { scenarioId, mode })
  return data
}
