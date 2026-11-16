/** Typed IDs. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  createId,
  idSequence,
  type MachineId,
  parseId,
} from '../../../src/farmbench/core/ids.ts';

/** Provides a typed sink to prove field and machine IDs are not interchangeable. */
function consumeMachineId(id: MachineId): MachineId {
  return id;
}

// @lat: [[unit-core#Core unit tests#typed IDs]]
describe('typed IDs', () => {
  test('generates and parses stable IDs with at least three digits', () => {
    expect(String(createId('field', 1))).toBe('F-001');
    expect(String(createId('workOrder', 1000))).toBe('WO-1000');
    expect(String(parseId('contract', 'C-027'))).toBe('C-027');
    expect(idSequence('contract', 'C-027')).toBe(27);
  });

  test('rejects invalid prefixes, sequences, and non-canonical padding', () => {
    expect(() => createId('field', 0)).toThrow(RangeError);
    expect(() => parseId('field', 'M-001')).toThrow(TypeError);
    expect(() => parseId('field', 'F-0001')).toThrow(TypeError);
  });

  test('prevents IDs from different domains from being assigned interchangeably', () => {
    expect(String(consumeMachineId(createId('machine', 2)))).toBe('M-002');
    // @ts-expect-error A field ID cannot be used where a machine ID is required.
    consumeMachineId(createId('field', 2));
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(createId).not.toBeAny();
expectTypeOf(idSequence).not.toBeAny();
expectTypeOf(parseId).not.toBeAny();
