import { setTimeout as sleep } from 'node:timers/promises';
import { z } from 'zod';
import Scenario from '../models/Scenario.js';
import TestRun from '../models/TestRun.js';

const FAULTY_WAIT_MS = 500;
const BASE_BACKOFF_MS = 1000;

const runSchema = z.object({
  scenarioId: z.string().min(1),
  mode: z.enum(['correct', 'faulty']),
});

const LABELS = {
  correct: 'Sandbox: Correct Retry',
  faulty: 'Sandbox: Faulty Retry',
};

/** Retry-After in ms, from delta-seconds or an HTTP date; null when absent or unparseable. */
function parseRetryAfterMs(header) {
  if (header == null || header === '') return null;
  const seconds = Number(header);
  if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000);
  const date = Date.parse(header);
  return Number.isNaN(date) ? null : Math.max(0, date - Date.now());
}

function waitBeforeNextAttempt({ mode, response, step, attempt }) {
  if (mode === 'faulty') return FAULTY_WAIT_MS;

  const retryAfterMs = parseRetryAfterMs(response.headers.get('Retry-After'));
  if (retryAfterMs != null) return retryAfterMs;
  if (step?.expectedMinWaitMs != null) return step.expectedMinWaitMs;
  return BASE_BACKOFF_MS * 2 ** (attempt - 1);
}

/**
 * POST /api/sandbox/run
 * Drives a real retry loop against this server's own mock endpoint so a
 * scenario can be demoed with a well-behaved or a misbehaving client.
 */
export async function runSandbox(req, res) {
  const { scenarioId, mode } = runSchema.parse(req.body);

  const scenario = await Scenario.findById(scenarioId);
  if (!scenario) return res.status(404).json({ error: 'Scenario not found' });
  if (!scenario.steps.length) return res.status(400).json({ error: 'Scenario has no steps' });

  const run = await TestRun.create({
    scenarioId: scenario._id,
    scenarioSlug: scenario.slug,
    label: LABELS[mode],
  });

  const url = `http://localhost:${process.env.PORT || 5000}/api/mock/${scenario.slug}`;
  const headers = { 'X-RetryLab-Run-Id': run._id.toString() };

  let attempt = 0;
  let succeeded = false;

  while (true) {
    attempt += 1;
    const response = await fetch(url, { headers });
    await response.arrayBuffer(); // drain the body so the connection is released

    if (response.ok) {
      succeeded = true;
      break;
    }
    if (attempt >= scenario.maxAttempts) break;

    // The step that produced this response (the mock replays the last step past the end).
    const step = scenario.steps[Math.min(attempt - 1, scenario.steps.length - 1)];
    await sleep(waitBeforeNextAttempt({ mode, response, step, attempt }));
  }

  // The mock only closes a run on 2xx; close it here so it isn't left 'running'
  // (and picked up by later mock requests that carry no run id).
  if (!succeeded) {
    await TestRun.findByIdAndUpdate(run._id, {
      $set: { status: 'failed' },
      $push: {
        violations: {
          attempt,
          type: 'DID_NOT_RECOVER',
          message: `Gave up after ${attempt} attempt(s) without a 2xx response.`,
        },
      },
    });
  }

  const updated = await TestRun.findById(run._id);
  res.json(updated);
}
