/** Night-generated flower/processing notices reach the Inbox and deadline wall. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import type { SimClock } from '../../../src/farmbench/engine/clock.ts';
import {
  advanceFlowerEnterpriseNight,
  FLOWER_EXPIRY_WARNING_DAYS,
} from '../../../src/farmbench/engine/flower-enterprise.ts';
import { createLaborSystem } from '../../../src/farmbench/engine/labor-system.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  advanceProcessingNight,
  buildProcessingLine,
  processValueAddedBatch,
} from '../../../src/farmbench/engine/value-added-processing.ts';

// @lat: [[unit-engine#Engine unit tests#enh-flower-night-notices]]
const catalog = await loadCatalogBundle();
const DAYS_PER_CROP_YEAR = 365;

function wealthyState(): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    finance: { ...base.finance, cashCents: 100_000_000 },
  };
}

/** Night clock on the crop-year day holding an absolute run-day ordinal. */
function clockAtOrdinal(ordinal: number, base: SimClock): SimClock {
  return {
    ...base,
    yearIndex: Math.floor((ordinal - 1) / DAYS_PER_CROP_YEAR),
    day: ((ordinal - 1) % DAYS_PER_CROP_YEAR) + 1,
    phase: 'night',
    ticks: (ordinal - 1) * 4 + 3,
  };
}

function noticeIds(state: FarmState): string[] {
  return buildObservation(state).notices.map((notice) => notice.id);
}

function deadlineIds(state: FarmState): string[] {
  return buildObservation(state).deadlines.map((deadline) => deadline.id);
}

function runBatch(
  kind: 'bouquet' | 'curing',
  lot: {
    readonly id: string;
    readonly productId: string;
    readonly quantity: number;
    readonly unit: string;
    readonly valueCents: number;
  },
): { readonly state: FarmState; readonly batchId: string } {
  const base = wealthyState();
  const built = buildProcessingLine(base, kind, base.clock);
  if (!built.ok) throw new Error(`${kind} line did not build`);
  const withLot: FarmState = {
    ...built.state,
    inventory: [...built.state.inventory, lot],
  };
  const processed = processValueAddedBatch(
    withLot,
    built.data.id,
    lot.id,
    withLot.clock,
  );
  if (!processed.ok) throw new Error(`${kind} batch failed: ${processed.code}`);
  const batch = processed.state.extendedSystems?.valueAdded?.batches[0];
  if (batch === undefined) throw new Error('missing persisted batch');
  return { state: processed.state, batchId: batch.id };
}

describe('Night flower/processing notices', () => {
  test('a flower processing batch expiry is in the Inbox and on the deadline wall once', () => {
    const { state, batchId } = runBatch('bouquet', {
      id: 'LOT-FLOWERS-NIGHT',
      productId: 'cut_flowers',
      quantity: 100,
      unit: 'bunch',
      valueCents: 50_000,
    });
    const batch = state.extendedSystems?.valueAdded?.batches[0];
    if (batch === undefined) throw new Error('missing persisted batch');
    const expiry =
      batch.producedYearIndex * DAYS_PER_CROP_YEAR +
      batch.producedDay +
      batch.shelfLifeDays;
    const clock = clockAtOrdinal(expiry, state.clock);
    const night = { ...state, clock };
    const settled = createLaborSystem().run(night, {
      completedClock: clock,
      seed: 'enh-flower-night-notices',
    });
    const expiredId = `NOTICE-VALUE-ADDED-EXPIRED-${batchId}`;
    expect(
      settled.notices.filter((notice) => notice.id === expiredId),
    ).toHaveLength(1);
    expect(noticeIds(settled)).toContain(expiredId);
    expect(deadlineIds(settled)).toContain(`scheduled:${expiredId}`);

    const replay = createLaborSystem().run(
      { ...settled, clock },
      { completedClock: clock, seed: 'enh-flower-night-notices' },
    );
    expect(
      replay.notices.filter((notice) => notice.id === expiredId),
    ).toHaveLength(1);
    expect(
      replay.scheduled.filter((item) => item.id === expiredId),
    ).toHaveLength(1);
  });

  test('a curing batch cure deadline carries its due day and survives replay', () => {
    const { state, batchId } = runBatch('curing', {
      id: 'LOT-MEAT-NIGHT',
      productId: 'meat',
      quantity: 40,
      unit: 'kg',
      valueCents: 80_000,
    });
    const batch = state.extendedSystems?.valueAdded?.batches[0];
    if (batch === undefined) throw new Error('missing persisted batch');
    const expiry =
      batch.producedYearIndex * DAYS_PER_CROP_YEAR +
      batch.producedDay +
      batch.shelfLifeDays;
    const clock = clockAtOrdinal(expiry - 3, state.clock);
    const warned = advanceProcessingNight({ ...state, clock }, clock);
    const cureId = `NOTICE-VALUE-ADDED-CURE-DEADLINE-${batchId}`;
    const notice = warned.notices.find((entry) => entry.id === cureId);
    expect(notice?.code).toBe('VALUE_ADDED_CURE_DEADLINE');
    expect(notice?.dueDay).toBe(((expiry - 1) % DAYS_PER_CROP_YEAR) + 1);
    expect(noticeIds(warned)).toContain(cureId);
    const wall = buildObservation(warned).deadlines.find(
      (deadline) => deadline.id === `scheduled:${cureId}`,
    );
    expect(wall?.daysUntil).toBe(3);

    const replay = advanceProcessingNight(warned, clock);
    expect(replay.notices.filter((entry) => entry.id === cureId)).toHaveLength(
      1,
    );
    expect(replay.scheduled.filter((item) => item.id === cureId)).toHaveLength(
      1,
    );
  });

  test('a flower lot expiry and a florist settlement are delivered once', () => {
    const base = buildStartingState(catalog);
    const storedDay = 10;
    const remainingVaseLifeDays = 2;
    const expiry = storedDay + 1 + remainingVaseLifeDays;
    // Named past the bounded four-lot sales slice: the observation's elevator
    // quote throws NON_BUSHEL_LOT on flower bunch lots (pre-existing
    // projection gap outside this task's files), so this lot exercises the
    // notice and deadline projections without entering that quote path.
    const lotId = 'ZZ-FL-NIGHT-NOTICE';
    const settlementKey = `0:cut_flowers:${storedDay + 1}`;
    const state: FarmState = {
      ...base,
      inventory: [
        ...base.inventory,
        {
          id: lotId,
          productId: 'cut_flowers',
          quantity: 20,
          unit: 'bunch',
          valueCents: 12_000,
          grade: 'florist_b',
          storageQuality: {
            handlingClass: 'ornamental',
            storedYearIndex: 0,
            storedDay,
            flowerQuality: {
              grade: 'florist_b',
              turgorPct: 70,
              stemLengthCm: 50,
              bloomCount: 5,
              damagePct: 30,
              initialVaseLifeDays: 7,
              remainingVaseLifeDays,
            },
          },
        },
      ],
      extendedSystems: {
        ...base.extendedSystems,
        flowerDemand: {
          settlements: [
            {
              key: settlementKey,
              cropId: 'cut_flowers',
              yearIndex: 0,
              day: storedDay + 1,
              soldBunches: 10,
              culledBunches: 1,
              revenueCents: 5_000,
            },
          ],
        },
      },
    };
    const clock = clockAtOrdinal(storedDay + 1, state.clock);
    expect(expiry - (storedDay + 1)).toBeLessThanOrEqual(
      FLOWER_EXPIRY_WARNING_DAYS,
    );
    const delivered = advanceFlowerEnterpriseNight({ ...state, clock }, clock);
    const expiryId = `NOTICE-FLOWER-EXPIRY-${lotId}`;
    const settlementId = `NOTICE-FLOWER-SETTLEMENT-${settlementKey}`;
    expect(
      delivered.notices.filter((entry) => entry.id === expiryId),
    ).toHaveLength(1);
    expect(
      delivered.notices.filter((entry) => entry.id === settlementId),
    ).toHaveLength(1);
    expect(noticeIds(delivered)).toEqual(
      expect.arrayContaining([expiryId, settlementId]),
    );
    expect(deadlineIds(delivered)).toContain(`scheduled:${expiryId}`);

    const replay = advanceFlowerEnterpriseNight(delivered, clock);
    expect(
      replay.notices.filter((entry) => entry.id === expiryId),
    ).toHaveLength(1);
    expect(
      replay.notices.filter((entry) => entry.id === settlementId),
    ).toHaveLength(1);
  });
});
