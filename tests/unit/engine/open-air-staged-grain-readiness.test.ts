import { describe, expect, test } from 'bun:test';
import { isStorageSensitiveCrop } from '../../../src/farmbench/catalog/crops.ts';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  grainNightShrinkLoss,
  grainStorageRiskReadout,
  withStagedExposureAtHarvest,
} from '../../../src/farmbench/engine/drying.ts';
import { assignGrainCart } from '../../../src/farmbench/engine/harvest-logistics.ts';
import { createMarketSystem } from '../../../src/farmbench/engine/market-system.ts';
import { grainGradeAfterAging } from '../../../src/farmbench/engine/markets.ts';
import { grainStorageView } from '../../../src/farmbench/engine/observe-views-slices.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  STAGE_COVER_COST_CENTS,
  STAGE_VERMIN_CONTROL_COST_CENTS,
} from '../../../src/farmbench/engine/storage-logistics.ts';
import { storageToolEntries } from '../../../src/farmbench/tools/registry/storage.ts';

const catalog = await loadCatalogBundle();
const SEED = 'open-air-staged-grain-readiness';

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function manageStorage(state: FarmState, args: unknown) {
  const entry = storageToolEntries.find(
    (candidate) => candidate.tool.name === 'manage_storage',
  );
  if (entry === undefined) throw new Error('missing manage_storage tool');
  return entry.tool.invoke(state, args, { catalog, seed: SEED });
}

function storeGrain(state: FarmState, args: unknown) {
  const entry = storageToolEntries.find(
    (candidate) => candidate.tool.name === 'store_grain',
  );
  if (entry === undefined) throw new Error('missing store_grain tool');
  return entry.tool.invoke(state, args, { catalog, seed: SEED });
}

function stagedCornLot(
  id: string,
  overrides: Partial<FarmState['inventory'][number]> = {},
): FarmState['inventory'][number] {
  return withStagedExposureAtHarvest(
    {
      id,
      productId: 'corn',
      quantity: 10_000,
      unit: 'bu',
      valueCents: 4_500_000,
      moisturePct: 14.5,
      grade: 'US No. 1',
      ...overrides,
    },
    { yearIndex: 0, day: 210 },
  );
}

function nightState(lots: FarmState['inventory']): FarmState {
  const base = baseState();
  return {
    ...base,
    clock: { ...base.clock, yearIndex: 0, day: 210, phase: 'night' },
    runConfig: { ...base.runConfig, rulesetId: 'realism_v1' },
    inventory: lots,
  };
}

function nightTick(state: FarmState): FarmState {
  return createMarketSystem().run(state, {
    completedClock: state.clock,
    seed: SEED,
  }) as FarmState;
}

describe('open-air staged grain readiness', () => {
  test('cover and vermin tools mutate stage state and reduce Night loss', () => {
    const uncovered = nightState([stagedCornLot('L-OPEN')]);
    const covered = manageStorage(uncovered, {
      action: 'cover_grain',
      lotId: 'L-OPEN',
    });
    expect(covered.code).toBe('OK');
    expect(covered.state.finance.cashCents).toBe(
      uncovered.finance.cashCents - STAGE_COVER_COST_CENTS,
    );
    const baited = manageStorage(covered.state, {
      action: 'bait_pile',
      lotId: 'L-OPEN',
    });
    expect(baited.code).toBe('OK');
    expect(baited.state.finance.cashCents).toBe(
      covered.state.finance.cashCents - STAGE_VERMIN_CONTROL_COST_CENTS,
    );
    expect(baited.state.inventory[0]?.stagedExposure).toMatchObject({
      covered: true,
      verminControlled: true,
    });

    const uncoveredAfter = nightTick(uncovered);
    const coveredAfter = nightTick(baited.state);
    const uncoveredLoss =
      10_000 - (uncoveredAfter.inventory[0]?.quantity ?? 0);
    const coveredLoss = 10_000 - (coveredAfter.inventory[0]?.quantity ?? 0);
    expect(uncoveredLoss).toBe(26);
    expect(coveredLoss).toBeLessThan(uncoveredLoss);
    expect(coveredLoss).toBe(
      grainNightShrinkLoss({
        lot: { ...stagedCornLot('L-X'), quantity: 10_000 },
        prepMultiplier: 1,
        moistureSpreadPct: 0,
        stagedOutdoor: true,
        storageSensitive: true,
        stageState: {
          sinceYearIndex: 0,
          sinceDay: 210,
          nightsPriced: 0,
          covered: true,
          verminControlled: true,
        },
      }).loss,
    );
  });

  test('rain and humidity raise the open-air loss above a dry night', () => {
    const lot = stagedCornLot('L-WEATHER');
    const dry = grainNightShrinkLoss({
      lot,
      prepMultiplier: 1,
      moistureSpreadPct: 0,
      stagedOutdoor: true,
      storageSensitive: true,
      rainMm: 0,
      relativeHumidityPct: 50,
    });
    const wet = grainNightShrinkLoss({
      lot,
      prepMultiplier: 1,
      moistureSpreadPct: 0,
      stagedOutdoor: true,
      storageSensitive: true,
      rainMm: 12,
      relativeHumidityPct: 95,
    });
    expect(wet.loss).toBeGreaterThan(dry.loss);
  });

  test('a wet staged pile pays the outdoor uplift while a wet bin does not', () => {
    const wetLot = stagedCornLot('L-WET', {
      moisturePct: 22,
      wetHoldingHours: 24,
      wetHoldingLimitHours: 24,
    });
    const staged = grainNightShrinkLoss({
      lot: wetLot,
      prepMultiplier: 1,
      moistureSpreadPct: 0,
      stagedOutdoor: true,
      storageSensitive: true,
      stageState: wetLot.stagedExposure,
    });
    const binned = grainNightShrinkLoss({
      lot: { ...wetLot, storageStructureId: 'grain_bin_hopper' },
      prepMultiplier: 1,
      moistureSpreadPct: 0,
      stagedOutdoor: false,
      storageSensitive: true,
      stageState: wetLot.stagedExposure,
    });
    expect(staged.loss).toBeGreaterThan(binned.loss);
    expect(staged.wetHoursPriced).toBe(24);
  });

  test('status readout publishes branch-accurate exposure and the observation shows staged grain', () => {
    const state = nightState([stagedCornLot('L-READOUT')]);
    const readout = grainStorageRiskReadout(state.inventory[0]!, 25, true);
    expect(readout.stagedOutdoor).toBe(true);
    expect(readout.coverState).toBe('uncovered');
    expect(readout.verminControlState).toBe('uncontrolled');
    expect(readout.nextDaySpoilagePct).toBe(0.3);
    expect(readout.openAirLossNextNightBu).toBe(26);

    const view = grainStorageView(state, undefined, isStorageSensitiveCrop);
    const row = view.lots?.find((candidate) => candidate.lotId === 'L-READOUT');
    expect(row).toBeDefined();
    expect(row?.stagedOutdoor).toBe(true);
    expect(row?.coverState).toBe('uncovered');
    expect(row?.openAirLossNextNightBu).toBe(26);
  });

  test('small Night shrink does not advance the grade ladder', () => {
    expect(grainGradeAfterAging('US No. 1', 0, 0.0026)).toBe('US No. 1');
    expect(grainGradeAfterAging('US No. 1', 0, 0.02)).toBe('US No. 2');
  });

  test('Night settlement is idempotent when the same clock runs twice', () => {
    const before = nightState([stagedCornLot('L-ONCE')]);
    const first = nightTick(before);
    const firstQuantity = first.inventory[0]?.quantity;
    const firstStoragePosts = first.ledger.postings.filter((posting) =>
      posting.memo.startsWith('Market realized loss:storage:'),
    ).length;
    const second = nightTick(first);
    expect(second.inventory[0]?.quantity).toBe(firstQuantity);
    expect(
      second.ledger.postings.filter((posting) =>
        posting.memo.startsWith('Market realized loss:storage:'),
      ).length,
    ).toBe(firstStoragePosts);
  });

  test('store_grain charges handling and clears the staging record', () => {
    const before = nightState([
      stagedCornLot('L-STORE', { quantity: 950 }),
    ]);
    const result = storeGrain(before, {
      lotId: 'L-STORE',
      structureId: 'grain_bin_hopper',
    });
    expect(result.code).toBe('OK');
    expect(result.state.finance.cashCents).toBeLessThan(
      before.finance.cashCents,
    );
    expect(result.state.inventory[0]?.stagedExposure).toBeUndefined();
  });

  test('fractional loss carries across Nights so prep stays visible', () => {
    const lot = stagedCornLot('L-CARRY', { quantity: 950 });
    const firstUnprepped = grainNightShrinkLoss({
      lot: { ...lot, storageStructureId: 'BIN' },
      prepMultiplier: 1,
      moistureSpreadPct: 0,
      stagedOutdoor: false,
      storageSensitive: true,
    });
    const secondUnprepped = grainNightShrinkLoss({
      lot: { ...lot, storageStructureId: 'BIN' },
      prepMultiplier: 1,
      moistureSpreadPct: 0,
      stagedOutdoor: false,
      storageSensitive: true,
      lossCarryBu: firstUnprepped.remainderBu,
    });
    const firstPrepped = grainNightShrinkLoss({
      lot: { ...lot, storageStructureId: 'BIN' },
      prepMultiplier: 0.6,
      moistureSpreadPct: 0,
      stagedOutdoor: false,
      storageSensitive: true,
    });
    const secondPrepped = grainNightShrinkLoss({
      lot: { ...lot, storageStructureId: 'BIN' },
      prepMultiplier: 0.6,
      moistureSpreadPct: 0,
      stagedOutdoor: false,
      storageSensitive: true,
      lossCarryBu: firstPrepped.remainderBu,
    });
    expect(
      firstPrepped.loss + secondPrepped.loss,
    ).toBeLessThan(firstUnprepped.loss + secondUnprepped.loss);
  });

  test('assigning a grain cart annotates the harvested lot', () => {
    const base = baseState();
    const order = {
      id: 'WO-CART-1',
      kind: 'harvest',
      status: 'completed',
      fieldId: base.fields[0]?.id ?? 'F1',
      cropId: 'corn',
      startedDay: 210,
      yearIndex: 0,
    } as unknown as FarmState['workOrders'][number];
    const state: FarmState = {
      ...base,
      workOrders: [...base.workOrders, order],
      inventory: [
        ...base.inventory,
        withStagedExposureAtHarvest(
          {
            id: 'L-WO-CART-1',
            productId: 'corn',
            quantity: 500,
            unit: 'bu',
            valueCents: 225_000,
            moisturePct: 14.5,
          },
          { yearIndex: 0, day: 210 },
        ),
      ],
    };
    const result = assignGrainCart(state, 'WO-CART-1', 'cart-1', 500);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const lot = result.state.inventory.find(
      (candidate) => candidate.id === 'L-WO-CART-1',
    );
    expect(lot?.stagedExposure?.inCart).toBe(true);
  });
});
