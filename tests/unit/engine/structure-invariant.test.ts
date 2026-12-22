/** FC3-INVARIANT-GAP: structure setpoint/capacity fields are validated. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

// @lat: [[unit-engine#Engine unit tests#tile drainage, blowouts and waterways]]
const catalog = await loadCatalogBundle();

describe('structure invariant', () => {
  test('rejects negative capacity and unphysical holding setpoints', () => {
    const base = buildStartingState(catalog);
    expect(() => assertStateInvariants(base)).not.toThrow();
    const structure = base.structures[0];
    if (structure === undefined) throw new Error('missing structure');
    const patched = (patch: Partial<typeof structure>): FarmState => ({
      ...base,
      structures: base.structures.map((entry, index) =>
        index === 0 ? { ...entry, ...patch } : entry,
      ),
    });
    expect(() => assertStateInvariants(patched({ capacity: -1 }))).toThrow();
    expect(() =>
      assertStateInvariants(patched({ holdingTempC: 99 })),
    ).toThrow();
    expect(() => assertStateInvariants(patched({ holdingRhPct: 120 }))).toThrow();
    expect(() => assertStateInvariants(patched({ condition: 101 }))).toThrow();
  });

  test('rejects a forged weed-resistance stamp', () => {
    const base = buildStartingState(catalog);
    expect(() => assertStateInvariants(base)).not.toThrow();
    const forged: FarmState = {
      ...base,
      fields: base.fields.map((entry, index) =>
        index === 0
          ? {
              ...entry,
              weedResistance: {
                factor: 1.5,
                mode: 'weeder' as const,
                sameModeStreak: 1,
                orderId: 'WO-1',
                yearIndex: 0,
                day: 10,
              },
            }
          : entry,
      ),
    };
    expect(() => assertStateInvariants(forged)).toThrow();
    const valid: FarmState = {
      ...forged,
      fields: forged.fields.map((entry, index) =>
        index === 0 && entry.weedResistance !== undefined
          ? { ...entry, weedResistance: { ...entry.weedResistance, factor: 0.5 } }
          : entry,
      ),
    };
    expect(() => assertStateInvariants(valid)).not.toThrow();
  });
});
