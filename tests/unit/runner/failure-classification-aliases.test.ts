/** The published failure-classification aliases stay indistinguishable. */
import { describe, expect, test } from 'bun:test';
import {
  classifyFailure,
  classifyProviderFailure,
  failureClassForAttempt,
} from '../../../src/farmbench/runner/failure-classification.ts';

// @lat: [[runner-internals#Runner internals#Failure classification]]
describe('failure classification aliases', () => {
  test('both aliases resolve through the single classifyFailure authority', () => {
    expect(classifyProviderFailure).toBe(classifyFailure);
    expect(failureClassForAttempt).toBe(classifyFailure);
    const evidence = {
      hasProviderError: true,
      interrupted: false,
      agentFailure: false,
    };
    expect(classifyProviderFailure(evidence)).toBe(classifyFailure(evidence));
    expect(failureClassForAttempt(evidence)).toBe('provider_failure');
  });
});
