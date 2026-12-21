import { setTimeout as sleep } from 'node:timers/promises';
import Scenario from '../models/Scenario.js';
import TestRun from '../models/TestRun.js';
import { evaluateAttempt } from '../services/evaluator.js';

/**
 * Finds the run this request belongs to and atomically increments its step.
 * Explicit run id (header or ?runId=) wins; otherwise the scenario's latest
 * running run is continued, or a new one is started.
 * Returns null when an explicit run id does not exist for this scenario.
 */
async function claimRun(req, scenario) {
  const runId = req.get('X-RetryLab-Run-Id') || req.query.runId;
  const inc = { $inc: { currentStep: 1 } };

  if (runId) {
    // Scoping by scenarioId keeps a run from another scenario from being incremented.
    return TestRun.findOneAndUpdate({ _id: runId, scenarioId: scenario._id }, inc, { new: true });
  }

  const running = await TestRun.findOneAndUpdate(
    { scenarioId: scenario._id, status: 'running' },
    inc,
    { new: true, sort: { createdAt: -1 } }
  );
  if (running) return running;

  return TestRun.create({
    scenarioId: scenario._id,
    scenarioSlug: scenario.slug,
    label: req.get('X-RetryLab-Label') || req.query.label || '',
    currentStep: 1,
  });
}

export async function handleMockRequest(req, res) {
  const scenario = await Scenario.findOne({ slug: req.params.slug });
  if (!scenario) return res.status(404).json({ error: 'Scenario not found' });
  if (!scenario.steps.length) return res.status(400).json({ error: 'Scenario has no steps' });

  const run = await claimRun(req, scenario);
  if (!run) return res.status(404).json({ error: 'Run not found for this scenario' });
  const attempt = run.currentStep;
  const now = new Date();

  // Past the last step, keep replaying the final one.
  const stepIndex = Math.min(attempt - 1, scenario.steps.length - 1);
  const step = scenario.steps[stepIndex];
  const prevStep = attempt > 1 ? scenario.steps[Math.min(attempt - 2, scenario.steps.length - 1)] : null;

  const lastRequest = run.requests.at(-1);
  const gapMs = lastRequest ? now.getTime() - new Date(lastRequest.timestamp).getTime() : null;

  const violations = evaluateAttempt({
    attempt,
    gapMs,
    prevStep,
    currentStatusCode: step.statusCode,
    maxAttempts: scenario.maxAttempts,
    toleranceMs: scenario.toleranceMs,
  });

  const update = {
    $push: {
      requests: {
        attempt,
        method: req.method,
        timestamp: now,
        gapMs,
        statusCode: step.statusCode,
        retryAfterSec: step.retryAfterSec,
      },
      violations: { $each: violations },
    },
  };

  const isSuccess = step.statusCode >= 200 && step.statusCode < 300;
  if (isSuccess) {
    const hasViolations = run.violations.length > 0 || violations.length > 0;
    update.$set = { status: hasViolations ? 'failed' : 'passed' };
  }

  await TestRun.findByIdAndUpdate(run._id, update);

  if (step.delayMs > 0) await sleep(step.delayMs);

  if (step.retryAfterSec != null) res.set('Retry-After', String(step.retryAfterSec));
  res.set('X-RetryLab-Run-Id', run._id.toString());
  res.set('X-RetryLab-Attempt', String(attempt));

  const body = step.responseBody ?? { attempt, statusCode: step.statusCode };
  res.status(step.statusCode).json(body);
}
