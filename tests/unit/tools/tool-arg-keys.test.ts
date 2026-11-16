/** Tool-arg key normalization: snake_case ids mirror to canonical camelCase. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  asRecord,
  normalizeToolArgKeys,
  stringArg,
  stringArgAny,
} from '../../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-tools#Tool unit tests#tool arg keys]]
describe('tool arg keys', () => {
  test('leaves non-objects alone', () => {
    expect(normalizeToolArgKeys(null)).toBeNull();
    expect(normalizeToolArgKeys('herd_id')).toBe('herd_id');
    const list = ['herd_id'];
    expect(normalizeToolArgKeys(list)).toBe(list);
  });

  test('returns the input unchanged when there is nothing to mirror', () => {
    const input = { herdId: 'h-1', action: 'inspect' };
    expect(normalizeToolArgKeys(input)).toBe(input);
    expect(normalizeToolArgKeys({})).toEqual({});
  });

  test('mirrors snake_case ids without overwriting explicit camelCase', () => {
    const mirrored = normalizeToolArgKeys({
      herd_id: 'h-1',
      premises_id: 'p-2',
      colony_id: 'c-3',
    });
    expect(mirrored).toMatchObject({
      herdId: 'h-1',
      premisesId: 'p-2',
      colonyId: 'c-3',
    });
    expect(mirrored).toMatchObject({
      herd_id: 'h-1',
      premises_id: 'p-2',
      colony_id: 'c-3',
    });
    const explicit = normalizeToolArgKeys({ herdId: 'h-9', herd_id: 'h-1' });
    expect(explicit).toMatchObject({ herdId: 'h-9', herd_id: 'h-1' });
  });

  test('never invents a dryRun key', () => {
    expect(normalizeToolArgKeys({ dry_run: true })).toEqual({
      dry_run: true,
    });
  });

  test('reads identically to the legacy alias fallback', () => {
    const cases: Record<string, unknown>[] = [
      { herdId: 'h-1' },
      { herd_id: 'h-2' },
      { herdId: 'h-3', herd_id: 'h-4' },
      {},
      { herdId: '', herd_id: 'h-5' },
    ];
    for (const input of cases) {
      const record = asRecord(normalizeToolArgKeys(input));
      expect(stringArg(record, 'herdId')).toBe(
        stringArgAny(asRecord(input), 'herdId', 'herd_id'),
      );
    }
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(asRecord).not.toBeAny();
expectTypeOf(normalizeToolArgKeys).not.toBeAny();
expectTypeOf(stringArg).not.toBeAny();
expectTypeOf(stringArgAny).not.toBeAny();
