/** Value-added processing: capital lines, finished lots and shelf life. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  advanceProcessingNight,
  buildProcessingLine,
  isProcessingLineId,
  LB_PER_KG,
  PROCESSING_LINES,
  processValueAddedBatch,
  VALUE_ADDED_LABOUR_CENTS_PER_MINUTE,
} from '../../../src/farmbench/engine/value-added-processing.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();

function wealthy(): FarmState {
  return {
    ...buildStartingState(catalog),
    finance: { ...buildStartingState(catalog).finance, cashCents: 100_000_000 },
  };
}

function lineAndLot() {
  const built = buildProcessingLine(wealthy(), 'cheese', wealthy().clock);
  if (!built.ok) throw new TypeError('build failed');
  const lineId = built.data.id;
  const lotId = 'LOT-MILK-1';
  const withLot = {
    ...built.state,
    inventory: [
      ...built.state.inventory,
      {
        id: lotId,
        productId: 'milk',
        quantity: 100,
        unit: 'kg',
        valueCents: 500_000,
      },
    ],
  };
  return { state: withLot, lineId, lotId };
}

// @lat: [[unit-engine#Value-added processing]]
describe('value-added processing', () => {
  test('line ids are a closed vocabulary', () => {
    expect(isProcessingLineId('cheese')).toBe(true);
    expect(isProcessingLineId('dragon')).toBe(false);
  });

  test('every published line clears variable cost and a raw-input floor', () => {
    // Conservative raw-input targets per published input class (cents per
    // input kg): catalog milk at 19 c/lb, a produce crop, a meat carcass and a
    // flower bunch. No line may be structurally loss-making before the raw
    // input even enters.
    const rawInputFloorCentsPerKg: Readonly<Record<string, number>> = {
      milk: 42,
      produce: 60,
      meat: 600,
      flower: 150,
    };
    for (const [kind, profile] of Object.entries(PROCESSING_LINES)) {
      const revenuePerInputKg =
        profile.yieldRatio * profile.salePriceCentsPerKg;
      const variableCostPerInputKg =
        profile.labourMinutesPerKg * VALUE_ADDED_LABOUR_CENTS_PER_MINUTE +
        profile.energyCentsPerKg;
      const rawInput = rawInputFloorCentsPerKg[profile.inputProductId];
      expect(rawInput, `${kind} raw input floor`).toBeDefined();
      expect(
        revenuePerInputKg,
        `${kind} must clear variable cost`,
      ).toBeGreaterThan(variableCostPerInputKg);
      expect(
        revenuePerInputKg - variableCostPerInputKg,
        `${kind} must leave a margin over the raw-input floor`,
      ).toBeGreaterThan(rawInput ?? 0);
    }
  });

  test('milk, produce and meat lines recover raw cost and pay back inside 365 days', () => {
    const rawPriceCentsPerKg: Readonly<Record<string, number>> = {
      milk: 19 * LB_PER_KG,
      produce: (1_200 * LB_PER_KG) / 100,
      meat: 210 * LB_PER_KG,
    };
    const catalogPriceByProduct = new Map(
      (catalog.markets.processed_goods ?? []).map((row) => [
        row.product_id,
        row.price_cents_per_kg,
      ]),
    );
    for (const kind of [
      'cheese',
      'butter',
      'canning',
      'freezing',
      'curing',
    ] as const) {
      const profile = PROCESSING_LINES[kind];
      expect(catalogPriceByProduct.get(`processed_${kind}`)).toBe(
        profile.salePriceCentsPerKg,
      );
      const rawCentsPerKg = rawPriceCentsPerKg[profile.inputProductId];
      const variableCentsPerKg =
        profile.labourMinutesPerKg * VALUE_ADDED_LABOUR_CENTS_PER_MINUTE +
        profile.energyCentsPerKg;
      const marginPerInputKg =
        profile.yieldRatio * profile.salePriceCentsPerKg -
        variableCentsPerKg -
        rawCentsPerKg;
      expect(marginPerInputKg, `${kind} contribution margin`).toBeGreaterThan(
        0,
      );
      expect(
        profile.capacityKgPerDay * marginPerInputKg * 365,
        `${kind} 365-day payback`,
      ).toBeGreaterThan(profile.capitalCents);
    }
  });

  test('building a line posts capital and adds a NAV-bearing structure', () => {
    const built = buildProcessingLine(wealthy(), 'cheese', wealthy().clock);
    expect(built.ok).toBe(true);
    if (!built.ok) throw new TypeError('build failed');
    expect(built.data.costCents).toBe(9_000_000);
    expect(built.state.structures.some((s) => s.id === built.data.id)).toBe(
      true,
    );
    expect(() => assertStateInvariants(built.state)).not.toThrow();
  });

  test('processing consumes the raw lot and mints a graded finished lot', () => {
    const { state, lineId, lotId } = lineAndLot();
    const cashBefore = state.finance.cashCents;
    const processed = processValueAddedBatch(state, lineId, lotId, state.clock);
    expect(processed.ok).toBe(true);
    if (!processed.ok) throw new TypeError('process failed');
    const result = processed.data.id;
    expect(result).toContain('VAL-BATCH');
    expect(processed.state.inventory.some((lot) => lot.id === lotId)).toBe(
      false,
    );
    const finished = processed.state.inventory.find((lot) =>
      lot.id.startsWith('VAL-LOT-'),
    );
    expect(finished?.productId).toBe('processed_cheese');
    expect(finished?.grade).toBe('artisan');
    expect(finished?.quantity).toBeCloseTo(11, 6);
    expect(processed.state.finance.cashCents).toBeLessThan(cashBefore);
  });

  test('weaned-stock premium transfers into finished-goods book value', () => {
    const base = wealthy();
    const built = buildProcessingLine(base, 'curing', base.clock);
    if (!built.ok) throw new TypeError('build failed');
    const sourceLot = {
      id: 'LOT-WEANED-LAMB',
      productId: 'lamb',
      quantity: 100,
      unit: 'lb',
      valueCents: 500_000,
      weanedPremiumCents: 75_000,
    };
    const state = {
      ...built.state,
      inventory: [...built.state.inventory, sourceLot],
    };
    const processed = processValueAddedBatch(
      state,
      built.data.id,
      sourceLot.id,
      state.clock,
    );
    expect(processed.ok).toBe(true);
    if (!processed.ok) throw new TypeError('process failed');
    const finished = processed.state.inventory.find((lot) =>
      lot.id.startsWith('VAL-LOT-'),
    );
    expect(finished?.weanedPremiumCents).toBeUndefined();
    expect(finished?.valueCents).toBe(
      sourceLot.valueCents +
        sourceLot.weanedPremiumCents +
        state.finance.cashCents -
        processed.state.finance.cashCents,
    );
  });

  test('wrong product and unknown line are refused; oversized lots process up to the daily cap', () => {
    const { state, lineId } = lineAndLot();
    expect(
      processValueAddedBatch(state, lineId, 'LOT-NOPE', state.clock),
    ).toEqual({
      ok: false,
      code: 'UNKNOWN_ID',
    });
    expect(
      processValueAddedBatch(state, 'VAL-NOPE', 'LOT-MILK-1', state.clock),
    ).toEqual({
      ok: false,
      code: 'UNKNOWN_ID',
    });
    const wrong = {
      ...state,
      inventory: [
        ...state.inventory,
        {
          id: 'LOT-WRONG',
          productId: 'milk',
          quantity: 500,
          unit: 'kg',
          valueCents: 100,
        },
        {
          id: 'LOT-WRONG-2',
          productId: 'milk',
          quantity: 500,
          unit: 'kg',
          valueCents: 100,
        },
      ],
    };
    const partial = processValueAddedBatch(
      wrong,
      lineId,
      'LOT-WRONG',
      state.clock,
    );
    expect(partial.ok).toBe(true);
    if (!partial.ok) throw new TypeError('partial processing failed');
    expect(partial.data.processedKg).toBe(120);
    expect(
      partial.state.inventory.find((lot) => lot.id === 'LOT-WRONG')?.quantity,
    ).toBe(380);
    expect(
      partial.state.extendedSystems?.valueAdded?.processedTodayKgByLine?.[
        lineId
      ],
    ).toBe(120);
    // Remainder processing is documented: a repeat while the daily cap is
    // full is CAPACITY_EXCEEDED, and the remaining source mass is processed on
    // the next day instead of being treated as a duplicate batch.
    const duplicate = processValueAddedBatch(
      partial.state,
      lineId,
      'LOT-WRONG',
      state.clock,
    );
    expect(duplicate).toMatchObject({ ok: false, code: 'CAPACITY_EXCEEDED' });
    const second = processValueAddedBatch(
      partial.state,
      lineId,
      'LOT-WRONG-2',
      state.clock,
    );
    expect(second).toMatchObject({ ok: false, code: 'CAPACITY_EXCEEDED' });
    const nextDay = {
      ...partial.state,
      clock: { ...partial.state.clock, day: partial.state.clock.day + 1 },
    };
    const remainder = processValueAddedBatch(
      nextDay,
      lineId,
      'LOT-WRONG',
      nextDay.clock,
    );
    expect(remainder.ok).toBe(true);
    if (!remainder.ok) throw new TypeError('remainder processing failed');
    expect(remainder.data.processedKg).toBe(120);
    expect(
      remainder.state.inventory.find((lot) => lot.id === 'LOT-WRONG')?.quantity,
    ).toBe(260);
  });

  test('finished goods spoil once after their shelf life', () => {
    const { state, lineId, lotId } = lineAndLot();
    const processed = processValueAddedBatch(state, lineId, lotId, state.clock);
    expect(processed.ok).toBe(true);
    if (!processed.ok) throw new TypeError('process failed');
    const later = {
      ...processed.state,
      clock: { ...processed.state.clock, yearIndex: 1, day: 1 },
    };
    const first = advanceProcessingNight(later, later.clock);
    const second = advanceProcessingNight(first, later.clock);
    const lotId2 =
      first.extendedSystems?.valueAdded?.batches[0]?.outputLotId ?? '';
    const spoiledValue = first.inventory.find(
      (lot) => lot.id === lotId2,
    )?.valueCents;
    expect(spoiledValue).toBeLessThan(
      processed.state.inventory.find((lot) => lot.id === lotId2)?.valueCents ??
        0,
    );
    expect(second.inventory.find((lot) => lot.id === lotId2)?.valueCents).toBe(
      spoiledValue,
    );
  });

  test('invariants reject malformed batches', () => {
    const { state, lineId, lotId } = lineAndLot();
    const processed = processValueAddedBatch(state, lineId, lotId, state.clock);
    expect(processed.ok).toBe(true);
    if (!processed.ok) throw new TypeError('process failed');
    const invalid = {
      ...processed.state,
      extendedSystems: {
        ...processed.state.extendedSystems,
        valueAdded: {
          ...processed.state.extendedSystems?.valueAdded,
          batches: [
            {
              ...processed.state.extendedSystems?.valueAdded?.batches[0],
              lineId: 'VAL-NOPE',
            },
          ],
        },
      },
    } as unknown as FarmState;
    expect(() => assertStateInvariants(invalid)).toThrow();
  });

  test('value-added tools are reachable through the dispatcher', async () => {
    const run = await createRun({ seed: 'value-added-tools' });
    const session = createSession(run);
    const status = await invokeTool(session, 'get_value_added_status', {});
    expect(status.code).toBe('OK');
    const bad = await invokeTool(session, 'build_processing_line', {
      kind: 'dragon',
    });
    expect(bad.code).toBe('UNKNOWN_PRODUCT');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(buildProcessingLine).not.toBeAny();
expectTypeOf(processValueAddedBatch).not.toBeAny();
expectTypeOf(advanceProcessingNight).not.toBeAny();
