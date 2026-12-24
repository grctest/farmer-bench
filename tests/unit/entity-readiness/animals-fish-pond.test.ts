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
  advanceAquacultureNight,
  buildFishPond,
  careForFishPond,
  createFishHarvestWorkOrder,
  FISH_CENTS_PER_LB,
  FISH_GRADE_MULTIPLIER,
  FISH_GRADE_MULTIPLIERS,
  FISH_GROWTH_DAYS,
  FISH_LB_PER_FINGERLING,
  fishPondStatus,
  fishProvisionalPrice,
  harvestFishPond,
  MAX_FINGERLINGS_PER_ACRE,
  POND_CARE_COST_CENTS,
  POND_MORTALITY_DISPOSAL_CENTS_PER_FISH,
  POND_RESIDUE_LB_PER_FISH,
  POND_WATER_L_PER_ACRE_DAY,
  repairFishPond,
  sellFish,
  stockFishPond,
} from '../../../src/farmbench/engine/animal-enterprises.ts';
import { CARE_TASK_SPECS } from '../../../src/farmbench/engine/care.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import { structureResaleValueAtCondition } from '../../../src/farmbench/engine/machinery.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { toolStatusForCode } from '../../../src/farmbench/tools/registry-types.ts';
import { isKnownToolCode } from '../../../src/farmbench/tools/tool-codes.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  computeDetailedNav,
  pondStructureConditionCents,
} from '../../../src/farmbench/engine/scoring.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { fallbackArgKeysFor } from '../../../src/farmbench/tools/input-schema-fallbacks.ts';
import { aquacultureForField } from '../../../src/farmbench/tools/registry/w3-read-tools.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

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
    clock: { ...base.clock, day, phase: 'morning' },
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
  return { ...state.clock, day, phase };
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
  const built = buildFishPond(state, fieldId, 1, at(state, day, 'morning'));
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
    if (!cared.ok) throw new Error(`careForFishPond: ${cared.code}`);
    current = advanceAquacultureNight(
      cared.state,
      at(cared.state, day, 'night'),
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
    const { state, pondId } = builtAndStocked(60);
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
    const { state, pondId } = builtAndStocked(60);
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
      state,
      at(state, dryDay, 'night'),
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
    expect(basePond?.waterDeliveredLToday).toBe(POND_WATER_L_PER_ACRE_DAY);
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
    expect(planGrown.finance.cashCents).toBe(underGrown.finance.cashCents);
  });

  test('FP-06: the season gate refuses starts outside 60..330 and admits in-window actions', () => {
    const early = ownedRich(59);
    const earlyBuilt = buildFishPond(
      early,
      early.fields[0]?.id ?? '',
      1,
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
      at(oneAcre.state, 60, 'morning'),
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
                fingerlings: Math.floor(MAX_FINGERLINGS_PER_ACRE) + 1,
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
    const wornStructure = worn.structures.find(
      (entry) => entry.id === pondId,
    );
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
    await call(
      'stock_fish_pond',
      { pondId: 'POND-MISSING', fingerlings: 10 },
    );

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
});
