/** Finance catalog deadlines. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  loadFinanceCatalog,
  parseFinanceCatalog,
} from '../../../src/farmbench/catalog/finance.ts';

/** Filing deadlines fall within the calendar. */
// @lat: [[unit-catalog#Catalog unit tests#finance catalog deadlines]]
describe('finance catalog deadlines', () => {
  test('shipped programme deadlines fall within the 1-365 calendar', async () => {
    const catalog = await loadFinanceCatalog();
    expect(catalog.programs.length).toBeGreaterThan(0);
    for (const program of catalog.programs) {
      expect(Number.isInteger(program.deadline_day)).toBe(true);
      expect(program.deadline_day).toBeGreaterThanOrEqual(1);
      expect(program.deadline_day).toBeLessThanOrEqual(365);
    }
    const ids = catalog.programs.map((program) => program.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  test('rejects deadlines outside the calendar', async () => {
    const input = await loadFinanceCatalog();
    const late = structuredClone(input);
    const first = late.programs[0];
    if (first === undefined) throw new Error('Finance fixture has no programs');
    first.deadline_day = 366;
    expect(() => parseFinanceCatalog(late)).toThrow(/deadline_day/);
  });

  test('rejects duplicate programme ids', async () => {
    const input = await loadFinanceCatalog();
    const duplicate = structuredClone(input);
    const first = duplicate.programs[0];
    const second = duplicate.programs[1];
    if (first === undefined || second === undefined) {
      throw new Error('Finance fixture has too few programs');
    }
    second.id = first.id;
    expect(() => parseFinanceCatalog(duplicate)).toThrow(/duplicates id/);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(loadFinanceCatalog).not.toBeAny();
expectTypeOf(parseFinanceCatalog).not.toBeAny();
