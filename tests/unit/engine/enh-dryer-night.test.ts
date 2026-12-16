/** Night grain-dryer settlement regressions (NEW-02): shrink, value, grade and heat damage. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { applyAutomationEffect } from '../../../src/farmbench/engine/automation-effects.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { storageToolEntries } from '../../../src/farmbench/tools/registry/storage.ts';

// @lat: [[unit-engine#Engine unit tests#enh-dryer-night]]
const catalog = await loadCatalogBundle();
const SEED = 'enh-dryer-night';

/** Opening state with one wet corn lot and an optional persisted dryer. */
function baseWith(
  options: {
    readonly lot?: Partial<FarmState['inventory'][number]>;
    readonly dryer?: FarmState['dryer'];
  } = {},
): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    inventory: [
      ...base.inventory,
      {
        id: 'L-NIGHT',
        productId: 'corn',
        quantity: 1_000,
        unit: 'bu',
        valueCents: 500_000,
        moisturePct: 20,
        grade: 'high moisture',
        wetHoldingHours: 0,
        wetHoldingLimitHours: 48,
        ...options.lot,
      },
    ],
    dryer: options.dryer ?? {
      id: 'DRYER-NIGHT',
      capacityBuPerHour: 500,
      fuelLitresPerBu: 0.02,
      airTemperatureC: 60,
    },
  };
}

/** Invokes the manual `manage_storage` tool against a state. */
function manageStorage(state: FarmState, args: Record<string, unknown>) {
  const entry = storageToolEntries.find(
    (candidate) => candidate.tool.name === 'manage_storage',
  );
  if (entry === undefined) throw new Error('missing manage_storage tool');
  return entry.tool.invoke(state, args, { catalog, seed: SEED });
}

/** The night-dried lot under test. */
function lotOf(state: FarmState) {
  return state.inventory.find((lot) => lot.id === 'L-NIGHT');
}

describe('Night dryer settlement matches the manual drying authority', () => {
  test('a Night-dried wet lot gets the same shrink, value and grade as dry_batch', () => {
    const state = baseWith();
    const night = applyAutomationEffect(
      state,
      'grain_dryer_controller',
      state.clock,
    );
    const tool = manageStorage(state, {
      action: 'dry_batch',
      lotId: 'L-NIGHT',
      targetMoisturePct: 15,
    });
    expect(tool.code).toBe('OK');
    const nightLot = lotOf(night.state);
    const toolLot = lotOf(tool.state);
    expect(nightLot).toBeDefined();
    expect(toolLot).toBeDefined();
    expect(nightLot?.moisturePct).toBe(toolLot?.moisturePct);
    expect(nightLot?.quantity).toBe(toolLot?.quantity);
    expect(nightLot?.valueCents).toBe(toolLot?.valueCents);
    expect(nightLot?.grade).toBe(toolLot?.grade);
    expect(nightLot?.quantity).toBeLessThan(1_000);
    expect(nightLot?.valueCents).toBeLessThan(500_000);
    expect(nightLot?.grade).toBe('US No. 2');
    expect(nightLot?.wetHoldingHours).toBeUndefined();
    expect(nightLot?.wetHoldingLimitHours).toBeUndefined();
  });

  test('a hot Night dryer applies the same heat-damage haircut as dry_batch', () => {
    const state = baseWith({
      dryer: {
        id: 'DRYER-HOT',
        capacityBuPerHour: 500,
        fuelLitresPerBu: 0.02,
        airTemperatureC: 80,
      },
    });
    const night = applyAutomationEffect(
      state,
      'grain_dryer_controller',
      state.clock,
    );
    const tool = manageStorage(state, {
      action: 'dry_batch',
      lotId: 'L-NIGHT',
      targetMoisturePct: 15,
    });
    expect(tool.code).toBe('OK');
    const nightLot = lotOf(night.state);
    const toolLot = lotOf(tool.state);
    expect(nightLot?.grade).toBe('heat_damaged');
    expect(toolLot?.grade).toBe('heat_damaged');
    expect(nightLot?.valueCents).toBe(toolLot?.valueCents);
    expect(nightLot?.heatDamageApplied).toEqual(toolLot?.heatDamageApplied);
    expect(nightLot?.heatDamageApplied?.share ?? 0).toBeGreaterThan(0);
  });

  test('a dry lot is unchanged and posts no fuel charge', () => {
    const state = baseWith({ lot: { moisturePct: 14, grade: 'US No. 1' } });
    const postingsBefore = state.ledger.postings.length;
    const cashBefore = state.finance.cashCents;
    const result = applyAutomationEffect(
      state,
      'grain_dryer_controller',
      state.clock,
    );
    expect(result.notes).toHaveLength(0);
    expect(lotOf(result.state)).toEqual(lotOf(state));
    expect(result.state.ledger.postings).toHaveLength(postingsBefore);
    expect(result.state.finance.cashCents).toBe(cashBefore);
  });

  test('a lot already settled by dry_batch is not charged or shrunk again at Night', () => {
    const state = baseWith();
    const tool = manageStorage(state, {
      action: 'dry_batch',
      lotId: 'L-NIGHT',
      targetMoisturePct: 15,
    });
    expect(tool.code).toBe('OK');
    const settledLot = lotOf(tool.state);
    const postingsBefore = tool.state.ledger.postings.length;
    const cashBefore = tool.state.finance.cashCents;
    const night = applyAutomationEffect(
      tool.state,
      'grain_dryer_controller',
      tool.state.clock,
    );
    expect(night.notes).toHaveLength(0);
    expect(lotOf(night.state)).toEqual(settledLot);
    expect(night.state.ledger.postings).toHaveLength(postingsBefore);
    expect(night.state.finance.cashCents).toBe(cashBefore);
  });
});
