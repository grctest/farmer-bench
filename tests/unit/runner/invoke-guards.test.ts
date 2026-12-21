/** Shared invoke-gate contract: terminated runs block mutations, keep reads/reflect. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { isTerminatedCallBlocked } from '../../../src/farmbench/runner/invoke-guards.ts';

// @lat: [[unit-runner#Runner unit tests#invoke guards]]
describe('invoke guards', () => {
  test('terminated runs keep reflect and reads callable', () => {
    expect(isTerminatedCallBlocked({ name: 'reflect' })).toBe(false);
    expect(isTerminatedCallBlocked({ name: 'get_observation' })).toBe(false);
    expect(isTerminatedCallBlocked({ name: 'get_memory' })).toBe(false);
    expect(isTerminatedCallBlocked({ name: 'end_day' })).toBe(true);
    expect(isTerminatedCallBlocked({ name: 'plant_field' })).toBe(true);
    expect(isTerminatedCallBlocked({ name: 'reflect_extra' })).toBe(true);
  });

  test('an explicit readOnly flag wins over the get_ name prefix', () => {
    // Paid `get_advice` mutates cash and owner time despite its name.
    expect(
      isTerminatedCallBlocked({ name: 'get_advice', readOnly: false }),
    ).toBe(true);
    expect(
      isTerminatedCallBlocked({
        name: 'get_insolvency_status',
        readOnly: true,
      }),
    ).toBe(false);
    // A mutation registered with readOnly: true is terminal-safe by contract.
    expect(
      isTerminatedCallBlocked({ name: 'custom_read', readOnly: true }),
    ).toBe(false);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(isTerminatedCallBlocked).not.toBeAny();
