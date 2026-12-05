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
  processValueAddedBatch,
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
    // Re-running the same source lot is a duplicate; a fresh lot on the same
    // day is the path that hits the published daily capacity.
    const duplicate = processValueAddedBatch(
      partial.state,
      lineId,
      'LOT-WRONG',
      state.clock,
    );
    expect(duplicate).toMatchObject({ ok: false, code: 'DUPLICATE_BATCH' });
    const second = processValueAddedBatch(
      partial.state,
      lineId,
      'LOT-WRONG-2',
      state.clock,
    );
    expect(second).toMatchObject({ ok: false, code: 'CAPACITY_EXCEEDED' });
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
