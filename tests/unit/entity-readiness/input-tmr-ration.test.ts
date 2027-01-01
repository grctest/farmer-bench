/** Acceptance regressions for the TMR ration entity findings (TMR-01..TMR-08). */

import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { applyAutomationEffect } from '../../../src/farmbench/engine/automation-effects.ts';
import {
  deriveMilkComponents,
  MILK_RATION_FAT_BAND_PCT,
  milkComponentPricing,
} from '../../../src/farmbench/engine/dairy-operations.ts';
import {
  evaluateRation,
  rationSwitchPenalty,
  TMR_COMPONENTS,
  tmrTopDressActive,
} from '../../../src/farmbench/engine/livestock-ration.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { manageLivestock } from '../../../src/farmbench/tools/livestock/registry-livestock.ts';
import { buyLivestock } from '../../../src/farmbench/tools/livestock/registry-livestock-sales.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#input-tmr-ration]]
const catalog = await loadCatalogBundle();

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function withDairy(state: FarmState): { state: FarmState; herdId: string } {
  const bought = buyLivestock(
    state,
    { speciesId: 'dairy_cow', head: 6 },
    { catalog },
  );
  if (bought.code !== 'OK') throw new Error('dairy purchase failed');
  const herd = bought.state.livestock.find(
    (candidate) => candidate.speciesId === 'dairy_cow',
  );
  if (herd === undefined) throw new Error('missing dairy herd');
  return { state: bought.state, herdId: herd.id };
}

function withLot(
  state: FarmState,
  id: string,
  productId: string,
  components?: readonly string[],
  quantity = 500,
): FarmState {
  return {
    ...state,
    inventory: [
      ...state.inventory,
      {
        id,
        productId,
        quantity,
        unit: 'kg',
        valueCents: quantity * 30,
        ...(components === undefined ? {} : { components }),
      },
    ],
  };
}

function feed(
  state: FarmState,
  herdId: string,
  lotId: string,
  quantityKg: number,
  extra: Record<string, unknown> = {},
) {
  return manageLivestock(
    state,
    { action: 'feed', herdId, inventoryLotId: lotId, quantityKg, ...extra },
    { catalog },
  );
}

describe('TMR-02 component-declared TMR scores complete', () => {
  test('positive: a bought label lot fed with the four declared components scores 1.0', () => {
    const { state, herdId } = withDairy(baseState());
    let stocked = withLot(state, 'T-TMR', 'tmr-ration');
    for (const [index, component] of TMR_COMPONENTS.entries()) {
      stocked = withLot(stocked, `T-C${index}`, component);
    }
    const fed = feed(stocked, herdId, 'T-TMR', 100, {
      components: [...TMR_COMPONENTS],
    });
    expect(fed.code).toBe('OK');
    const data = dataOf(fed);
    expect(data['rationComplete']).toBe(true);
    expect(data['outputMultiplier']).toBe(1);
    expect(data['missingComponents']).toEqual([]);
    const verdicted = evaluateRation('dairy_cow', [
      'tmr-ration',
      ...TMR_COMPONENTS,
    ]);
    expect(verdicted.complete).toBe(true);
    expect(verdicted.outputMultiplier).toBe(1);
  });

  test('negative: the same lot with no components still scores the 0.75 haircut', () => {
    const { state, herdId } = withDairy(baseState());
    const fed = feed(
      withLot(state, 'T-TMR', 'tmr-ration'),
      herdId,
      'T-TMR',
      50,
    );
    expect(fed.code).toBe('OK');
    const data = dataOf(fed);
    expect(data['rationComplete']).toBe(false);
    expect(data['outputMultiplier']).toBe(0.75);
    expect(data['missingComponents']).toEqual([...TMR_COMPONENTS]);
  });
});

describe('TMR-03 catalog TMR is purchasable by id alone', () => {
  test('order_input with product tmr-ration and no supplier resolves the feed mill', () => {
    const tool = findTool('order_input');
    if (tool === undefined) throw new Error('order_input missing');
    const ordered = tool.invoke(
      baseState(),
      { product: 'tmr-ration', quantity: 100 },
      { catalog, seed: 'tmr-03' },
    );
    expect(ordered.code).toBe('OK');
    const data = dataOf(ordered);
    expect(data['supplierId']).toBe('feed_mill');
    expect(data['amountCents']).toBe(4500);
  });
});

describe('TMR-04 automatic feeder publishes the ration seam', () => {
  test('auto-feeding a mixed TMR persists components and the top-dress', () => {
    const { state, herdId } = withDairy(baseState());
    const mixed = withLot(state, 'T-MIX', 'tmr-ration', TMR_COMPONENTS, 1_000);
    const result = applyAutomationEffect(
      mixed,
      'auto_feeder',
      mixed.clock,
      herdId,
    );
    const herd = result.state.livestock.find(
      (candidate) => candidate.id === herdId,
    );
    expect(herd?.feedLot?.components).toEqual([...TMR_COMPONENTS]);
    expect(herd?.feedLot?.feedLotId).toBe('T-MIX');
    expect(herd?.fedTMRUntilDay).toBe(mixed.clock.day + 7);
    expect(tmrTopDressActive(herd ?? {}, mixed.clock)).toBe(true);
    expect(
      evaluateRation('dairy_cow', herd?.feedLot?.components ?? []).complete,
    ).toBe(true);
  });

  test('auto-feeding a label-only TMR keeps the 0.75 haircut', () => {
    const { state, herdId } = withDairy(baseState());
    const labelOnly = withLot(state, 'T-LABEL', 'tmr-ration', undefined, 1_000);
    const result = applyAutomationEffect(
      labelOnly,
      'auto_feeder',
      labelOnly.clock,
      herdId,
    );
    const herd = result.state.livestock.find(
      (candidate) => candidate.id === herdId,
    );
    expect(herd?.feedLot?.components).toEqual(['tmr-ration']);
    const verdict = evaluateRation(
      'dairy_cow',
      herd?.feedLot?.components ?? [],
    );
    expect(verdict.complete).toBe(false);
    expect(verdict.outputMultiplier).toBe(0.75);
  });
});

describe('TMR-05 the top-dress is stamped by feeding, not mixing', () => {
  test('mix_tmr does not grant the top-dress; feeding the lot does', () => {
    const { state, herdId } = withDairy(baseState());
    const wagon = findTool('buy_machine');
    if (wagon === undefined) throw new Error('buy_machine missing');
    const bought = wagon.invoke(
      state,
      { equipmentId: 'tmr_mixer' },
      { catalog },
    );
    if (bought.code !== 'OK') throw new Error('wagon purchase failed');
    const wagonId = String(dataOf(bought)['machineId']);
    const machines = bought.state.machinery.machines.map((machine) =>
      machine.machineId === wagonId
        ? { ...machine, availableYearIndex: 0, availableDay: 1 }
        : machine,
    );
    let stocked: FarmState = {
      ...bought.state,
      machinery: { ...bought.state.machinery, machines },
    };
    for (const [index, component] of TMR_COMPONENTS.entries()) {
      stocked = withLot(stocked, `T-C${index}`, component, undefined, 1_000);
    }
    const mixTool = findTool('mix_tmr');
    if (mixTool === undefined) throw new Error('mix_tmr missing');
    const mixed = mixTool.invoke(
      stocked,
      {
        hayLotId: 'T-C0',
        hayKg: 200,
        silageLotId: 'T-C1',
        silageKg: 200,
        grainLotId: 'T-C2',
        grainKg: 550,
        mineralLotId: 'T-C3',
        mineralKg: 50,
      },
      { catalog },
    );
    expect(mixed.code).toBe('OK');
    const afterMix = mixed.state.livestock.find(
      (candidate) => candidate.id === herdId,
    );
    expect(afterMix?.fedTMRUntilDay).toBeUndefined();
    const lotId = String(dataOf(mixed)['lotId']);
    const fed = feed(mixed.state, herdId, lotId, 50);
    expect(fed.code).toBe('OK');
    const afterFeed = fed.state.livestock.find(
      (candidate) => candidate.id === herdId,
    );
    expect(afterFeed?.fedTMRUntilDay).toBe(fed.state.clock.day + 7);
    expect(tmrTopDressActive(afterFeed ?? {}, fed.state.clock)).toBe(true);
    const obs = buildObservation(fed.state);
    const projected = obs.herds?.find((herd) => herd.id === herdId);
    expect(projected?.ration?.topDressActive).toBe(true);
    expect(projected?.ration?.topDressDaysRemaining).toBe(7);
  });
});

describe('TMR-05b a repeated mixed feed does not re-stamp the switch clock', () => {
  test('feeding the same mixed lot on consecutive days keeps one stamp', () => {
    const { state, herdId } = withDairy(baseState());
    const mixed = withLot(
      withLot(state, 'T-HAY', 'hay', undefined, 1_000),
      'T-MIX',
      'tmr-ration',
      TMR_COMPONENTS,
      1_000,
    );
    const hay = feed(mixed, herdId, 'T-HAY', 30);
    expect(hay.code).toBe('OK');
    const swapped = feed(hay.state, herdId, 'T-MIX', 30);
    expect(swapped.code).toBe('OK');
    const stamp1 = swapped.state.livestock.find(
      (candidate) => candidate.id === herdId,
    )?.feedLot?.lastRationChangeDay;
    expect(stamp1).toBe(swapped.state.clock.day);
    const stampYear = swapped.state.livestock.find(
      (candidate) => candidate.id === herdId,
    )?.feedLot?.lastRationChangeYearIndex;
    const penalty = rationSwitchPenalty({
      lastChangeOrdinal: (stampYear ?? 0) * 365 + (stamp1 ?? 0),
      clockOrdinal: (stampYear ?? 0) * 365 + (stamp1 ?? 0),
    });
    expect(penalty.active).toBe(true);
    expect(penalty.healthPenaltyPerDay).toBe(0.6);
    const day2State: FarmState = {
      ...swapped.state,
      clock: {
        ...swapped.state.clock,
        day: swapped.state.clock.day + 1,
        ticks: swapped.state.clock.ticks + 4,
      },
    };
    const day2 = feed(day2State, herdId, 'T-MIX', 30);
    expect(day2.code).toBe('OK');
    const fedLot = day2.state.livestock.find(
      (candidate) => candidate.id === herdId,
    )?.feedLot;
    expect(fedLot?.lastRationChangeDay).toBe(stamp1);
  });
});

describe('TMR-06 the persisted ration reaches milk components', () => {
  test('a complete TMR prices fat/protein above a label-only ration', () => {
    const complete = deriveMilkComponents({
      daysInMilk: 100,
      scc: 100,
      mastitisCases: 0,
      rationOutputMultiplier: 1,
    });
    const labelOnly = deriveMilkComponents({
      daysInMilk: 100,
      scc: 100,
      mastitisCases: 0,
      rationOutputMultiplier: 0.75,
    });
    expect(complete.rationBasis).toBe('ration-adjusted');
    expect(labelOnly.rationBasis).toBe('ration-adjusted');
    expect(complete.fatPct - labelOnly.fatPct).toBeGreaterThan(0);
    expect(complete.fatPct - labelOnly.fatPct).toBeLessThanOrEqual(
      MILK_RATION_FAT_BAND_PCT,
    );
    expect(complete.proteinPct).toBeGreaterThan(labelOnly.proteinPct);
    const completePriced = milkComponentPricing({
      ...complete,
      scc: 100,
    });
    const labelPriced = milkComponentPricing({ ...labelOnly, scc: 100 });
    expect(completePriced.componentMultiplier).toBeGreaterThan(
      labelPriced.componentMultiplier,
    );
  });

  test('absent ration state is bit-identical to the volume-only legacy split', () => {
    const legacy = deriveMilkComponents({
      daysInMilk: 100,
      scc: 100,
      mastitisCases: 0,
    });
    expect(legacy.rationBasis).toBe('volume-only');
    expect(legacy.fatPct).toBe(3.47);
    expect(legacy.proteinPct).toBe(2.98);
  });
});

describe('TMR-08 evaluateRation normalises the species and never gifts an unknown one', () => {
  test('an alias resolves the dairy card', () => {
    expect(evaluateRation('dairy', ['tmr-ration'])).toEqual(
      evaluateRation('dairy_cow', ['tmr-ration']),
    );
  });

  test('an unknown species is incomplete instead of a free 1.0', () => {
    const unknown = evaluateRation('unknown_species', []);
    expect(unknown.complete).toBe(false);
    expect(unknown.code).toBe('UNKNOWN_SPECIES');
    expect(unknown.outputMultiplier).toBeLessThan(1);
  });
});
