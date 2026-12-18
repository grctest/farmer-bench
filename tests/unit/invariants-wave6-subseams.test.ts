/** Wave 6 invariants: gridQuality and extended-systems sub-seam bounds. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';

// @lat: [[invariants#Invariants#Invariant hub]]
const catalog = await loadCatalogBundle();

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function withExtended(
  base: FarmState,
  patch: NonNullable<FarmState['extendedSystems']>,
): FarmState {
  return {
    ...base,
    extendedSystems: { ...base.extendedSystems, ...patch },
  };
}

const VALID_GRID_FIELD = {
  qDay: 0.8,
  qDayByZone: { 'Z-01': 0.9, 'Z-02': 0.7 },
  yearIndex: 0,
  day: 1,
  checksum: 'abc123',
} as const;

describe('gridQuality invariants', () => {
  test('bounded qDay, zone means, dates, checksum and burn receipt pass', () => {
    const state: FarmState = {
      ...baseState(),
      gridQuality: {
        fields: {
          'F-001': {
            ...VALID_GRID_FIELD,
            burn: {
              cells: 10,
              burnedCells: 4,
              floorCells: 1,
              worstFactor: 0.5,
              byZone: {
                'Z-01': {
                  cells: 6,
                  burnedCells: 1,
                  floorCells: 0,
                  worstFactor: 0.9,
                },
                'Z-02': {
                  cells: 4,
                  burnedCells: 3,
                  floorCells: 1,
                  worstFactor: 0.5,
                },
              },
            },
          },
        },
      },
    };
    expect(() => assertStateInvariants(state)).not.toThrow();
  });

  test('out-of-range means, future dates, empty checksums and inconsistent burns fail', () => {
    const base = baseState();
    const reject = (entry: Record<string, unknown>, pattern: RegExp) => {
      const state = {
        ...base,
        gridQuality: { fields: { 'F-001': entry } },
      } as unknown as FarmState;
      expect(() => assertStateInvariants(state)).toThrow(pattern);
    };
    reject({ ...VALID_GRID_FIELD, qDay: 1.2 }, /qDay/);
    reject({ ...VALID_GRID_FIELD, qDayByZone: { 'Z-01': 1.5 } }, /qDay/);
    reject({ ...VALID_GRID_FIELD, day: 0 }, /date/);
    reject({ ...VALID_GRID_FIELD, checksum: '' }, /checksum/);
    reject(
      {
        ...VALID_GRID_FIELD,
        burn: {
          cells: 2,
          burnedCells: 3,
          floorCells: 0,
          worstFactor: 0.5,
          byZone: {},
        },
      },
      /burn/,
    );
    reject(
      {
        ...VALID_GRID_FIELD,
        burn: {
          cells: 2,
          burnedCells: 1,
          floorCells: 0,
          worstFactor: 0.5,
          byZone: {
            'Z-01': {
              cells: 1,
              burnedCells: 1,
              floorCells: 0,
              worstFactor: 0.5,
            },
          },
        },
      },
      /sum/,
    );
  });
});

describe('extended-systems sub-seam invariants', () => {
  test('processor slot ledger rejects negative booked head', () => {
    const base = baseState();
    const valid = withExtended(base, {
      processorSlotLedger: { 'processor:0-1': 4 },
    });
    expect(() => assertStateInvariants(valid)).not.toThrow();
    const invalid = withExtended(valid, {
      processorSlotLedger: { 'processor:0-1': -1 },
    });
    expect(() => assertStateInvariants(invalid)).toThrow(/processorSlotLedger/);
  });

  test('mixing-pad spills reject duplicate ids and a high-water behind retained ids', () => {
    const base = baseState();
    const spill = {
      id: 'MIXSPILL-0-1-F-001-7',
      fieldId: 'F-001',
      spillKg: 12.5,
      contained: false,
      cleanupCostCents: 0,
      reportable: false,
      nearWellhead: false,
      yearIndex: 0,
      day: 1,
    };
    const valid = withExtended(base, {
      mixingPadSpills: [spill],
      mixingPadSpillHighWater: 7,
    });
    expect(() => assertStateInvariants(valid)).not.toThrow();
    const behind = withExtended(valid, { mixingPadSpillHighWater: 6 });
    expect(() => assertStateInvariants(behind)).toThrow(/HighWater/);
    const duplicated = withExtended(base, {
      mixingPadSpills: [spill, { ...spill }],
      mixingPadSpillHighWater: 7,
    });
    expect(() => assertStateInvariants(duplicated)).toThrow(/duplicate/);
  });

  test('ancillary income rejects a phase total above the published cap', () => {
    const base = baseState();
    const atCap = withExtended(base, {
      ancillary: {
        incomeCents: 1_000,
        capYearIndex: 0,
        capDay: 1,
        capPhase: 'morning',
        recordedThisPhaseCents: 6_000,
      },
    });
    expect(() => assertStateInvariants(atCap)).not.toThrow();
    const overCap = withExtended(base, {
      ancillary: {
        incomeCents: 1_000,
        capYearIndex: 0,
        capDay: 1,
        capPhase: 'morning',
        recordedThisPhaseCents: 6_001,
      },
    });
    expect(() => assertStateInvariants(overCap)).toThrow(/phase cap/);
  });
});
