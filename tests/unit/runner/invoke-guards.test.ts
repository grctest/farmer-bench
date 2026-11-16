/** Shared invoke-gate contract: terminated runs block everything but reflect/get_*. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { isTerminatedCallBlocked } from '../../../src/farmbench/runner/invoke-guards.ts';

// @lat: [[unit-runner#Runner unit tests#invoke guards]]
describe('invoke guards', () => {
  test('terminated runs keep reflect and reads callable', () => {
    expect(isTerminatedCallBlocked('reflect')).toBe(false);
    expect(isTerminatedCallBlocked('get_observation')).toBe(false);
    expect(isTerminatedCallBlocked('get_memory')).toBe(false);
    expect(isTerminatedCallBlocked('end_day')).toBe(true);
    expect(isTerminatedCallBlocked('plant_field')).toBe(true);
    expect(isTerminatedCallBlocked('reflect_extra')).toBe(true);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(isTerminatedCallBlocked).not.toBeAny();
