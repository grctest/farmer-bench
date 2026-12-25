/** Round-2 coordinator regressions: invariants, NAV buckets and refusal codes. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { npcCapacityOccupancyRatio } from '../../src/farmbench/engine/competitor-arena.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { computeNav } from '../../src/farmbench/engine/scoring.ts';
import { assertAdviceState } from '../../src/farmbench/engine/state/invariants-extra.ts';
import { assertDiversifiedState } from '../../src/farmbench/engine/state/invariants-extra.ts';
import { assertValueAddedState } from '../../src/farmbench/engine/state/invariants-extra.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { isDomainRejectionCode } from '../../src/farmbench/tools/tool-codes.ts';

const catalog = await loadCatalogBundle();
const base = buildStartingState(catalog) as FarmState;

function withDiversified(events: unknown[]): FarmState {
  return {
    ...base,
    extendedSystems: {
      ...base.extendedSystems,
      diversified: {
        events,
        energySites: [],
        digesters: [],
        compost: [],
      },
    },
  } as unknown as FarmState;
}

describe('round-2 coordinator regressions', () => {
  test('guardian refusal codes are domain rejections, not harness faults', () => {
    for (const code of [
      'NOT_A_GUARDIAN_DOG',
      'GUARDIAN_NOT_LIVE',
      'GUARDIAN_UNHEALTHY',
      'GUARDIAN_WALK_STALE',
      'GUARDIAN_ALREADY_ASSIGNED',
    ]) {
      expect(isDomainRejectionCode(code)).toBe(true);
    }
  });

  test('diversified invariant rejects duplicate event ids and over-cap heads', () => {
    const valid = {
      id: 'AGRI-0-1',
      offeringId: 'u_pick',
      heads: 2,
      yearIndex: 0,
      day: 200,
      revenueCents: 100,
      labourCostCents: 10,
    };
    expect(() => assertDiversifiedState(withDiversified([valid]))).not.toThrow();
    expect(() =>
      assertDiversifiedState(withDiversified([valid, { ...valid }])),
    ).toThrow(/agritourism event is invalid/);
    expect(() =>
      assertDiversifiedState(withDiversified([{ ...valid, heads: 999 }])),
    ).toThrow(/agritourism event is invalid/);
  });

  test('advice invariant validates weather requests and deliveredSignals', () => {
    const invalidSignal = {
      id: 'sig-1',
      sourceId: 'market',
      topic: 'price',
      signalRef: 'ref',
      observation: { value: 1, errorBand: -1 },
      observedAt: { yearIndex: 0, day: 1 },
      dueAt: { yearIndex: 0, day: 1 },
      expiresYearIndex: 0,
      expiresDay: 1,
      costCents: 0,
      ownerHours: 0,
    };
    const state = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        infoNetwork: {
          deliveredSignals: { 'sig-1': invalidSignal },
        },
      },
    } as unknown as FarmState;
    expect(() => assertAdviceState(state)).toThrow(
      /delivered advice signal is invalid/,
    );
  });

  test('value-added invariant rejects an unknown line in the capacity ledger', () => {
    const state = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        valueAdded: {
          lines: [{ id: 'VAL-cheese-0-1-1', kind: 'cheese' }],
          batches: [],
          processedDayKey: '0-1',
          processedTodayKgByLine: { 'VAL-cheese-0-1-9': 10 },
        },
      },
    } as unknown as FarmState;
    expect(() => assertValueAddedState(state)).toThrow(
      /capacity ledger is invalid/,
    );
  });

  test('installed tile drainage adds a named structures NAV sub-bucket', () => {
    const drainage = {
      acres: 10,
      tileInstalled: true,
      tile: {
        spacingM: 15,
        depthM: 1.1,
        drainageCoefficientMmPerDay: 12,
        installCostCentsPerAcre: 95_000,
      },
      wetSpotFraction: 0,
      waterwayFraction: 0,
    };
    const state = {
      ...base,
      fields: base.fields.map((field, index) =>
        index === 0 ? { ...field, drainage } : field,
      ),
    } as unknown as FarmState;
    const nav = computeNav(state);
    expect(nav.fieldTileNavCents).toBeGreaterThan(0);
    expect(nav.structures).toBeGreaterThan(computeNav(base).structures);
  });

  test('arena occupancy is unclamped and exposes the unrounded ratio', () => {
    expect(
      npcCapacityOccupancyRatio({
        competitors: [],
        elevatorSlots: [
          {
            id: 'SLOT-0-1',
            elevatorId: 'elevator-1',
            day: 1,
            capacityUnits: 10,
            bookedUnits: 15,
          },
        ],
      }),
    ).toBe(1.5);
  });
});
