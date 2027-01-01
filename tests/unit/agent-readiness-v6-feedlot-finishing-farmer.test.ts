/** Agent-readiness v6 regressions for the feedlot finishing farmer report (FF-01..FF-11). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { createLivestockSystem } from '../../src/farmbench/engine/livestock.ts';
import { cullClassForHerd } from '../../src/farmbench/engine/livestock-cohorts.ts';
import {
  FEEDLOT_PLACEMENT_AGE_DAYS,
  FEEDLOT_PURCHASE_WEIGHT_KG,
  speciesStageReport,
  WEAN_MIN_AGE_DAYS,
  weanedHeadPremiumCents,
} from '../../src/farmbench/engine/livestock-growth.ts';
import {
  cohortGrowthPotentialKg,
  cohortStatus,
} from '../../src/farmbench/engine/livestock-health.ts';
import {
  appendHerdMovement,
  certificateForHerd,
} from '../../src/farmbench/engine/livestock-movements.ts';
import {
  beefCarcassGradeForHerd,
  carcassLotCents,
} from '../../src/farmbench/engine/livestock-processing.ts';
import { rationSwitchPenalty } from '../../src/farmbench/engine/livestock-ration.ts';
import { removeHeadAndValue } from '../../src/farmbench/engine/livestock-value.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { assertLivestock } from '../../src/farmbench/engine/state/invariants-livestock.ts';
import type {
  FarmState,
  HerdState,
} from '../../src/farmbench/engine/state/types.ts';
import { runTick } from '../../src/farmbench/engine/tick.ts';
import { validateToolArgs } from '../../src/farmbench/runner/tool-validation.ts';
import {
  buyLivestock,
  canonicalSpeciesId,
} from '../../src/farmbench/tools/livestock/registry-livestock-sales.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';
import { METHODOLOGY_CHECKS } from '../../src/farmbench/validity/methodology.ts';

const catalog = await loadCatalogBundle();
const SEED = 'feedlot-finishing-regressions';

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function feedlotHerd(overrides: Partial<HerdState> = {}): HerdState {
  return {
    id: 'H-FL-REG',
    speciesId: 'feedlot',
    head: 10,
    valueCents: 1_200_000,
    healthPct: 95,
    conditionScore: 3,
    avgWeightKg: 650,
    daysSinceBirth: 360,
    feedLot: { components: ['cattle-grain', 'hay'], phase: 'finisher' },
    ...overrides,
  };
}

function stateWith(herd: HerdState): FarmState {
  return { ...baseState(), livestock: [herd] };
}

function invoke(name: string, state: FarmState, args: Record<string, unknown>) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog, seed: SEED });
}

function stocked(state: FarmState): FarmState {
  return {
    ...state,
    inventory: [
      ...state.inventory,
      {
        id: 'T-hay',
        productId: 'hay',
        quantity: 1000,
        unit: 'kg',
        valueCents: 18_000,
      },
      {
        id: 'T-grain',
        productId: 'cattle-grain',
        quantity: 1000,
        unit: 'kg',
        valueCents: 30_000,
      },
    ],
  };
}

describe('FF-02 restocked feedlot starts a fresh batch', () => {
  test('positive: a full sale + restock resets weight, age, ration and condition', () => {
    const bought = buyLivestock(
      baseState(),
      { species: 'feedlot', head: 10 },
      { catalog, seed: SEED },
    );
    expect(bought.code).toBe('OK');
    const original = bought.state.livestock.find(
      (herd) => herd.speciesId === 'feedlot',
    );
    if (original === undefined) throw new Error('missing feedlot herd');
    const finished: HerdState = {
      ...original,
      avgWeightKg: 650,
      daysSinceBirth: 342,
      healthPct: 70,
      conditionScore: 4,
      feedLot: { components: ['cattle-grain', 'hay'], phase: 'finisher' },
      feedQuality: {
        qualityScore: 0.8,
        sourceId: 'T-hay',
        testedYearIndex: 0,
        testedDay: 1,
      },
    };
    const sold = removeHeadAndValue(finished, 10, { status: 'sold' });
    expect(sold.herd.head).toBe(0);
    const restock = buyLivestock(
      { ...bought.state, livestock: [sold.herd] },
      { species: 'feedlot', head: 10 },
      { catalog, seed: SEED },
    );
    expect(restock.code).toBe('OK');
    const fresh = restock.state.livestock.find(
      (herd) => herd.speciesId === 'feedlot',
    );
    expect(fresh?.id).toBe(original.id);
    expect(fresh?.head).toBe(10);
    expect(fresh?.avgWeightKg).toBe(FEEDLOT_PURCHASE_WEIGHT_KG);
    expect(fresh?.daysSinceBirth).toBe(FEEDLOT_PLACEMENT_AGE_DAYS);
    expect(fresh?.feedLot).toBeUndefined();
    expect(fresh?.feedQuality).toBeUndefined();
    expect(fresh?.conditionScore).toBeUndefined();
    expect(fresh?.healthPct).toBe(100);
    expect(cullClassForHerd(fresh as HerdState).cullClass).toBe('not_ready');
  });

  test('negative: a top-up on a live batch keeps the existing weight and age', () => {
    const bought = buyLivestock(
      baseState(),
      { species: 'feedlot', head: 40 },
      { catalog, seed: SEED },
    );
    const original = bought.state.livestock.find(
      (herd) => herd.speciesId === 'feedlot',
    );
    if (original === undefined) throw new Error('missing feedlot herd');
    const live: HerdState = {
      ...original,
      avgWeightKg: 500,
      daysSinceBirth: 280,
    };
    const topUp = buyLivestock(
      { ...bought.state, livestock: [live] },
      { species: 'feedlot', head: 10 },
      { catalog, seed: SEED },
    );
    expect(topUp.code).toBe('OK');
    const herd = topUp.state.livestock.find(
      (candidate) => candidate.id === live.id,
    );
    expect(herd?.head).toBe(50);
    expect(herd?.avgWeightKg).toBe(500);
    expect(herd?.daysSinceBirth).toBe(280);
  });
});

describe('FF-03 caller transitionDays cannot suppress the acidosis clock', () => {
  test('positive: an abrupt change with transitionDays: 7 still stamps the switch', () => {
    const bought = buyLivestock(
      stocked(baseState()),
      { species: 'feedlot', head: 10 },
      { catalog, seed: SEED },
    );
    expect(bought.code).toBe('OK');
    const herd = bought.state.livestock.find(
      (candidate) => candidate.speciesId === 'feedlot',
    );
    if (herd === undefined) throw new Error('missing feedlot herd');
    const hay = invoke('manage_livestock', bought.state, {
      action: 'feed',
      herdId: herd.id,
      inventoryLotId: 'T-hay',
      quantityKg: 20,
      components: ['hay'],
    });
    expect(hay.code).toBe('OK');
    const changed = invoke('manage_livestock', hay.state, {
      action: 'feed',
      herdId: herd.id,
      inventoryLotId: 'T-grain',
      quantityKg: 20,
      components: ['cattle-grain', 'hay'],
      transitionDays: 7,
    });
    expect(changed.code).toBe('OK');
    expect(
      (changed.data as { ignoredArgs?: string[] }).ignoredArgs ?? [],
    ).toContain('transitionDays');
    const persisted = changed.state.livestock.find(
      (candidate) => candidate.id === herd.id,
    );
    expect(persisted?.feedLot?.lastRationChangeDay).toBeDefined();
    const day = persisted?.feedLot?.lastRationChangeDay ?? 0;
    const year = persisted?.feedLot?.lastRationChangeYearIndex ?? 0;
    expect(
      rationSwitchPenalty({
        lastChangeOrdinal: year * 365 + day,
        clockOrdinal: year * 365 + day,
      }).active,
    ).toBe(true);
  });

  test('negative: re-feeding the same ration never re-stamps the switch', () => {
    const bought = buyLivestock(
      stocked(baseState()),
      { species: 'feedlot', head: 10 },
      { catalog, seed: SEED },
    );
    const herd = bought.state.livestock.find(
      (candidate) => candidate.speciesId === 'feedlot',
    );
    if (herd === undefined) throw new Error('missing feedlot herd');
    const first = invoke('manage_livestock', bought.state, {
      action: 'feed',
      herdId: herd.id,
      inventoryLotId: 'T-hay',
      quantityKg: 20,
      components: ['hay'],
    });
    const second = invoke('manage_livestock', first.state, {
      action: 'feed',
      herdId: herd.id,
      inventoryLotId: 'T-hay',
      quantityKg: 20,
      components: ['hay'],
    });
    const after = second.state.livestock.find(
      (candidate) => candidate.id === herd.id,
    );
    expect(after?.feedLot?.lastRationChangeDay).toBeUndefined();
  });
});

describe('FF-04 daily gain ceiling scales to the per-tick gain', () => {
  test('positive: a full-ration feedlot tick never exceeds the daily ceiling', () => {
    const bought = buyLivestock(
      stocked(baseState()),
      { species: 'feedlot', head: 10 },
      { catalog, seed: SEED },
    );
    const herd = bought.state.livestock.find(
      (candidate) => candidate.speciesId === 'feedlot',
    );
    if (herd === undefined) throw new Error('missing feedlot herd');
    const fed = invoke('manage_livestock', bought.state, {
      action: 'feed',
      herdId: herd.id,
      inventoryLotId: 'T-hay',
      quantityKg: 100,
      components: ['cattle-grain', 'hay'],
      phase: 'starter',
    });
    expect(fed.code).toBe('OK');
    const before = fed.state.livestock.find(
      (candidate) => candidate.id === herd.id,
    );
    expect(before?.avgWeightKg).toBe(FEEDLOT_PURCHASE_WEIGHT_KG);
    const afterTick = runTick(
      fed.state,
      [createLivestockSystem(catalog.animals)],
      { seed: SEED },
      undefined,
      { allowPartialSystems: true, validate: false },
    );
    const after = afterTick.livestock.find(
      (candidate) => candidate.id === herd.id,
    );
    const delta = (after?.avgWeightKg ?? 0) - (before?.avgWeightKg ?? 0);
    const dailyCeiling = cohortGrowthPotentialKg('feedlot', 380);
    expect(dailyCeiling).toBeCloseTo(1.4585, 4);
    expect(delta).toBeGreaterThan(0);
    expect(delta).toBeLessThanOrEqual(dailyCeiling / 4 + 1e-9);
  });
});

describe('FF-05 feedlot FCR readouts agree with the night tick', () => {
  test('positive: growth_curve and cohortStatus report the same calibrated ratio', () => {
    const report = speciesStageReport('feedlot', 240, 380);
    const status = cohortStatus(feedlotHerd({ avgWeightKg: 380 }));
    expect(report.feedConversionRatio).toBe(6);
    expect(status?.feedConversionRatio).toBe(6);
  });
});

describe('FF-06 feedlot has no wean-age or weaned-premium path', () => {
  test('positive: feedlot is absent from the weaning table and premium', () => {
    expect(WEAN_MIN_AGE_DAYS['feedlot']).toBeUndefined();
    expect(weanedHeadPremiumCents('feedlot', 10)).toBe(0);
    expect(weanedHeadPremiumCents('beef_cow_calf', 10)).toBeGreaterThan(0);
  });

  test('negative: a forged feedlot weanedHead is rejected by the invariant', () => {
    const state = stateWith(feedlotHerd({ weanedHead: 5 }));
    expect(() => assertLivestock(state)).toThrow(/cannot carry weaned head/);
  });
});

describe('FF-08 finished carcass pays at least the live cull outlet', () => {
  const carcassPriceCentsPerLb =
    catalog.products.products.find((product) => product.id === 'graded-carcass')
      ?.base_price.amount_cents ?? 0;

  test('positive: at 650 kg prime the carcass basis beats the live cull net', () => {
    const herd = feedlotHerd({ avgWeightKg: 650, daysSinceBirth: 360 });
    const sold = invoke('manage_livestock', stateWith(herd), {
      action: 'sell',
      herdId: herd.id,
      head: 10,
    });
    expect(sold.code).toBe('OK');
    const liveNetPerHead = Math.round(
      ((sold.data as { netRevenueCents: number }).netRevenueCents ?? 0) / 10,
    );
    const grade = beefCarcassGradeForHerd(herd);
    expect(grade).toBe('prime');
    const carcassCents = carcassLotCents({
      speciesId: 'feedlot',
      headCount: 1,
      avgWeightKg: 650,
      priceCentsPerLb: carcassPriceCentsPerLb,
      grade,
    });
    expect(carcassCents).not.toBeNull();
    expect(carcassCents as number).toBeGreaterThanOrEqual(liveNetPerHead);
  });

  test('negative: a light pen still pays more live than as a standard carcass', () => {
    const herd = feedlotHerd({
      avgWeightKg: 350,
      daysSinceBirth: 220,
      feedLot: { components: ['cattle-grain', 'hay'] },
    });
    const sold = invoke('manage_livestock', stateWith(herd), {
      action: 'sell',
      herdId: herd.id,
      head: 10,
    });
    expect(sold.code).toBe('OK');
    const liveNetPerHead = Math.round(
      ((sold.data as { netRevenueCents: number }).netRevenueCents ?? 0) / 10,
    );
    const grade = beefCarcassGradeForHerd(herd);
    expect(grade).toBe('standard');
    const carcassCents = carcassLotCents({
      speciesId: 'feedlot',
      headCount: 1,
      avgWeightKg: 350,
      priceCentsPerLb: carcassPriceCentsPerLb,
      grade,
    });
    expect(carcassCents as number).toBeLessThan(liveNetPerHead);
  });

  test('methodology check for the finishing outlet passes', () => {
    const check = METHODOLOGY_CHECKS.find(
      (formula) => formula.id === 'finished-carcass-outlet',
    );
    expect(check).toBeDefined();
    expect(check?.check().pass).toBe(true);
  });
});

describe('FF-09 a restocked consignment needs a fresh certificate', () => {
  test('positive: a certificate issued before the latest purchase is rejected', () => {
    let herd = feedlotHerd({ movements: [] });
    herd = appendHerdMovement(herd, {
      kind: 'purchase',
      head: 60,
      yearIndex: 0,
      day: 1,
    });
    herd = appendHerdMovement(herd, {
      kind: 'transfer',
      head: 60,
      yearIndex: 0,
      day: 10,
      certificateId: 'CERT-OLD',
    });
    expect(certificateForHerd(herd, 30)).toBe('CERT-OLD');
    herd = appendHerdMovement(herd, {
      kind: 'purchase',
      head: 60,
      yearIndex: 0,
      day: 20,
    });
    expect(certificateForHerd(herd, 30)).toBeNull();
    herd = appendHerdMovement(herd, {
      kind: 'transfer',
      head: 60,
      yearIndex: 0,
      day: 25,
      certificateId: 'CERT-NEW',
    });
    expect(certificateForHerd(herd, 30)).toBe('CERT-NEW');
  });

  test('negative: a single batch certificate after purchase still clears the gate', () => {
    let herd = feedlotHerd({ movements: [] });
    herd = appendHerdMovement(herd, {
      kind: 'purchase',
      head: 60,
      yearIndex: 0,
      day: 1,
    });
    herd = appendHerdMovement(herd, {
      kind: 'transfer',
      head: 60,
      yearIndex: 0,
      day: 8,
      certificateId: 'CERT-OK',
    });
    expect(certificateForHerd(herd, 30)).toBe('CERT-OK');
  });
});

describe('FF-10 ration opt-in keys are admitted by the closed schema', () => {
  const tool = findTool('manage_livestock');
  if (tool === undefined) throw new Error('missing manage_livestock');

  test('positive: documented feed opt-ins validate', () => {
    const result = validateToolArgs(tool, {
      action: 'feed',
      herdId: 'H-FL-REG',
      inventoryLotId: 'T-hay',
      quantityKg: 50,
      components: ['hay'],
      allowIncompleteRation: true,
      rationPolicy: 'strict',
      allowHazard: true,
    });
    expect(result.ok).toBe(true);
  });

  test('negative: an unrelated unknown key is still rejected', () => {
    const result = validateToolArgs(tool, {
      action: 'feed',
      herdId: 'H-FL-REG',
      inventoryLotId: 'T-hay',
      quantityKg: 50,
      bogusKey: true,
    });
    expect(result.ok).toBe(false);
  });
});

describe('FF-11 beef_feedlot alias resolves to the catalog species', () => {
  test('positive: the advertised alias resolves and buys a feedlot pen', () => {
    expect(canonicalSpeciesId('beef_feedlot')).toBe('feedlot');
    const bought = buyLivestock(
      baseState(),
      { species: 'beef_feedlot', head: 10 },
      { catalog, seed: SEED },
    );
    expect(bought.code).toBe('OK');
    expect(
      bought.state.livestock.some((herd) => herd.speciesId === 'feedlot'),
    ).toBe(true);
  });

  test('negative: an unknown alias still returns UNKNOWN_SPECIES', () => {
    const before = baseState();
    const result = buyLivestock(
      before,
      { species: 'beef_dairy', head: 10 },
      { catalog, seed: SEED },
    );
    expect(result.code).toBe('UNKNOWN_SPECIES');
    expect(result.state.livestock.length).toBe(before.livestock.length);
  });
});
