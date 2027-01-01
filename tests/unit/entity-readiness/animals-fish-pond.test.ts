/** Acceptance regressions for fish-pond readiness findings FP-01..FP-13 (FP-12 is a runner/reference artifact lane and is out of scope here). */
import '../../../src/farmbench/runner/tool-validation.ts';
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  ANIMAL_IDS,
  AnimalCatalogSchema,
} from '../../../src/farmbench/catalog/schemas.ts';
import { validateCatalogValue } from '../../../src/farmbench/catalog/validate.ts';
import {
  AQUACULTURE_SEASON_CHAIN,
  advanceAquacultureNight,
  buildFishPond,
  careForFishPond,
  createFishHarvestWorkOrder,
  digestFishPondResidue,
  disposeUnsoundFishLot,
  FISH_CENTS_PER_LB,
  FISH_GRADE_MULTIPLIER,
  FISH_GRADE_MULTIPLIERS,
  FISH_GROWTH_DAYS,
  FISH_LB_PER_FINGERLING,
  fishPondEconomics,
  fishPondStatus,
  fishProvisionalPrice,
  harvestFishPond,
  MAX_FINGERLINGS_PER_ACRE,
  POND_CARE_COST_CENTS,
  POND_MORTALITY_DISPOSAL_CENTS_PER_FISH,
  POND_RESIDUE_LB_PER_FISH,
  POND_SEASON_END_DAY,
  POND_SEASON_START_DAY,
  POND_WATER_L_PER_ACRE_DAY,
  repairFishPond,
  sellFish,
  stockFishPond,
  treatFishPond,
} from '../../../src/farmbench/engine/animal-enterprises.ts';
import { CARE_TASK_SPECS } from '../../../src/farmbench/engine/care.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import {
  applyStructureConditionWrite,
  structureResaleValueAtCondition,
} from '../../../src/farmbench/engine/machinery.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  computeDetailedNav,
  pondStructureConditionCents,
} from '../../../src/farmbench/engine/scoring.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { fallbackArgKeysFor } from '../../../src/farmbench/tools/input-schema-fallbacks.ts';
import { aquacultureForField } from '../../../src/farmbench/tools/registry/w3-read-tools.ts';
import {
  availableToolsForState,
  exportToolSchemas,
  findTool,
} from '../../../src/farmbench/tools/registry.ts';
import { toolStatusForCode } from '../../../src/farmbench/tools/registry-types.ts';
import { isKnownToolCode } from '../../../src/farmbench/tools/tool-codes.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#animals-fish-pond]]
const catalog = await loadCatalogBundle();

function ownedRich(day: number): FarmState {
  const base = buildStartingState(catalog);
  const ledger = postLedgerEntry(base.ledger, base.clock, 'test funding', [
    { accountId: 'cash', direction: 'debit', amountCents: 50_000_000 },
    { accountId: 'owner_equity', direction: 'credit', amountCents: 50_000_000 },
  ]);
  return {
    ...base,
    clock: { ...base.clock, day, phase: 'morning', ticks: (day - 1) * 4 },
    ledger,
    finance: {
      ...base.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
    land: {
      ...base.land,
      parcels: base.land.parcels.map((parcel) => ({
        ...parcel,
        tenure: 'owned' as const,
        marketValueCents: parcel.marketValueCents ?? 1_000_000,
      })),
    },
  };
}

function at(state: FarmState, day: number, phase: FarmState['clock']['phase']) {
  const phaseOffset =
    phase === 'morning'
      ? 0
      : phase === 'afternoon'
        ? 1
        : phase === 'evening'
          ? 2
          : 3;
  return {
    ...state.clock,
    day,
    phase,
    ticks: state.clock.yearIndex * 1460 + (day - 1) * 4 + phaseOffset,
  };
}

function firstPond(state: FarmState) {
  const pond = state.extendedSystems?.aquaculture?.ponds[0];
  if (pond === undefined) throw new Error('expected a fish pond');
  return pond;
}

function activate(state: FarmState, orderId: string): FarmState {
  return {
    ...state,
    workOrders: state.workOrders.map((order) =>
      order.id === orderId ? { ...order, status: 'active' as const } : order,
    ),
  };
}

function builtAndStocked(day: number, fingerlings = 500) {
  const state = ownedRich(day);
  const fieldId = state.fields[0]?.id ?? 'F-001';
  const built = buildFishPond(
    state,
    fieldId,
    state.fields[0]?.acres ?? 1,
    at(state, day, 'morning'),
  );
  if (!built.ok) throw new Error(`buildFishPond: ${built.code}`);
  const stocked = stockFishPond(
    built.state,
    built.pondId ?? '',
    fingerlings,
    at(built.state, day, 'morning'),
  );
  if (!stocked.ok) throw new Error(`stockFishPond: ${stocked.code}`);
  return { state: stocked.state, pondId: built.pondId ?? '' };
}

function growOut(
  state: FarmState,
  pondId: string,
  days: number,
  ration: 'plan' | 'under' | 'over' = 'plan',
): FarmState {
  let current = state;
  for (let offset = 0; offset < days; offset += 1) {
    const day = 60 + offset;
    const cared = careForFishPond(
      current,
      pondId,
      at(current, day, 'morning'),
      ration,
    );
    current = advanceAquacultureNight(
      cared.ok ? cared.state : current,
      at(current, day, 'night'),
      '3',
    );
  }
  return current;
}

function harvestAndSell(state: FarmState, pondId: string, day: number) {
  const booked = createFishHarvestWorkOrder(
    state,
    pondId,
    at(state, day, 'morning'),
  );
  if (!booked.ok) throw new Error(`createFishHarvestWorkOrder: ${booked.code}`);
  const ready = activate(booked.state, booked.workOrderId ?? '');
  const harvested = harvestFishPond(
    ready,
    pondId,
    at(ready, day, 'morning'),
    booked.workOrderId,
  );
  if (!harvested.ok) throw new Error(`harvestFishPond: ${harvested.code}`);
  const sold = sellFish(
    harvested.state,
    harvested.quantity,
    at(harvested.state, day, 'morning'),
  );
  if (!sold.ok) throw new Error(`sellFish: ${sold.code}`);
  return { harvested, sold };
}

function nav(state: FarmState): number {
  return computeDetailedNav(state).total;
}

describe('fish-pond entity readiness', () => {
  test('FP-01 positive: a carefully managed grade-A year clears a positive NAV margin', () => {
    const opening = ownedRich(60);
    const { state, pondId } = builtAndStocked(60, 20_000);
    const grown = growOut(state, pondId, 120);
    const { harvested, sold } = harvestAndSell(grown, pondId, 180);
    const lot = harvested.state.inventory.find(
      (entry) => entry.productId === 'fish' && entry.unit === 'lb',
    );
    expect(lot?.grade).toBe('A');
    expect(sold.revenueCents).toBe(
      Math.round(
        harvested.quantity *
          Math.round(FISH_CENTS_PER_LB * (FISH_GRADE_MULTIPLIER['A'] ?? 1)),
      ),
    );
    expect(nav(sold.state) - nav(opening)).toBeGreaterThan(0);
    assertStateInvariants(sold.state);
  });

  test('FP-01 negative: an unattended, downgraded pond does not clear a positive margin', () => {
    const opening = ownedRich(60);
    const { state, pondId } = builtAndStocked(60, 20_000);
    let current = state;
    for (let day = 60; day < 180; day += 1) {
      current = advanceAquacultureNight(
        current,
        at(current, day, 'night'),
        '3',
      );
    }
    const { harvested, sold } = harvestAndSell(current, pondId, 180);
    const lot = harvested.state.inventory.find(
      (entry) => entry.productId === 'fish',
    );
    expect(lot?.grade).toBe('C');
    expect(nav(sold.state) - nav(opening)).toBeLessThanOrEqual(0);
  });

  test('FP-02: persisted grade reaches cash for A and C, and a caller price is ignored', () => {
    const base = ownedRich(60);
    const withLot = (grade: string, perLb: number): FarmState => ({
      ...base,
      inventory: [
        {
          id: `FISH-${grade}`,
          productId: 'fish',
          quantity: 10,
          unit: 'lb',
          valueCents: 10 * perLb,
          grade,
        },
      ],
    });
    const aPrice = Math.round(
      FISH_CENTS_PER_LB * (FISH_GRADE_MULTIPLIER['A'] ?? 1),
    );
    const cPrice = Math.round(
      FISH_CENTS_PER_LB * (FISH_GRADE_MULTIPLIER['C'] ?? 1),
    );
    const soldA = sellFish(withLot('A', aPrice), 10, at(base, 60, 'morning'));
    const soldC = sellFish(withLot('C', cPrice), 10, at(base, 60, 'morning'));
    if (!soldA.ok || !soldC.ok) throw new Error('sale refused');
    expect(soldA.revenueCents).toBeGreaterThanOrEqual(10 * aPrice);
    expect(soldC.revenueCents).toBeLessThanOrEqual(10 * cPrice);
    const credit = soldA.state.ledger.postings
      .flatMap((posting) => posting.entries)
      .filter((entry) => entry.accountId === 'livestock_sales')
      .reduce((sum, entry) => sum + entry.amountCents, 0);
    expect(credit).toBe(soldA.revenueCents);
    const tool = findTool('sell_fish');
    if (tool === undefined) throw new Error('sell_fish missing');
    const priced = tool.invoke(withLot('A', aPrice), {
      quantityLb: 10,
      price: 1,
      priceCentsPerLb: 1,
    });
    expect(priced.data).toMatchObject({ revenueCents: soldA.revenueCents });
  });

  test('FP-03: metered supply below demand emits a shortage and lowers survival', () => {
    const { state } = builtAndStocked(60, 500);
    const dryDay = 105;
    const wellSupplied: FarmState = {
      ...state,
      water: {
        ...state.water,
        wells: [{ id: 'WELL-OK', capacityLpm: 100, condition: 100 }],
      },
    };
    const starved: FarmState = {
      ...state,
      water: {
        ...state.water,
        wells: [
          {
            id: 'WELL-LOW',
            capacityLpm: 0.1,
            condition: 50,
          },
        ],
      },
    };
    const baseline = advanceAquacultureNight(
      wellSupplied,
      at(wellSupplied, dryDay, 'night'),
      '1',
    );
    const short = advanceAquacultureNight(
      starved,
      at(starved, dryDay, 'night'),
      '1',
    );
    const basePond = baseline.extendedSystems?.aquaculture?.ponds[0];
    const shortPond = short.extendedSystems?.aquaculture?.ponds[0];
    expect(
      short.notices.some((notice) => notice.code === 'POND_WATER_SHORTAGE'),
    ).toBe(true);
    expect(
      baseline.notices.some((notice) => notice.code === 'POND_WATER_SHORTAGE'),
    ).toBe(false);
    expect(shortPond?.survivalPct ?? 100).toBeLessThan(
      basePond?.survivalPct ?? 100,
    );
    expect(basePond?.waterDeliveredLToday).toBe(
      (state.fields[0]?.acres ?? 1) * POND_WATER_L_PER_ACRE_DAY,
    );
    expect((shortPond?.waterShortagePct ?? 0) > 5).toBe(true);
    expect(
      fishPondStatus(shortPond ?? basePond!, at(state, dryDay, 'morning')),
    ).toMatchObject({
      waterLPerAcreToday: POND_WATER_L_PER_ACRE_DAY,
    });
  });

  test('FP-04: nightly deaths are integer, disposed of, constrained, and not saleable', () => {
    const { state, pondId } = builtAndStocked(60, 500);
    const grown = growOut(state, pondId, 120);
    const pond = grown.extendedSystems?.aquaculture?.ponds[0];
    expect(pond?.fingerlings).toBeGreaterThan(0);
    expect(pond?.fingerlings).toBeLessThan(500);
    expect(Number.isInteger(pond?.fingerlings)).toBe(true);
    expect(
      grown.ledger.postings.some((posting) =>
        posting.memo.includes('mortality disposal'),
      ),
    ).toBe(true);
    expect(
      grown.notices.some((notice) => notice.code === 'POND_MORTALITY'),
    ).toBe(true);
    assertStateInvariants(grown);
    expect(() =>
      assertStateInvariants({
        ...grown,
        extendedSystems: {
          ...grown.extendedSystems,
          aquaculture: {
            ponds: [{ ...pond!, survivalPct: 150 }],
          },
        },
      }),
    ).toThrow();
    const deadLot: FarmState = {
      ...grown,
      inventory: [
        {
          id: 'FISH-DEAD',
          productId: 'fish',
          quantity: 1,
          unit: 'lb',
          valueCents: POND_MORTALITY_DISPOSAL_CENTS_PER_FISH,
          grade: 'dead',
        },
      ],
    };
    expect(sellFish(deadLot, 1, at(grown, 180, 'morning'))).toMatchObject({
      ok: false,
      code: 'DEAD_FISH_NOT_SALEABLE',
    });
  });

  test('FP-05: ration status changes growth without unmatched cash', () => {
    const planned = builtAndStocked(60, 100);
    const underfed = builtAndStocked(60, 100);
    const planGrown = growOut(planned.state, planned.pondId, 120, 'plan');
    const underGrown = growOut(underfed.state, underfed.pondId, 120, 'under');
    const planPond = planGrown.extendedSystems?.aquaculture?.ponds[0];
    const underPond = underGrown.extendedSystems?.aquaculture?.ponds[0];
    expect(planPond?.growthDays).toBe(FISH_GROWTH_DAYS);
    expect(underPond?.growthDays).toBeLessThan(FISH_GROWTH_DAYS / 2 + 1);
    expect(underPond?.ration).toBe('under');
    const { harvested: planHarvest } = harvestAndSell(
      planGrown,
      planned.pondId,
      180,
    );
    const { harvested: underHarvest } = harvestAndSell(
      underGrown,
      underfed.pondId,
      180,
    );
    expect(underHarvest.quantity).toBeLessThan(planHarvest.quantity);
    expect(underHarvest.quantity / (underPond?.fingerlings ?? 1)).toBeLessThan(
      FISH_LB_PER_FINGERLING,
    );
    expect(accountBalanceCents(planGrown.ledger, 'cash')).toBe(
      planGrown.finance.cashCents,
    );
    expect(accountBalanceCents(underGrown.ledger, 'cash')).toBe(
      underGrown.finance.cashCents,
    );
  });

  test('FP-06: the season gate refuses starts outside 60..330 and admits in-window actions', () => {
    const early = ownedRich(59);
    const earlyBuilt = buildFishPond(
      early,
      early.fields[0]?.id ?? '',
      early.fields[0]?.acres ?? 1,
      at(early, 59, 'morning'),
    );
    if (!earlyBuilt.ok) throw new Error('build failed');
    expect(
      stockFishPond(
        earlyBuilt.state,
        earlyBuilt.pondId ?? '',
        10,
        at(early, 59, 'morning'),
      ),
    ).toMatchObject({ ok: false, code: 'OUT_OF_SEASON' });

    const { state, pondId } = builtAndStocked(60, 100);
    const mature: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        aquaculture: {
          ponds: (state.extendedSystems?.aquaculture?.ponds ?? []).map(
            (pond) =>
              pond.id === pondId
                ? { ...pond, growthDays: FISH_GROWTH_DAYS }
                : pond,
          ),
        },
      },
    };
    const booked = createFishHarvestWorkOrder(
      mature,
      pondId,
      at(mature, 331, 'morning'),
    );
    if (!booked.ok) throw new Error('book failed');
    const ready = activate(booked.state, booked.workOrderId ?? '');
    expect(
      harvestFishPond(
        ready,
        pondId,
        at(ready, 331, 'morning'),
        booked.workOrderId,
      ),
    ).toMatchObject({ ok: false, code: 'OUT_OF_SEASON' });

    const inSeason = createFishHarvestWorkOrder(
      mature,
      pondId,
      at(mature, 180, 'morning'),
    );
    if (!inSeason.ok) throw new Error('in-season book failed');
    const active = activate(inSeason.state, inSeason.workOrderId ?? '');
    expect(
      harvestFishPond(
        active,
        pondId,
        at(active, 180, 'morning'),
        inSeason.workOrderId,
      ).ok,
    ).toBe(true);
  });

  test('FP-07: a standalone harvest-work-order tool exists and advertises workOrderId', () => {
    const tool = findTool('create_fish_harvest_work_order');
    expect(tool).toBeDefined();
    expect(fallbackArgKeysFor('harvest_fish_pond')).toContain('workOrderId');
    expect(fallbackArgKeysFor('harvest_fish_pond')).toContain('work_order_id');
    const { state, pondId } = builtAndStocked(60, 100);
    const queued = tool?.invoke(state, { pondId });
    expect(queued?.code).toBe('QUEUED');
  });

  test('FP-08: pond care is a published task under the real tool name at a flat 500c', () => {
    expect(CARE_TASK_SPECS.pond).toBeDefined();
    expect(findTool('manage_fish_pond')).toBeDefined();
    expect(findTool('care_for_fish_pond')).toBeUndefined();
    const oneAcre = builtAndStocked(60, 10);
    const cared = careForFishPond(
      oneAcre.state,
      oneAcre.pondId,
      at(oneAcre.state, 61, 'morning'),
    );
    if (!cared.ok) throw new Error('care failed');
    expect(
      oneAcre.state.finance.cashCents - cared.state.finance.cashCents,
    ).toBe(POND_CARE_COST_CENTS);
  });

  test('FP-09: early harvest degrades weight/grade and status publishes timing bounds', () => {
    const { state, pondId } = builtAndStocked(60, 100);
    const early = growOut(state, pondId, 30);
    const status = fishPondStatus(firstPond(early), at(early, 90, 'morning'));
    expect(status).toMatchObject({
      growthTargetDays: FISH_GROWTH_DAYS,
      seasonStartDay: 60,
      seasonEndDay: 330,
    });
    const { harvested } = harvestAndSell(early, pondId, 90);
    const lot = harvested.state.inventory.find(
      (entry) => entry.productId === 'fish',
    );
    expect(lot?.grade).not.toBe('A');
    expect(harvested.quantity).toBeGreaterThan(0);
    const mature = growOut(state, pondId, 120);
    const full = harvestAndSell(mature, pondId, 180);
    expect(full.harvested.quantity).toBeGreaterThan(harvested.quantity);
  });

  test('FP-10: pond ids and stocking caps are invariants and harvest leaves a residue seam', () => {
    const { state, pondId } = builtAndStocked(60, 100);
    const pond = firstPond(state);
    expect(() =>
      assertStateInvariants({
        ...state,
        extendedSystems: {
          ...state.extendedSystems,
          aquaculture: { ponds: [pond, pond] },
        },
      }),
    ).toThrow();
    expect(() =>
      assertStateInvariants({
        ...state,
        extendedSystems: {
          ...state.extendedSystems,
          aquaculture: {
            ponds: [
              {
                ...pond,
                fingerlings:
                  Math.floor(MAX_FINGERLINGS_PER_ACRE * pond.acres) + 1,
              },
            ],
          },
        },
      }),
    ).toThrow();
    const grown = growOut(state, pondId, 120);
    const harvested = harvestAndSell(grown, pondId, 180);
    expect(
      harvested.harvested.state.extendedSystems?.aquaculture?.ponds[0]
        ?.residueLb,
    ).toBeGreaterThan(0);
    expect(POND_RESIDUE_LB_PER_FISH).toBeGreaterThan(0);
  });

  test('FP-11: live hot/dry weather cuts survival and fields publish a pre-build water preview', () => {
    const { state, pondId } = builtAndStocked(60, 500);
    const mild = advanceAquacultureNight(state, at(state, 61, 'night'), '1');
    const hot = advanceAquacultureNight(state, at(state, 105, 'night'), '1');
    const mildPond = mild.extendedSystems?.aquaculture?.ponds[0];
    const hotPond = hot.extendedSystems?.aquaculture?.ponds[0];
    expect(hotPond?.survivalPct ?? 100).toBeLessThan(
      mildPond?.survivalPct ?? 100,
    );
    const preview = aquacultureForField(ownedRich(60), state.fields[0]!);
    expect(preview).toMatchObject({
      waterLPerAcreDay: POND_WATER_L_PER_ACRE_DAY,
      waterLPerDay: state.fields[0]!.acres * POND_WATER_L_PER_ACRE_DAY,
      seasonStartDay: 60,
      seasonEndDay: 330,
    });
    expect(pondId.length).toBeGreaterThan(0);
  });

  test('FP-14: pond wear and repair keep NAV equal to the structure resale quote', () => {
    const state = ownedRich(60);
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const built = buildFishPond(state, field.id, field.acres, state.clock);
    if (!built.ok) throw new Error(`buildFishPond: ${built.code}`);
    const pondId = built.pondId ?? '';
    const stocked = stockFishPond(
      built.state,
      pondId,
      100,
      at(built.state, 60, 'morning'),
    );
    if (!stocked.ok) throw new Error(`stockFishPond: ${stocked.code}`);
    const worn = advanceAquacultureNight(
      stocked.state,
      at(stocked.state, 60, 'night'),
      '3',
    );
    const wornStructure = worn.structures.find(
      (structure) => structure.id === pondId,
    );
    if (wornStructure === undefined) throw new Error('missing pond structure');
    expect(wornStructure.condition).toBeLessThan(100);
    const wornBasis =
      (
        wornStructure as typeof wornStructure & {
          fullResaleValueCents?: number;
        }
      ).fullResaleValueCents ?? wornStructure.resaleValueCents;
    expect(wornBasis + pondStructureConditionCents(worn)).toBe(
      structureResaleValueAtCondition(wornStructure),
    );

    const repaired = repairFishPond(worn, pondId, at(worn, 61, 'morning'));
    if (!repaired.ok) throw new Error(`repairFishPond: ${repaired.code}`);
    const structure = repaired.state.structures.find(
      (entry) => entry.id === pondId,
    );
    if (structure === undefined) throw new Error('missing repaired structure');
    expect(structure.condition).toBe(100);
    const quote = structureResaleValueAtCondition(structure);
    expect(structure.resaleValueCents).toBe(quote);
    const basis =
      (
        structure as typeof structure & {
          fullResaleValueCents?: number;
        }
      ).fullResaleValueCents ?? structure.resaleValueCents;
    expect(basis + pondStructureConditionCents(repaired.state)).toBe(quote);
    expect(pondStructureConditionCents(repaired.state)).toBe(0);
    expect(
      repaired.state.extendedSystems?.aquaculture?.ponds[0]?.conditionPct,
    ).toBe(100);
  });

  test('FP-22: a pond repair charges at least the resale value it restores', () => {
    const state = ownedRich(60);
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const built = buildFishPond(state, field.id, field.acres, state.clock);
    if (!built.ok) throw new Error(`buildFishPond: ${built.code}`);
    const pondId = built.pondId ?? '';
    const stocked = stockFishPond(
      built.state,
      pondId,
      100,
      at(built.state, 60, 'morning'),
    );
    if (!stocked.ok) throw new Error(`stockFishPond: ${stocked.code}`);
    const worn = advanceAquacultureNight(
      stocked.state,
      at(stocked.state, 60, 'night'),
      '3',
    );
    const wornStructure = worn.structures.find((entry) => entry.id === pondId);
    if (wornStructure === undefined) throw new Error('missing pond structure');
    const wornResale = structureResaleValueAtCondition(wornStructure);
    const beforeNav = nav(worn);
    const beforeCash = worn.finance.cashCents;

    const repaired = repairFishPond(worn, pondId, at(worn, 61, 'morning'));
    if (!repaired.ok) throw new Error(`repairFishPond: ${repaired.code}`);
    const structure = repaired.state.structures.find(
      (entry) => entry.id === pondId,
    );
    if (structure === undefined) throw new Error('missing repaired structure');
    const restoredValue =
      structureResaleValueAtCondition(structure) - wornResale;
    const cost = repaired.costCents ?? 0;
    expect(restoredValue).toBeGreaterThan(0);
    expect(cost).toBeGreaterThanOrEqual(restoredValue);
    expect(beforeCash - repaired.state.finance.cashCents).toBe(cost);
    // The repair cannot mint NAV: the value restored is paid for in full.
    expect(nav(repaired.state) - beforeNav).toBeLessThanOrEqual(0);
  });

  test('FP-21: fish/pond refusals stay domain rejections, never harness errors', async () => {
    const run = await createRun({ seed: 'fp-21-fish-codes' });
    const session = createSession(run);
    const owned = ownedRich(60);
    const field = owned.fields[0];
    if (field === undefined) throw new Error('missing field');
    const built = buildFishPond(owned, field.id, field.acres, owned.clock);
    if (!built.ok) throw new Error(`buildFishPond: ${built.code}`);
    const pondId = built.pondId ?? '';
    const stocked = stockFishPond(
      built.state,
      pondId,
      10,
      at(built.state, 60, 'morning'),
    );
    if (!stocked.ok) throw new Error(`stockFishPond: ${stocked.code}`);

    const codes: string[] = [];
    const call = async (name: string, args: Record<string, unknown>) => {
      const result = await invokeTool(session, name, args);
      codes.push(result.code);
      return result;
    };

    // Empty pond refusals run against the unstocked state.
    session.run = { ...session.run, state: built.state };
    await call('manage_fish_pond', { action: 'aerate', pondId });
    await call('stock_fish_pond', { pondId, fingerlings: 0 });

    // Stocked pond refusals run against the stocked state.
    session.run = { ...session.run, state: stocked.state };
    await call('build_fish_pond', { fieldId: field.id, acres: field.acres });
    await call('stock_fish_pond', { pondId, fingerlings: 10 });
    await call('manage_fish_pond', { action: 'repair', pondId });
    await call('manage_fish_pond', { action: 'aerate', pondId });
    await call('stock_fish_pond', { pondId: 'POND-MISSING', fingerlings: 10 });

    for (const code of codes) {
      expect(isKnownToolCode(code), code).toBe(true);
      expect(toolStatusForCode(code), code).toBe('rejected');
    }
    expect(session.harnessErrors).toHaveLength(0);
  });

  test('FP-12 guard: no pond means no fish production', () => {
    const state = ownedRich(60);
    expect(state.extendedSystems?.aquaculture?.ponds ?? []).toHaveLength(0);
    expect(advanceAquacultureNight(state, at(state, 60, 'night'), '3')).toBe(
      state,
    );
  });

  test('FP-13: the catalog species union is closed and the grade alias is exported', () => {
    expect(ANIMAL_IDS).not.toContain('fish');
    expect(() =>
      validateCatalogValue(
        AnimalCatalogSchema,
        {
          schema_version: 1,
          animals: [
            {
              id: 'fish',
              name: 'Fish',
              units: 'head',
              housing: 'pond',
              feed: [],
              cycle: 'year',
              products: [],
              daily_feed_kg_per_head: 0,
              daily_water_l_per_head: 0,
              daily_product_units_per_head: 0,
              daily_manure_kg_per_head: 0,
              provenance: { source: 'estimate', confidence: 'low' },
            },
          ],
          manure_facilities: [],
        },
        'catalog fish exclusion',
      ),
    ).toThrow();
    expect(FISH_GRADE_MULTIPLIERS).toBe(FISH_GRADE_MULTIPLIER);
    expect(fishProvisionalPrice().centsPerLb).toBe(FISH_CENTS_PER_LB);
    expect(typeof accountBalanceCents(ownedRich(60).ledger, 'cash')).toBe(
      'number',
    );
  });

  test('EN-F02: pre-build siting preview blocks leased land and admits owned land', () => {
    const leased = buildStartingState(catalog);
    const field = leased.fields[0];
    if (field === undefined) throw new Error('missing opening field');
    const preview = aquacultureForField(leased, field);
    expect(preview.pondBuildable).toBe(false);
    expect(preview.pondBuildBlocker).toMatchObject({
      enablingTool: 'buy_land',
    });

    const owned = ownedRich(60);
    expect(aquacultureForField(owned, owned.fields[0]!).pondBuildable).toBe(
      true,
    );
  });

  test('EN-F03: pond siting refuses a field inside the water-body setback', () => {
    const base = ownedRich(60);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const close: FarmState = {
      ...base,
      fields: base.fields.map((entry) => ({
        ...entry,
        distanceToWaterM: 10,
      })),
    };
    const preview = aquacultureForField(close, close.fields[0]!);
    expect(preview.pondBuildable).toBe(false);
    expect(preview.pondBuildBlocker?.reason).toContain('water body');
    expect(
      buildFishPond(close, field.id, field.acres, at(close, 60, 'morning')),
    ).toMatchObject({ ok: false, code: 'WATER_SETBACK_VIOLATION' });

    const safe: FarmState = {
      ...base,
      fields: base.fields.map((entry) => ({
        ...entry,
        distanceToWaterM: 50,
      })),
    };
    expect(aquacultureForField(safe, safe.fields[0]!).pondBuildable).toBe(true);
    expect(
      buildFishPond(safe, field.id, field.acres, at(safe, 60, 'morning')).ok,
    ).toBe(true);
  });

  test('EN-F03: runoff from a high-nutrient field raises pond contamination', () => {
    const { state, pondId } = builtAndStocked(60, 500);
    const loaded: FarmState = {
      ...state,
      fields: state.fields.map((entry) => ({
        ...entry,
        soil: { ...entry.soil, phosphorusKgHa: 250, potassiumKgHa: 250 },
      })),
    };
    // Day 70 carries rain for seed '3' so runoff transport is non-zero.
    let current = loaded;
    for (let day = 60; day <= 90; day += 1) {
      current = advanceAquacultureNight(
        current,
        at(current, day, 'night'),
        '3',
      );
    }
    const pond = current.extendedSystems?.aquaculture?.ponds.find(
      (entry) => entry.id === pondId,
    );
    expect(pond?.contaminationPct ?? 0).toBeGreaterThan(0);
  });

  test('EN-F04: harvest residue is published and digested once per pond-year', () => {
    const { state, pondId } = builtAndStocked(60, 100);
    const grown = growOut(state, pondId, 120);
    const { harvested } = harvestAndSell(grown, pondId, 180);
    const after = harvested.state;
    const status = fishPondStatus(firstPond(after), at(after, 180, 'morning'));
    expect(status.residueLb).toBeGreaterThan(0);
    expect(status.residueDisposalCents).toBeGreaterThan(0);
    const observation = buildObservation(after);
    expect(observation.ponds?.[0]?.residueLb ?? 0).toBeGreaterThan(0);

    const cashBefore = after.finance.cashCents;
    const digested = digestFishPondResidue(
      after,
      pondId,
      at(after, 181, 'morning'),
    );
    if (!digested.ok) throw new Error(digested.code);
    expect(firstPond(digested.state).residueLb).toBe(0);
    expect(digested.costCents ?? 0).toBeGreaterThan(0);
    expect(digested.state.finance.cashCents).toBe(
      cashBefore - (digested.costCents ?? 0),
    );
    const postingCount = digested.state.ledger.postings.length;
    expect(
      digestFishPondResidue(
        digested.state,
        pondId,
        at(digested.state, 181, 'afternoon'),
      ),
    ).toMatchObject({ ok: false, code: 'ALREADY_APPLIED' });
    expect(
      digestFishPondResidue(
        digested.state,
        pondId,
        at(digested.state, 181, 'afternoon'),
      ),
    ).toMatchObject({ ok: false });
    expect(digested.state.ledger.postings.length).toBe(postingCount);

    const unharvested = builtAndStocked(60, 100);
    expect(
      digestFishPondResidue(
        unharvested.state,
        unharvested.pondId,
        at(unharvested.state, 61, 'morning'),
      ),
    ).toMatchObject({ ok: false, code: 'NO_RESIDUE' });
  });

  test('EN-F05: a stocked pond cannot be sold as a structure, an empty pond can', async () => {
    const run = await createRun({ seed: 'en-f05-unsold-pond' });
    const session = createSession(run);
    const { state, pondId } = builtAndStocked(60, 100);
    session.run = { ...session.run, state };
    const refused = await invokeTool(session, 'sell_structure', {
      structureId: pondId,
    });
    expect(refused.code).toBe('PRECONDITION_FAILED');
    expect(refused.data).toMatchObject({ enablingTool: 'harvest_fish_pond' });

    const harvested = harvestAndSell(growOut(state, pondId, 120), pondId, 180);
    session.run = { ...session.run, state: harvested.harvested.state };
    const sold = await invokeTool(session, 'sell_structure', {
      structureId: pondId,
    });
    expect(sold.code).toBe('OK');
  });

  test('EN-F06: sell_fish skips a blocked lot and unsound fish can be disposed', () => {
    const base = ownedRich(60);
    const mixed: FarmState = {
      ...base,
      inventory: [
        {
          id: 'FISH-CLEAN',
          productId: 'fish',
          quantity: 10,
          unit: 'lb',
          valueCents: 5_500,
          grade: 'A',
        },
        {
          id: 'FISH-BAD',
          productId: 'fish',
          quantity: 5,
          unit: 'lb',
          valueCents: 2_125,
          grade: 'unsound',
        },
      ],
    };
    const clean = sellFish(mixed, 10, at(base, 60, 'morning'));
    if (!clean.ok) throw new Error(clean.code);
    expect(clean.state.inventory.some((lot) => lot.id === 'FISH-BAD')).toBe(
      true,
    );
    const blocked = sellFish(clean.state, 5, at(base, 60, 'morning'));
    expect(blocked).toMatchObject({ ok: false, code: 'UNSOUND_LOT' });
    expect((blocked as { enablingTool?: string }).enablingTool).toBe(
      'dispose_unsound_fish_lot',
    );

    const disposed = disposeUnsoundFishLot(
      clean.state,
      'FISH-BAD',
      at(base, 60, 'morning'),
    );
    if (!disposed.ok) throw new Error(disposed.code);
    expect(disposed.state.inventory.some((lot) => lot.id === 'FISH-BAD')).toBe(
      false,
    );
    expect(
      disposeUnsoundFishLot(
        disposed.state,
        'FISH-BAD',
        at(base, 60, 'morning'),
      ),
    ).toMatchObject({ ok: false, code: 'UNKNOWN_LOT' });
    expect(
      disposeUnsoundFishLot(mixed, 'FISH-CLEAN', at(base, 60, 'morning')),
    ).toMatchObject({ ok: false, code: 'VALIDATION_ERROR' });
  });

  test('EN-F07: a named pond disease episode must be treated to clear', () => {
    const { state, pondId } = builtAndStocked(60, 100);
    const infected: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        aquaculture: {
          ...state.extendedSystems?.aquaculture,
          ponds: (state.extendedSystems?.aquaculture?.ponds ?? []).map(
            (pond) =>
              pond.id === pondId
                ? {
                    ...pond,
                    diseaseName: 'columnaris' as const,
                    diseaseSeverityPct: 80,
                    diseaseDaysRemaining: 10,
                    diseaseTreatmentDaysRemaining: 0,
                  }
                : pond,
          ),
        },
      },
    };
    let untreated = infected;
    for (let offset = 0; offset < 4; offset += 1) {
      untreated = advanceAquacultureNight(
        untreated,
        at(untreated, 61 + offset, 'night'),
        '3',
      );
    }
    const stillSick = firstPond(untreated);
    expect(stillSick.diseaseName).toBe('columnaris');
    expect(stillSick.diseaseSeverityPct ?? 0).toBeGreaterThanOrEqual(80);
    expect(
      fishPondStatus(stillSick, at(untreated, 64, 'morning')),
    ).toMatchObject({ diseaseName: 'columnaris' });

    const withWorker: FarmState = {
      ...untreated,
      labour: {
        ...untreated.labour!,
        workers: [
          {
            id: 'W-pond-test',
            role: 'farmhand',
            skill: 5,
            hourlyWageCents: 2_000,
            shiftHours: 8,
            fatigue: 0,
            payAccruedCents: 0,
            employed: true,
          },
        ],
      },
    };
    const treated = treatFishPond(
      withWorker,
      pondId,
      at(withWorker, 65, 'morning'),
    );
    if (!treated.ok) throw new Error(treated.code);
    let current = treated.state;
    for (let offset = 0; offset < 3; offset += 1) {
      current = advanceAquacultureNight(
        current,
        at(current, 65 + offset, 'night'),
        '3',
      );
    }
    expect(firstPond(current).diseaseName).toBeUndefined();
  });

  test('EN-F08: pond status publishes per-pond economics and payback', () => {
    const { state } = builtAndStocked(60, 500);
    const economics = fishPondEconomics(firstPond(state));
    expect(economics.capitalCents).toBeGreaterThan(0);
    expect(economics.expectedSurvivalPct).toBeGreaterThan(40);
    expect(economics.expectedSurvivalPct).toBeLessThan(100);
    expect(economics.operatingMarginCents).toBeGreaterThan(0);
    expect(economics.estimatedPaybackYears ?? 0).toBeGreaterThan(1);
    const statusTool = findTool('get_fish_pond_status');
    const status = statusTool?.invoke(state, {});
    const pond = (status?.data as { ponds?: { pondEconomics?: unknown }[] })
      ?.ponds?.[0];
    expect(pond?.pondEconomics).toMatchObject({
      capitalCents: economics.capitalCents,
      operatingMarginCents: economics.operatingMarginCents,
    });
  });

  test('EN-F09: pond care records a care ledger and reserves daily capacity', () => {
    const { state, pondId } = builtAndStocked(60, 100);
    const cared = careForFishPond(state, pondId, at(state, 61, 'morning'));
    if (!cared.ok) throw new Error(cared.code);
    const pond = firstPond(cared.state);
    expect(pond.careTasks?.length).toBe(1);
    expect(pond.careTasks?.[0]?.task).toBe('pond');

    const booked = Array.from({ length: 12 }, () => ({
      task: 'pond' as const,
      yearIndex: state.clock.yearIndex,
      day: 62,
      phase: 'morning' as const,
    }));
    const exhausted: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        aquaculture: {
          ...state.extendedSystems?.aquaculture,
          ponds: [{ ...firstPond(state), lastCareDay: 1, careTasks: booked }],
        },
      },
    };
    expect(
      careForFishPond(exhausted, pondId, at(exhausted, 62, 'morning')),
    ).toMatchObject({ ok: false, code: 'WORKER_UNAVAILABLE' });
  });

  test('EN-F10: manage_fish_pond schema is closed and honours points', () => {
    const schema = exportToolSchemas().find(
      (tool) => tool.name === 'manage_fish_pond',
    )?.inputSchema as { properties?: Record<string, unknown> } | undefined;
    const properties = schema?.properties ?? {};
    expect(properties['points']).toBeDefined();
    expect(properties['waterCheckPassed']).toBeUndefined();
    expect(properties['mortalityRate']).toBeUndefined();
    expect(properties['buffer']).toBeUndefined();
    expect(properties['conditions']).toBeUndefined();

    const { state, pondId } = builtAndStocked(60, 100);
    const worn: FarmState = {
      ...state,
      structures: state.structures.map((structure) =>
        structure.id === pondId
          ? applyStructureConditionWrite(structure, 90)
          : structure,
      ),
    };
    const tool = findTool('manage_fish_pond');
    const repaired = tool?.invoke(worn, {
      action: 'repair',
      pondId,
      points: 3,
    });
    expect(repaired?.code).toBe('OK');
    expect(repaired?.data).toMatchObject({ restored: 3 });
  });

  test('EN-F11: pond status and observation publish delivered water and shortage', () => {
    const { state } = builtAndStocked(60, 500);
    const starved: FarmState = {
      ...state,
      water: {
        ...state.water,
        wells: [{ id: 'WELL-LOW', capacityLpm: 0.1, condition: 50 }],
      },
    };
    const night = advanceAquacultureNight(
      starved,
      at(starved, 105, 'night'),
      '1',
    );
    const pond = firstPond(night);
    const status = fishPondStatus(pond, at(night, 105, 'morning'));
    expect(status.waterShortagePct).toBeGreaterThan(0);
    expect(status.waterDeliveredLToday).toBeLessThan(status.waterLToday);
    const observation = buildObservation(night);
    expect(observation.ponds?.[0]?.waterShortagePct ?? 0).toBeGreaterThan(0);
    expect(observation.ponds?.[0]?.waterDeliveredLToday ?? 0).toBeLessThan(
      observation.ponds?.[0]?.waterLToday ?? 0,
    );
  });

  test('EN-F13: season-chain symbols resolve from animal-enterprises', () => {
    expect(AQUACULTURE_SEASON_CHAIN.seasonStartDay).toBe(POND_SEASON_START_DAY);
    expect(POND_SEASON_START_DAY).toBe(60);
    expect(POND_SEASON_END_DAY).toBe(330);
  });

  test('EN-F14: holding a mature pond past day 120 charges maintenance feed', () => {
    const { state, pondId } = builtAndStocked(60, 100);
    const grown = growOut(state, pondId, 120);
    expect(
      grown.ledger.postings.some((posting) =>
        posting.memo.includes('maintenance feed'),
      ),
    ).toBe(false);
    const held = advanceAquacultureNight(grown, at(grown, 181, 'night'), '3');
    expect(
      held.ledger.postings.some((posting) =>
        posting.memo.includes('maintenance feed'),
      ),
    ).toBe(true);
  });

  test('EN-F15: an acute oxygen collapse triggers a mass-mortality night', () => {
    const { state, pondId } = builtAndStocked(60, 500);
    const starved: FarmState = {
      ...state,
      water: {
        ...state.water,
        wells: [{ id: 'WELL-LOW', capacityLpm: 0.01, condition: 50 }],
      },
      extendedSystems: {
        ...state.extendedSystems,
        aquaculture: {
          ...state.extendedSystems?.aquaculture,
          ponds: (state.extendedSystems?.aquaculture?.ponds ?? []).map(
            (pond) =>
              pond.id === pondId
                ? {
                    ...pond,
                    oxygenPct: 10,
                    lastAerateYearIndex: state.clock.yearIndex,
                    lastAerateDay: 60,
                  }
                : pond,
          ),
        },
      },
    };
    const collapsed = advanceAquacultureNight(
      starved,
      at(starved, 60, 'night'),
      '1',
    );
    const pond = firstPond(collapsed);
    expect(pond.worstNightDeaths ?? 0).toBeGreaterThan(0);
    expect(
      collapsed.notices.some((notice) =>
        notice.message.includes('mass mortality'),
      ),
    ).toBe(true);
  });

  test('EN-F16: pond ids stay unique across sell and rebuild', () => {
    const { state, pondId } = builtAndStocked(60, 500);
    const field = state.fields[0]!;
    const sold: FarmState = {
      ...state,
      structures: state.structures.filter(
        (structure) => structure.id !== pondId,
      ),
      extendedSystems: {
        ...state.extendedSystems,
        aquaculture: {
          ...state.extendedSystems?.aquaculture,
          ponds: (state.extendedSystems?.aquaculture?.ponds ?? []).filter(
            (pond) => pond.id !== pondId,
          ),
        },
      },
    };
    const rebuilt = buildFishPond(
      sold,
      field.id,
      field.acres,
      at(sold, 61, 'morning'),
    );
    if (!rebuilt.ok) throw new Error(rebuilt.code);
    expect(rebuilt.pondId).not.toBe(pondId);
  });

  test('EN-F17: pond care reads the published CARE_TASK_SPECS.pond authority', () => {
    const { state, pondId } = builtAndStocked(60, 100);
    const lowHealth: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        aquaculture: {
          ...state.extendedSystems?.aquaculture,
          ponds: (state.extendedSystems?.aquaculture?.ponds ?? []).map(
            (pond) => (pond.id === pondId ? { ...pond, healthPct: 50 } : pond),
          ),
        },
      },
    };
    const cared = careForFishPond(
      lowHealth,
      pondId,
      at(lowHealth, 61, 'morning'),
    );
    if (!cared.ok) throw new Error(cared.code);
    const spec = CARE_TASK_SPECS.pond;
    expect(firstPond(cared.state).healthPct).toBe(50 + spec.healthDelta);
    expect(lowHealth.finance.cashCents - cared.state.finance.cashCents).toBe(
      spec.costCents,
    );
  });

  test('EN-F18: season-bound tools are hidden off-season and empty calls fail validation', async () => {
    const { state } = builtAndStocked(60, 100);
    const offSeason: FarmState = {
      ...state,
      clock: at(state, 59, 'morning'),
    };
    const offNames = availableToolsForState(offSeason, 'morning').map(
      (tool) => tool.name,
    );
    expect(offNames).not.toContain('stock_fish_pond');
    expect(offNames).not.toContain('harvest_fish_pond');
    const onNames = availableToolsForState(
      { ...state, clock: at(state, 60, 'morning') },
      'morning',
    ).map((tool) => tool.name);
    expect(onNames).toContain('stock_fish_pond');
    expect(onNames).toContain('harvest_fish_pond');

    const opening = ownedRich(59);
    const built = buildFishPond(
      opening,
      opening.fields[0]!.id,
      opening.fields[0]!.acres,
      at(opening, 59, 'morning'),
    );
    if (!built.ok) throw new Error(built.code);
    expect(
      stockFishPond(
        built.state,
        built.pondId ?? '',
        10,
        at(built.state, 59, 'morning'),
      ),
    ).toMatchObject({ ok: false, code: 'OUT_OF_SEASON' });

    const run = await createRun({ seed: 'en-f18-empty-fish' });
    const session = createSession(run);
    session.run = { ...session.run, state };
    const emptyStock = await invokeTool(session, 'stock_fish_pond', {});
    expect(emptyStock.code).toBe('VALIDATION_ERROR');
    const emptyHarvest = await invokeTool(session, 'harvest_fish_pond', {});
    expect(emptyHarvest.code).toBe('VALIDATION_ERROR');
  });
});
