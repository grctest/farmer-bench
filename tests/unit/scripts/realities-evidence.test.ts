/** Plan 19 evidence coverage. */
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { expectTypeOf } from 'expect-type';
import {
  parseRealityEvidence,
  parseRealityRegister,
} from '../../../scripts/realities_matrix.ts';

const register = readFileSync('plans/19-farming-realities-register.md', 'utf8');
const evidence = readFileSync('plans/19-reality-evidence.json', 'utf8');

/** Is deferred or excluded. */
function isDeferredOrExcluded(specification: string): boolean {
  return !/[✔＋]/u.test(specification) && /[◇✖]/u.test(specification);
}

// @lat: [[unit-scripts#Script unit tests#Plan 19 evidence coverage]]
describe('Plan 19 evidence coverage', () => {
  test('maps every active reality with all eight evidence fields', () => {
    const rows = parseRealityRegister(register);
    const mappings = parseRealityEvidence(evidence, rows);
    const active = rows.filter(
      (row) => !isDeferredOrExcluded(row.specification),
    );
    const missing = active
      .filter((row) => !mappings.has(row.id))
      .map((row) => row.id);
    expect(missing).toEqual([]);
    expect(mappings.size).toBeGreaterThanOrEqual(active.length);
    for (const row of active) {
      const mapping = mappings.get(row.id);
      expect(mapping).toBeDefined();
      expect(Object.keys(mapping ?? {})).toHaveLength(9);
    }
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(parseRealityEvidence).not.toBeAny();
expectTypeOf(parseRealityRegister).not.toBeAny();
