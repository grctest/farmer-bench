/**
 * Regression coverage for the value-added-direct-marketing v6 findings
 * VA-01..VA-09 (post-harvest line ids, line economics, record_isolation,
 * finished-good cold holding, deadline mirrors, specialty pricing, expiry-day
 * wording, limit orders and post-harvest expiry alerts).
 */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  postharvestAlerts,
  scheduledDeadline,
  valueAddedAlerts,
} from '../../../src/farmbench/engine/observe-alerts.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  advanceProcessingNight,
  buildProcessingLine,
  effectiveShelfLifeDays,
  processValueAddedBatch,
} from '../../../src/farmbench/engine/value-added-processing.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();

function cashRich(): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    finance: { ...base.finance, cashCents: 100_000_000 },
  };
}

function processedCheeseState() {
  const base = cashRich();
  const built = buildProcessingLine(base, 'cheese', base.clock);
  if (!built.ok) throw new TypeError('build failed');
  const withMilk: FarmState = {
    ...built.state,
    inventory: [
      ...built.state.inventory,
      {
        id: 'L-MILK-VA',
        productId: 'milk',
        quantity: 100,
        unit: 'kg',
        valueCents: 420_000,
      },
    ],
  };
  const processed = processValueAddedBatch(
    withMilk,
    built.data.id,
    'L-MILK-VA',
    withMilk.clock,
  );
  if (!processed.ok) throw new TypeError('process failed');
  const lot = processed.state.inventory.find((candidate) =>
    candidate.id.startsWith('VAL-LOT-'),
  );
  const batch = processed.state.extendedSystems?.valueAdded?.batches.at(-1);
  if (lot === undefined || batch === undefined) {
    throw new TypeError('missing finished lot or batch');
  }
  return { state: processed.state, lot, batch, lineId: built.data.id };
}

function atDay(state: FarmState, day: number): FarmState {
  return {
    ...state,
    clock: {
      ...state.clock,
      day,
      ticks: state.clock.yearIndex * 1460 + (day - 1) * 4,
    },
  };
}

describe('agent-readiness v6: value-added direct marketing', () => {
  test('VA-04: a finished good placed in a cooler extends its shelf life by 1.5x', () => {
    const { state, lot, batch } = processedCheeseState();
    expect(effectiveShelfLifeDays(state, batch)).toBe(60);
    const builtCooler = findTool('build_structure').invoke(state, {
      structureKind: 'flower_cooler',
    });
    expect(builtCooler.code).toBe('OK');
    const held = findTool('manage_storage').invoke(
      builtCooler.state,
      { action: 'hold_finished_good', lotId: lot.id },
      { catalog },
    );
    expect(held.code).toBe('OK');
    expect(() => assertStateInvariants(held.state)).not.toThrow();
    const heldBatch = held.state.extendedSystems?.valueAdded?.batches.at(-1);
    if (heldBatch === undefined) throw new TypeError('missing batch');
    expect(effectiveShelfLifeDays(held.state, heldBatch)).toBe(90);
    const status = findTool('get_value_added_status').invoke(
      held.state,
      {},
      { catalog },
    );
    const finished = (
      status.data as {
        finishedLots: { shelfLifeDays?: number; holdingTempC?: number }[];
      }
    ).finishedLots.find((row) => row.holdingTempC !== undefined);
    expect(finished?.holdingTempC).toBe(3.5);
    expect(finished?.shelfLifeDays).toBe(90);
  });

  test('VA-04 negative: without a serviceable cooler the multiplier stays 1.0', () => {
    const { state, lot } = processedCheeseState();
    const held = findTool('manage_storage').invoke(
      state,
      { action: 'hold_finished_good', lotId: lot.id },
      { catalog },
    );
    expect(held.code).toBe('PRECONDITION_FAILED');
    const batch = state.extendedSystems?.valueAdded?.batches.at(-1);
    if (batch === undefined) throw new TypeError('missing batch');
    expect(effectiveShelfLifeDays(state, batch)).toBe(60);
  });

  test('VA-05: the expiry deadline row names sell_direct and is pruned after sale', () => {
    const { state, lot } = processedCheeseState();
    const clock = { ...state.clock, day: 56 };
    const withClock: FarmState = { ...state, clock };
    const night = advanceProcessingNight(withClock, clock);
    const row = night.scheduled.find(
      (item) => item.kind === 'value_added_expiry_deadline',
    );
    expect(row).toBeDefined();
    if (row === undefined) throw new TypeError('missing deadline row');
    expect(
      scheduledDeadline(row, clock.yearIndex, clock.day).enablingTool,
    ).toBe('sell_direct');
    // Simulate the sale removing the finished lot, then run the Night pass.
    const sold: FarmState = {
      ...night,
      inventory: night.inventory.filter((candidate) => candidate.id !== lot.id),
    };
    const pruned = advanceProcessingNight(sold, clock);
    expect(
      pruned.scheduled.some(
        (item) => item.kind === 'value_added_expiry_deadline',
      ),
    ).toBe(false);
  });

  test('VA-06: specialty settlement redirects processed lots and still refuses expired ones', () => {
    const { state, lot, batch } = processedCheeseState();
    const settled = findTool('settle_specialty_contract').invoke(
      state,
      { lotId: lot.id, quantity: 1 },
      { catalog },
    );
    expect(settled.code).toBe('VALIDATION_ERROR');
    expect((settled.data as { redirect?: string[] }).redirect).toEqual([
      'sell_direct',
      'sell_product',
    ]);
    const expiryDay = batch.producedDay + batch.shelfLifeDays;
    const expiredState = atDay(state, expiryDay);
    const expired = findTool('settle_specialty_contract').invoke(
      expiredState,
      { lotId: lot.id, quantity: 1 },
      { catalog },
    );
    expect(expired.code).toBe('EXPIRED_PRODUCT');
  });

  test('VA-07: on the expiry day status and alerts point at disposal, which succeeds', () => {
    const { state, lot, batch } = processedCheeseState();
    const expiryDay = batch.producedDay + batch.shelfLifeDays;
    const expiryState = atDay(state, expiryDay);
    const alerts = valueAddedAlerts(expiryState);
    const spoilage = alerts.find(
      (alert) => alert.id === 'value_added:spoilage',
    );
    expect(spoilage?.enablingTool).toBe('dispose_expired_finished_good');
    const status = findTool('get_value_added_status').invoke(
      expiryState,
      {},
      { catalog },
    );
    const finished = (
      status.data as {
        finishedLots: {
          id: string;
          spoiled?: boolean;
          enablingTool?: string;
        }[];
      }
    ).finishedLots.find((row) => row.id === lot.id);
    expect(finished?.spoiled).toBe(true);
    expect(finished?.enablingTool).toBe('dispose_expired_finished_good');
    const disposed = findTool('dispose_expired_finished_good').invoke(
      expiryState,
      { lotId: lot.id },
      { catalog },
    );
    expect(disposed.code).toBe('OK');
  });

  test('VA-08: place_limit_order refuses a processed product with a redirect', () => {
    const base = cashRich();
    const schema = findTool('place_limit_order').inputSchema;
    expect(schema).toBeDefined();
    const refused = findTool('place_limit_order').invoke(
      base,
      { productId: 'processed_cheese', quantity: 10, priceCents: 500 },
      { catalog },
    );
    expect(refused.code).toBe('VALIDATION_ERROR');
    expect((refused.data as { redirect?: string[] }).redirect).toEqual([
      'sell_direct',
      'sell_product',
    ]);
    expect(
      refused.state.scheduled.some((item) => item.kind === 'limit_order'),
    ).toBe(false);
    const corn = findTool('place_limit_order').invoke(
      base,
      { productId: 'corn', quantity: 100, priceCents: 500 },
      { catalog },
    );
    expect(corn.code).toBe('OK');
    expect(
      corn.state.scheduled.some((item) => item.kind === 'limit_order'),
    ).toBe(true);
  });

  test('VA-09: post-harvest expiry alert fires on the expiry day with the disposal tool', () => {
    const base = cashRich();
    const graded: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        postharvest: { lines: [] },
      },
      inventory: [
        {
          id: 'LOT-GRADED-VA',
          productId: 'potato',
          quantity: 10,
          unit: 'cwt',
          valueCents: 100_000,
          grade: 'A',
          gradedAtYearIndex: 0,
          gradedAtDay: 1,
          gradedShelfLifeDays: 7,
          gradedSpoiled: false,
        },
        ...base.inventory,
      ],
    };
    const inside = postharvestAlerts(atDay(graded, 7));
    expect(
      inside.some(
        (alert) => alert.id === 'postharvest:LOT-GRADED-VA:shelf_life',
      ),
    ).toBe(false);
    const onExpiry = postharvestAlerts(atDay(graded, 8));
    const alert = onExpiry.find(
      (row) => row.id === 'postharvest:LOT-GRADED-VA:shelf_life',
    );
    expect(alert).toBeDefined();
    expect(alert?.enablingTool).toBe('dispose_expired_finished_good');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(buildProcessingLine).not.toBeAny();
expectTypeOf(processValueAddedBatch).not.toBeAny();
expectTypeOf(effectiveShelfLifeDays).not.toBeAny();
expectTypeOf(advanceProcessingNight).not.toBeAny();
