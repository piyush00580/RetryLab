/**
 * Evaluates a single retry attempt against the rules of the previous step.
 * Pure function: returns an array of violations (empty when the attempt is fine).
 */
export function evaluateAttempt({
  attempt,
  gapMs,
  prevStep,
  currentStatusCode,
  maxAttempts,
  toleranceMs = 150,
}) {
  const violations = [];

  if (attempt > maxAttempts) {
    violations.push({
      attempt,
      type: 'EXCESSIVE_ATTEMPTS',
      message: `Attempt ${attempt} exceeds max of ${maxAttempts} (responded ${currentStatusCode}).`,
    });
  }

  // First attempt (or no timing info) has nothing to compare against.
  if (!prevStep || gapMs == null) return violations;

  if (prevStep.retryAfterSec != null) {
    const expectedMs = prevStep.retryAfterSec * 1000;
    if (gapMs < expectedMs - toleranceMs) {
      violations.push({
        attempt,
        type: 'IGNORED_RETRY_AFTER',
        message: `Retried after ${gapMs}ms but Retry-After asked for ${expectedMs}ms.`,
        expectedMs,
        actualMs: gapMs,
      });
      return violations;
    }
  }

  if (prevStep.expectedMinWaitMs != null) {
    const expectedMs = prevStep.expectedMinWaitMs;
    if (gapMs < expectedMs - toleranceMs) {
      violations.push({
        attempt,
        type: 'PREMATURE_RETRY',
        message: `Retried after ${gapMs}ms; expected at least ${expectedMs}ms.`,
        expectedMs,
        actualMs: gapMs,
      });
    }
  }

  return violations;
}
