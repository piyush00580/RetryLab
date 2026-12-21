import { describe, it, expect } from 'vitest';
import { evaluateAttempt } from '../src/services/evaluator.js';

const base = {
  currentStatusCode: 503,
  maxAttempts: 5,
  toleranceMs: 150,
};

const types = (violations) => violations.map((v) => v.type);

describe('evaluateAttempt', () => {
  it('returns no timing violations on the first attempt', () => {
    const violations = evaluateAttempt({ ...base, attempt: 1, gapMs: null, prevStep: null });
    expect(violations).toEqual([]);
  });

  it('flags IGNORED_RETRY_AFTER when the gap is shorter than Retry-After minus tolerance', () => {
    const violations = evaluateAttempt({
      ...base,
      attempt: 2,
      gapMs: 2000 - 150 - 1,
      prevStep: { statusCode: 429, retryAfterSec: 2 },
    });

    expect(types(violations)).toEqual(['IGNORED_RETRY_AFTER']);
    expect(violations[0]).toMatchObject({ attempt: 2, expectedMs: 2000, actualMs: 1849 });
  });

  it('passes when the gap is within tolerance of Retry-After', () => {
    const prevStep = { statusCode: 429, retryAfterSec: 2 };

    expect(evaluateAttempt({ ...base, attempt: 2, gapMs: 2000 - 150, prevStep })).toEqual([]);
    expect(evaluateAttempt({ ...base, attempt: 2, gapMs: 1900, prevStep })).toEqual([]);
    expect(evaluateAttempt({ ...base, attempt: 2, gapMs: 2500, prevStep })).toEqual([]);
  });

  it('flags PREMATURE_RETRY when expectedMinWaitMs is violated', () => {
    const violations = evaluateAttempt({
      ...base,
      attempt: 2,
      gapMs: 500,
      prevStep: { statusCode: 503, expectedMinWaitMs: 1000 },
    });

    expect(types(violations)).toEqual(['PREMATURE_RETRY']);
    expect(violations[0]).toMatchObject({ attempt: 2, expectedMs: 1000, actualMs: 500 });
  });

  it('does not flag PREMATURE_RETRY when expectedMinWaitMs is respected', () => {
    const violations = evaluateAttempt({
      ...base,
      attempt: 2,
      gapMs: 1000,
      prevStep: { statusCode: 503, expectedMinWaitMs: 1000 },
    });
    expect(violations).toEqual([]);
  });

  it('flags EXCESSIVE_ATTEMPTS when attempt exceeds maxAttempts', () => {
    const violations = evaluateAttempt({
      ...base,
      attempt: 6,
      gapMs: 5000,
      prevStep: { statusCode: 503, expectedMinWaitMs: 1000 },
    });

    expect(types(violations)).toEqual(['EXCESSIVE_ATTEMPTS']);
    expect(violations[0].attempt).toBe(6);
  });

  it('does not flag EXCESSIVE_ATTEMPTS at exactly maxAttempts', () => {
    const violations = evaluateAttempt({ ...base, attempt: 5, gapMs: 5000, prevStep: { statusCode: 503 } });
    expect(violations).toEqual([]);
  });
});
