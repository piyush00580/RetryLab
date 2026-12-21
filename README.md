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

## Step-by-Step Walkthrough & Screenshots

### 1. Main Dashboard

View all configured scenarios, their step sequences, retry tolerance, and copyable mock endpoint URLs.

![Main Dashboard](screenshots/Main_Dashboard.png)

### 2. Create a Scenario & View Dashboard

Open the **New Scenario** modal (with the one-click `503 → 429 → 200` preset), create a scenario, and view its generated mock URL on the dashboard.

![New Scenario Modal](screenshots/App_01_Dashboard.png)
![Scenarios Dashboard](screenshots/App_Dashboard_2.png)

### 3. Sandbox — Correct Retry Run

Run **Correct Retry** (honors `Retry-After` and exponential backoff) and inspect the resulting `PASSED` verdict, Recharts timeline, and request log.

![Sandbox Correct Retry Controls](screenshots/App_SandBox_Passed_1.png)
![Sandbox Correct Retry Results](screenshots/App_Sandbox_Passed_2.png)

### 4. Sandbox — Faulty Retry Run

Run **Faulty Retry** (fixed 500ms loop that ignores headers) and inspect the grading output, timeline, and request log.

![Sandbox Faulty Retry Controls](screenshots/App_Sandbox_Failed_1.png)
![Sandbox Faulty Retry Results](screenshots/App_Sandbox_Failed_2.png)

### 5. Automated Unit Tests (Vitest — 7/7 Passing)

Verified timing tolerances, `IGNORED_RETRY_AFTER`, `PREMATURE_RETRY`, and `EXCESSIVE_ATTEMPTS` edge cases.

![Vitest Passing](screenshots/Tests_Passing.png)

## AI Tool Usage (Code0 / `frigga.code0`)

### Task 1 — Atomic Concurrency & Evaluator Review

Prompted Code0 to review `backend/src/controllers/mockController.js` and `backend/src/services/evaluator.js` for atomic step incrementing under concurrency and edge cases in `gapMs`, `Retry-After`, and non-`2xx` runs.

- **Impact:** Code0 flagged a cross-scenario `runId` validation gap (`findByIdAndUpdate` instead of scoping by `scenarioId`), which was fixed using `findOneAndUpdate({ _id: runId, scenarioId: scenario._id })` returning `404` on mismatch.

![Code0 Task 1 — Prompt & Atomic Increments](screenshots/MockAndEvaluator_1.png)
![Code0 Task 1 — Race Conditions & Edge Cases](screenshots/MockAndEvaluator_2.png)
![Code0 Task 1 — Summary](screenshots/MockAndEvaluator_3.png)

### Task 2 — Frontend Timeline & API Client Review

Prompted Code0 to compare `frontend/src/components/TimelineChart.tsx` and `frontend/src/api/client.ts` against `backend/src/services/evaluator.js` for expected-wait parity and deleted-scenario edge cases.

- **Impact:** Confirmed both frontend and backend follow the same precedence (`retryAfterSec` → `expectedMinWaitMs` → `null`), and that `TimelineChart` degrades gracefully when a scenario is deleted.

![Code0 Task 2 — Prompt & File Reads](screenshots/Frontend_1.png)
![Code0 Task 2 — Backend vs Frontend Comparison](screenshots/Frontend_2.png)
![Code0 Task 2 — Summary](screenshots/Frontend_3.png)

### Task 3 — Sandbox Retry Loop & Edge-Case Review
Prompted Code0 to review `backend/src/controllers/sandboxController.js` to compare `correct` vs. `faulty` retry loops, exponential backoff, `Retry-After` parsing, and non-`2xx` termination.
- **Impact & Verification:** Verified `correct` mode prioritizes `parseRetryAfterMs()` → `step.expectedMinWaitMs` → exponential backoff (`BASE_BACKOFF_MS * 2 ** (attempt - 1)`), while `faulty` mode waits a fixed 500ms ignoring headers. Also surfaced edge cases including malformed/HTTP-date `Retry-After` headers, `maxAttempts <= 0`, and missing `try/catch` around `fetch` if the mock server is unreachable.

![Code0 Task 3 — Sandbox Retry Loops Comparison](screenshots/Sandbox_Review_1.png)
![Code0 Task 3 — Edge Cases & Bottom Line](screenshots/Sandbox_Review_2.png)

## Local Setup

### 1. Backend

````powershell
cd backend
npm install
cp .env.example .env   # Add your MONGODB_URI and PORT=5000
npm run dev
````

### 2. Frontend
```powershell
cd frontend
npm install
npm run dev
````
