# RetryLab — API Failure Simulation & Retry Testing Platform

RetryLab is a full-stack MERN platform for simulating real-world API failures (`429`, `503`, `500`, custom delays, and `Retry-After` headers) and automatically grading how well HTTP clients handle retries.

## Features
- **Scripted Failure Scenarios:** Define ordered response steps (`statusCode`, `delayMs`, `retryAfterSec`, `expectedMinWaitMs`) with a unique mock endpoint at `/api/mock/:slug`.
- **Atomic Step Tracking:** Uses MongoDB `$inc` via `findOneAndUpdate` to safely increment steps under concurrent requests, with scenario-scoped `runId` validation.
- **Automated Retry Grading:** Pure evaluation engine (`evaluator.js`) flags:
  - `IGNORED_RETRY_AFTER` — retried before `Retry-After * 1000 - toleranceMs`.
  - `PREMATURE_RETRY` — retried before `expectedMinWaitMs - toleranceMs`.
  - `EXCESSIVE_ATTEMPTS` — exceeded `maxAttempts`.
  - `DID_NOT_RECOVER` — run exhausted retries without receiving a `2xx` response.
- **Built-In Sandbox Runner:** One-click **Correct Retry** (respects `Retry-After` / exponential backoff) vs. **Faulty Retry** (fixed 500ms loop) against the live mock endpoint.
- **Interactive Dashboard & Timeline:** React + TypeScript + Tailwind CSS v4 + Recharts visualization comparing actual retry gaps against expected wait times.

## Tech Stack
- **Backend:** Node.js, Express.js, MongoDB Atlas (Mongoose), Zod, Vitest
- **Frontend:** React, TypeScript, Vite, Tailwind CSS v4, Axios, Recharts, Lucide React

## Screenshots

### Dashboard & Scenario Builder
![RetryLab Dashboard](screenshots/App_01_Dashboard.png)

### Sandbox — Correct Retry (`PASSED`)
![Sandbox Passed](screenshots/App_02_SandboxPassed.png)

### Sandbox — Faulty Retry (`FAILED` with Violations)
![Sandbox Failed](screenshots/App_03_SandboxFailed.png)

### Automated Unit Tests (Vitest — 7/7 Passing)
![Vitest Passing](screenshots/Tests_Passing.png)

## AI Tool Usage (Code0 / `frigga.code0`)
1. **Task 1 — Atomic Concurrency & Evaluator Review** (`screenshots/Code0_01_MockAndEvaluator.png`)
   - Prompted Code0 to review `backend/src/controllers/mockController.js` and `backend/src/services/evaluator.js`.
   - **Impact:** Code0 surfaced a cross-scenario `runId` validation gap (`findByIdAndUpdate` instead of scoping by `scenarioId`), which was fixed using `findOneAndUpdate({ _id: runId, scenarioId: scenario._id })` returning `404` on mismatch.
2. **Task 2 — Frontend Timeline & API Client Review** (`screenshots/Code0_02_Frontend.png`)
   - Prompted Code0 to compare `frontend/src/components/TimelineChart.tsx` and `frontend/src/api/client.ts` against `backend/src/services/evaluator.js` for wait-calculation parity and deleted-scenario edge cases.

![Code0 Task 1](screenshots/Code0_01_MockAndEvaluator.png)
![Code0 Task 2](screenshots/Code0_02_Frontend.png)

## Local Setup

### 1. Backend
```powershell
cd backend
npm install
cp .env.example .env   # Add your MONGODB_URI and PORT=5000
npm run dev