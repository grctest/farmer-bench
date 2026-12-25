/** Coordinator regression: zoned ornament cut ledgers obey the same bounds as field stands. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';

// @lat: [[invariants#Invariants#Invariant hub]]
const catalog = await loadCatalogBundle();

function withZoneStand(stand: unknown): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    fields: base.fields.map((field, index) =>
      index === 0
        ? {
            ...field,
            zones: field.zones?.map((zone, zoneIndex) =>
              zoneIndex === 0 ? { ...zone, cropStand: stand } : zone,
            ),
          }
        : field,
    ),
  } as FarmState;
}

const VALID_LEDGER = {
  expectedCutsPerYear: 2,
  maturityStage: 'flowering' as const,
  windows: [
    { start: { month: 6, day: 1 }, end: { month: 9, day: 30 }, cuts: 2 },
  ],
  cutsThisYear: 0,
  cycleStartYearIndex: 0,
  cycleStartDay: 1,
};

describe('zoned flower cut ledger invariant', () => {
  test('rejects a zoned ornamental stand without a cut ledger', () => {
    const state = withZoneStand({ cropId: 'cut_flowers' });
    expect(() => assertStateInvariants(state)).toThrow(
      /zone Z-01 has a flower stand without a cut ledger/,
    );
  });

  test('rejects an out-of-range cut ledger on a zone', () => {
    const state = withZoneStand({
      cropId: 'cut_flowers',
      flowerCutting: { ...VALID_LEDGER, cutsThisYear: 9 },
    });
    expect(() => assertStateInvariants(state)).toThrow(
      /zone Z-01 has an invalid flower cut ledger/,
    );
  });

  test('accepts a plausible zoned flower cut ledger', () => {
    const state = withZoneStand({
      cropId: 'cut_flowers',
      flowerCutting: VALID_LEDGER,
    });
    expect(() => assertStateInvariants(state)).not.toThrow();
  });
});
