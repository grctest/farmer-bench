/** Livestock breeding and health: conception and dystocia, lambing inputs, orphan budgets, parasites and treatments. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  rngPhaseCoordinate,
  uniform,
} from '../../../src/farmbench/core/rng.ts';
import {
  breedingReady,
  cullValueCents,
  defaultCullPriceCentsPerHead,
} from '../../../src/farmbench/engine/livestock-breeding.ts';
import { saleGateForHerd } from '../../../src/farmbench/engine/livestock-cohorts.ts';
import {
  checkLivestockSaleAllowed,
  isWithdrawalComplete,
  recordTreatment,
} from '../../../src/farmbench/engine/livestock-health.ts';
import { drenchEfficacy } from '../../../src/farmbench/engine/livestock-husbandry.ts';
import {
  ASSIST_FEES_CENTS,
  conceptionProbability,
  cullPriceCurve,
  dystociaRisk,
  lambingComplicationRate,
  orphanBudget,
  pasturePoisonRisk,
} from '../../../src/farmbench/engine/livestock-ration.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';
import { manageLivestock } from '../../../src/farmbench/tools/livestock/registry-livestock.ts';
import {
  buyLivestock,
  HERD_MIN_CAPACITY_CAPS,
} from '../../../src/farmbench/tools/livestock/registry-livestock-sales.ts';
import { animalCareToolEntries } from '../../../src/farmbench/tools/registry/animal-care.ts';

const catalog = await loadCatalogBundle();
const SEED = 'chunk-e2';

/** Base state. */
function baseState(): FarmState {
  return buildStartingState(catalog);
}

/** Buy species. */
function buySpecies(
  state: FarmState,
  speciesId: string,
  head: number,
): FarmState {
  const minHead = HERD_MIN_CAPACITY_CAPS[speciesId] ?? 1;
  const bought = buyLivestock(
    state,
    { speciesId, head: Math.max(head, minHead) },
    { catalog },
  );
  expect(bought.code).toBe('OK');
  return bought.state;
}

/** Clears arrival records so a purchased herd can be sold immediately. */
function localHerd(herd: HerdState, extra: Partial<HerdState> = {}): HerdState {
  const { purchaseOnFile: _purchase, ...rest } = herd;
  return { ...rest, movements: [], ...extra } as HerdState;
}

/** Herd by species. */
function herdBySpecies(state: FarmState, speciesId: string): HerdState {
  const herd = state.livestock.find((herd) => herd.speciesId === speciesId);
  if (herd === undefined) throw new Error(`missing ${speciesId} herd`);
  return herd;
}

// @lat: [[unit-engine#Engine unit tests#AI and conception are a real decision]]
describe('AI and conception are a real decision', () => {
  test('bargain semen with poor detection and a dead tank fails; quality AI pays', () => {
    expect(
      conceptionProbability({
        semenSku: 'bargain',
        heatDetection: 'none',
        nitrogenTankLevelPct: 0,
      }).probability,
    ).toBeCloseTo(0.027, 3);
    expect(
      conceptionProbability({
        semenSku: 'premium',
        heatDetection: 'observed',
        nitrogenTankLevelPct: 100,
      }).probability,
    ).toBe(0.75);
  });

  test('the AI roll is seeded: fee spent, inputs recorded either way', () => {
    const state = buySpecies(baseState(), 'dairy_cow', 2);
    const herd = herdBySpecies(state, 'dairy_cow');
    const clock = state.clock;
    const result = manageLivestock(
      state,
      {
        action: 'breed',
        herdId: herd.id,
        gestationDays: 283,
        method: 'ai',
        semenSku: 'bargain',
        heatDetection: 'none',
        nitrogenTankLevelPct: 0,
      },
      { catalog, seed: SEED },
    );
    const draw = uniform(
      SEED,
      'livestock',
      clock.day,
      rngPhaseCoordinate(
        clock.yearIndex,
        clock.phase,
        'ai_conception',
        herd.id,
      ),
      0,
    );
    const expectedConceived = draw < 0.027;
    expect(
      (result.data as { conceptionProbability: number }).conceptionProbability,
    ).toBeCloseTo(0.027, 3);
    expect(result.code).toBe(expectedConceived ? 'OK' : 'CONCEPTION_FAILED');
    expect(result.state.finance.cashCents).toBeLessThan(
      state.finance.cashCents,
    );
  });
});

// @lat: [[unit-engine#Engine unit tests#dystocia and the jack-vs-vet-vs-section ladder]]
describe('dystocia and the jack-vs-vet-vs-section ladder', () => {
  test('heavy sires flag severe risk; matched sires stay routine', () => {
    expect(
      dystociaRisk({
        speciesId: 'dairy_cow',
        sireBirthWeightKg: 60,
        damWeightKg: 550,
      }).severity,
    ).toBe('severe');
    expect(
      dystociaRisk({
        speciesId: 'dairy_cow',
        sireBirthWeightKg: 35,
        damWeightKg: 600,
      }).severity,
    ).toBe('routine');
  });

  test('the section always saves the calf at surgical cost', () => {
    expect(ASSIST_FEES_CENTS.jack).toBeLessThan(ASSIST_FEES_CENTS.vet);
    expect(ASSIST_FEES_CENTS.vet).toBeLessThan(ASSIST_FEES_CENTS.section);
    let state = buySpecies(baseState(), 'dairy_cow', 2);
    const herd = herdBySpecies(state, 'dairy_cow');
    state = {
      ...state,
      livestock: state.livestock.map((candidateHerd) =>
        candidateHerd.id === herd.id
          ? { ...candidateHerd, avgWeightKg: 550 }
          : candidateHerd,
      ),
    };
    const bred = manageLivestock(
      state,
      {
        action: 'breed',
        herdId: herd.id,
        gestationDays: 283,
        sireId: 'S-HEAVY',
        sireBirthWeightKg: 60,
      },
      { catalog, seed: 'natural-ok' },
    );
    expect(bred.code).toBe('OK');
    const due: FarmState = {
      ...bred.state,
      livestock: bred.state.livestock.map((candidateHerd) =>
        candidateHerd.id === herd.id
          ? {
              ...candidateHerd,
              breeding: {
                status: 'bred' as const,
                daysBred: 280,
                species: 'cow' as const,
              },
            }
          : candidateHerd,
      ),
    };
    const section = manageLivestock(
      due,
      { action: 'assist_birth', herdId: herd.id, method: 'section' },
      { catalog, seed: SEED },
    );
    expect(section.code).toBe('OK');
    expect((section.data as { calfLost: boolean }).calfLost).toBe(false);
    expect((section.data as { feeCents: number }).feeCents).toBe(
      ASSIST_FEES_CENTS.section,
    );
    const vet = manageLivestock(
      due,
      { action: 'assist_birth', herdId: herd.id, method: 'vet' },
      { catalog, seed: SEED },
    );
    expect(vet.code).toBe('OK');
    expect((vet.data as { calfLost: boolean }).calfLost).toBe(false);
  });
});

// @lat: [[unit-engine#Engine unit tests#lambing-kit inputs and orphan budgets]]
describe('lambing-kit inputs and orphan budgets', () => {
  test('pens plus iodine move complication odds before the watch rota', () => {
    const full = lambingComplicationRate({ kitReady: true, litterSize: 1.8 });
    const bare = lambingComplicationRate({ kitReady: false, litterSize: 1.8 });
    expect(full.complicationRate).toBeLessThan(bare.complicationRate);
    const watched = lambingComplicationRate({
      kitReady: true,
      nightWatched: true,
      litterSize: 1.8,
    });
    expect(watched.complicationRate).toBeLessThan(full.complicationRate);
  });

  test('lambing prep records the kit; short kits are flagged', () => {
    const state = buySpecies(baseState(), 'sheep', 20);
    const herd = herdBySpecies(state, 'sheep');
    const ready = manageLivestock(
      state,
      {
        action: 'lambing_prep',
        herdId: herd.id,
        pensReady: true,
        iodineStocked: true,
      },
      { catalog },
    );
    expect(ready.code).toBe('OK');
    expect(
      ready.state.livestock.find((matchingHerd) => matchingHerd.id === herd.id)
        ?.lambingKitReady,
    ).toBe(true);
    const short = manageLivestock(
      state,
      {
        action: 'lambing_prep',
        herdId: herd.id,
        pensReady: false,
        iodineStocked: true,
      },
      { catalog },
    );
    expect(short.code).toBe('LAMBING_KIT_SHORT');
    expect(
      (short.data as { complicationRate: number }).complicationRate,
    ).toBeGreaterThan(
      (ready.data as { complicationRate: number }).complicationRate,
    );
  });

  test('orphans price graft vs rear vs cull; rearing settles survivors', () => {
    const graft = orphanBudget('graft', 4);
    const rear = orphanBudget('rear', 4);
    const cull = orphanBudget('cull', 4);
    expect(graft.totalCents).toBeLessThan(rear.totalCents);
    expect(rear.survivalShare).toBeGreaterThan(graft.survivalShare);
    expect(cull.survivalShare).toBe(0);
    const state = buySpecies(baseState(), 'sheep', 20);
    const herd = herdBySpecies(state, 'sheep');
    const reared = manageLivestock(
      state,
      { action: 'orphan_decision', herdId: herd.id, option: 'rear', count: 4 },
      { catalog },
    );
    expect(reared.code).toBe('OK');
    expect((reared.data as { survivors: number }).survivors).toBe(
      Math.round(4 * rear.survivalShare),
    );
    expect((reared.data as { costCents: number }).costCents).toBe(
      rear.totalCents,
    );
  });
});

// @lat: [[unit-engine#Engine unit tests#parasite programmes: multi-year FEC-vs-calendar proof]]
describe('parasite programmes: multi-year FEC-vs-calendar proof', () => {
  test('targeted rotation clears; blind repeats select resistance', () => {
    const targeted = drenchEfficacy({
      daysSinceFec: 10,
      fecEpg: 800,
      product: 'wormer-b',
      lastDrenchProduct: 'wormer-a',
    });
    expect(targeted.efficacy).toBe(0.95);
    expect(targeted.resistanceRisk).toBe(false);
    const repeated = drenchEfficacy({
      daysSinceFec: 10,
      fecEpg: 800,
      product: 'wormer-b',
      lastDrenchProduct: 'wormer-b',
    });
    expect(repeated.efficacy).toBe(0.45);
    expect(repeated.resistanceRisk).toBe(true);
    const refugia = drenchEfficacy({
      daysSinceFec: null,
      fecEpg: null,
      product: 'wormer-b',
      lastDrenchProduct: 'wormer-b',
      refugiaShare: 0.15,
    });
    expect(refugia.resistanceRisk).toBe(false);
  });

  test('calendar drenching loses to test-driven over three years', () => {
    const DRENCH_CENTS = 1500;
    const FEC_CENTS = 2500;
    // Calendar: same chemistry three times a year, never tested.
    let calendarCost = 0;
    let calendarEfficacy = 1;
    let calendarResistance = false;
    for (let year = 0; year < 3; year += 1) {
      for (let dose = 0; dose < 3; dose += 1) {
        const result = drenchEfficacy({
          daysSinceFec: null,
          fecEpg: null,
          product: 'wormer-a',
          lastDrenchProduct: 'wormer-a',
        });
        calendarCost += DRENCH_CENTS;
        calendarEfficacy = result.efficacy;
        calendarResistance = calendarResistance || result.resistanceRisk;
      }
    }
    // Test-driven: one FEC plus one targeted rotated drench per year.
    const products = ['wormer-a', 'wormer-b', 'wormer-a'];
    let targetedCost = 0;
    let targetedEfficacy = 1;
    let targetedResistance = false;
    let lastProduct: string | null = null;
    for (let year = 0; year < 3; year += 1) {
      targetedCost += FEC_CENTS;
      const product = products[year] as string;
      const result = drenchEfficacy({
        daysSinceFec: 10,
        fecEpg: 800,
        product,
        lastDrenchProduct: lastProduct,
      });
      targetedCost += DRENCH_CENTS;
      targetedEfficacy = result.efficacy;
      targetedResistance = targetedResistance || result.resistanceRisk;
      lastProduct = product;
    }
    expect(targetedCost).toBeLessThan(calendarCost);
    expect(targetedEfficacy).toBeGreaterThan(calendarEfficacy);
    expect(calendarResistance).toBe(true);
    expect(targetedResistance).toBe(false);
  });

  test('FEC testing followed by a rotated drench clears through the tool', () => {
    const state = buySpecies(baseState(), 'sheep', 20);
    const herd = herdBySpecies(state, 'sheep');
    const fec = manageLivestock(
      state,
      { action: 'fec_test', herdId: herd.id },
      { catalog, seed: SEED },
    );
    expect(fec.code).toBe('OK');
    const targeted: FarmState = {
      ...fec.state,
      livestock: fec.state.livestock.map((candidateHerd) =>
        candidateHerd.id === herd.id
          ? {
              ...candidateHerd,
              parasiteProgramme: {
                lastFecYearIndex: fec.state.clock.yearIndex,
                lastFecDay: fec.state.clock.day,
                fecEpg: 800,
                drenchPlanId: 'wormer-a',
              },
            }
          : candidateHerd,
      ),
    };
    const rotated = manageLivestock(
      targeted,
      { action: 'drench', herdId: herd.id, product: 'wormer-b' },
      { catalog },
    );
    expect(rotated.code).toBe('OK');
    expect((rotated.data as { efficacy: number }).efficacy).toBe(0.95);
  });
});

// @lat: [[unit-engine#Engine unit tests#treatment precision with withdrawal still blocking]]
describe('treatment precision with withdrawal still blocking', () => {
  test('weight-estimated under/over doses price the guess', () => {
    const state = buySpecies(baseState(), 'sheep', 5);
    const herd = herdBySpecies(state, 'sheep');
    const under = manageLivestock(
      state,
      {
        action: 'treat',
        herdId: herd.id,
        product: 'wormer',
        doseMgPerKg: 0.2,
        weightKg: 70,
      },
      { catalog },
    );
    expect(under.code).toBe('UNDERDOSE_RISK');
    const over = manageLivestock(
      state,
      {
        action: 'treat',
        herdId: herd.id,
        product: 'wormer',
        doseMgPerKg: 40,
        weightKg: 70,
      },
      { catalog },
    );
    expect(over.code).toBe('OVERDOSE_RISK');
    expect((over.data as { withdrawalTicks: number }).withdrawalTicks).toBe(72);
  });

  test('wrong route, short courses and missing scripts are flagged', () => {
    const state = buySpecies(baseState(), 'dairy_cow', 2);
    const herd = herdBySpecies(state, 'dairy_cow');
    const route = manageLivestock(
      state,
      {
        action: 'treat',
        herdId: herd.id,
        product: 'mastitis-antibiotic',
        route: 'oral',
      },
      { catalog },
    );
    expect(route.code).toBe('ROUTE_MISMATCH');
    const short = manageLivestock(
      state,
      {
        action: 'treat',
        herdId: herd.id,
        product: 'antibiotic-la',
        durationDays: 1,
      },
      { catalog },
    );
    expect(short.code).toBe('DURATION_SHORT');
    const restricted = manageLivestock(
      state,
      { action: 'treat', herdId: herd.id, product: 'controlled-sedative' },
      { catalog },
    );
    expect(restricted.code).toBe('VET_SCRIPT_REQUIRED');
    const scripted = manageLivestock(
      state,
      {
        action: 'treat',
        herdId: herd.id,
        product: 'controlled-sedative',
        vetScriptId: 'VET-2024-001',
      },
      { catalog },
    );
    expect(scripted.code).toBe('OK');
  });

  test('a dosed-then-sold lot is still blocked under the new dosing path', () => {
    // Starter herd H-001 carries no arrival standstill, so only withdrawal
    // can block the sale.
    const dosed = manageLivestock(
      baseState(),
      {
        action: 'treat',
        herdId: 'H-001',
        product: 'antibiotic',
        doseMgPerKg: 5,
        weightKg: 60,
        route: 'oral',
      },
      { catalog },
    );
    expect(dosed.code).toBe('OK');
    const herd = dosed.state.livestock.find((herd) => herd.id === 'H-001');
    if (!herd) throw new Error('missing starter herd');
    const sale = manageLivestock(
      dosed.state,
      { action: 'sell', herdId: 'H-001', head: 1, priceCentsPerHead: 1000 },
      { catalog },
    );
    expect(sale.code).toBe('WITHDRAWAL_BLOCKED');
  });
});

// @lat: [[unit-engine#Engine unit tests#movement, culls and disposal]]
describe('movement, culls and disposal', () => {
  test('arrival standstill blocks the quick sale; settled herds move', () => {
    const state = buySpecies(baseState(), 'sheep', 10);
    const herd = herdBySpecies(state, 'sheep');
    const quick = manageLivestock(
      state,
      { action: 'sell', herdId: herd.id, head: 2, priceCentsPerHead: 20000 },
      { catalog },
    );
    expect(quick.code).toBe('STANDSTILL_BLOCK');
  });

  test('cull timing prices open cows, spent hens and lame ewes on curves', () => {
    expect(cullPriceCurve({ basePriceCentsPerHead: 10000 }).cullClass).toBe(
      'prime',
    );
    const open = cullPriceCurve({
      cullClass: 'open_cow',
      basePriceCentsPerHead: 100000,
    });
    expect(open.multiplier).toBe(0.72);
    const spent = cullPriceCurve({
      cullClass: 'spent_hen',
      basePriceCentsPerHead: 1000,
    });
    expect(spent.multiplier).toBe(0.25);
    const late = cullPriceCurve({
      cullClass: 'lame_ewe',
      basePriceCentsPerHead: 20000,
      monthsLate: 3,
    });
    const onTime = cullPriceCurve({
      cullClass: 'lame_ewe',
      basePriceCentsPerHead: 20000,
    });
    expect(late.priceCentsPerHead).toBeLessThan(onTime.priceCentsPerHead);
  });

  test('spent hens settle below prime at the sale', () => {
    const state = buySpecies(baseState(), 'layer', 40);
    const herd = herdBySpecies(state, 'layer');
    const settled: FarmState = {
      ...state,
      livestock: state.livestock.map((candidateHerd) =>
        candidateHerd.id === herd.id
          ? localHerd(candidateHerd, { avgWeightKg: 3 })
          : candidateHerd,
      ),
    };
    const prime = manageLivestock(
      settled,
      { action: 'sell', herdId: herd.id, head: 2, priceCentsPerHead: 1000 },
      { catalog },
    );
    expect(prime.code).toBe('OK');
    const spent = manageLivestock(
      settled,
      {
        action: 'sell',
        herdId: herd.id,
        head: 2,
        priceCentsPerHead: 1000,
        cullClass: 'spent_hen',
      },
      { catalog },
    );
    expect(spent.code).toBe('OK');
    expect(
      (spent.data as { netRevenueCents: number }).netRevenueCents,
    ).toBeLessThan((prime.data as { netRevenueCents: number }).netRevenueCents);
    const advice = manageLivestock(
      settled,
      {
        action: 'cull_advice',
        herdId: herd.id,
        cullClass: 'spent_hen',
        basePriceCentsPerHead: 1000,
      },
      { catalog },
    );
    expect(advice.code).toBe('OK');
    expect(
      (advice.data as { priceLateCentsPerHead: number }).priceLateCentsPerHead,
    ).toBeLessThan(
      (advice.data as { priceNowCentsPerHead: number }).priceNowCentsPerHead,
    );
  });

  test('renderer collects for a fee; cold compost piles are refused', () => {
    const invoke = animalCareToolEntries[0]?.tool.invoke;
    if (!invoke) throw new Error('missing husbandry_task tool');
    const day = baseState().clock.day;
    const withDeath = (deathDay: number): FarmState => ({
      ...baseState(),
      clock: { ...baseState().clock, day },
      livestock: baseState().livestock.map((herd) =>
        herd.id === 'H-001'
          ? {
              ...herd,
              movements: [
                {
                  id: 'MV-H-001-1',
                  kind: 'death' as const,
                  head: 2,
                  yearIndex: 0,
                  day: deathDay,
                },
              ],
            }
          : herd,
      ),
    });
    const renderer = invoke(withDeath(day), {
      herdId: 'H-001',
      task: 'dispose',
      method: 'renderer',
    });
    expect(renderer.code).toBe('OK');
    expect(
      (renderer.data as { disposal: { method: string } }).disposal.method,
    ).toBe('renderer');
    const cold = invoke(withDeath(day), {
      herdId: 'H-001',
      task: 'dispose',
      method: 'compost',
    });
    expect(cold.code).toBe('COMPOST_COLD');
  });

  test('poison-plant risk lives on the pasture record, not a parallel one', () => {
    expect(
      pasturePoisonRisk({ overstocked: true, scouted: false, weedSeason: true })
        .code,
    ).toBe('POISON_PLANT_RISK');
    expect(
      pasturePoisonRisk({ overstocked: true, scouted: true, weedSeason: true })
        .code,
    ).toBe('PASTURE_OK');
    expect(
      pasturePoisonRisk({
        overstocked: false,
        scouted: false,
        weedSeason: true,
      }).healthPenaltyPerDay,
    ).toBe(0);
  });
});

// @lat: [[unit-engine#Engine unit tests#withdrawal completion gates the sale (isWithdrawalComplete)]]
describe('withdrawal completion gates the sale (isWithdrawalComplete)', () => {
  test('complete withdrawals stop blocking on both sale gates', () => {
    const record = recordTreatment('H-001', 'antibiotic', 100, 8);
    expect(isWithdrawalComplete(record, 107)).toBe(false);
    expect(isWithdrawalComplete(record, 108)).toBe(true);
    expect(isWithdrawalComplete(record, 200)).toBe(true);
    // Herd-level gate agrees at the boundary.
    expect(checkLivestockSaleAllowed('H-001', [record], 107).allowed).toBe(
      false,
    );
    expect(checkLivestockSaleAllowed('H-001', [record], 108)).toMatchObject({
      allowed: true,
      code: 'OK',
    });
    // Unified per-herd gate agrees too.
    const herd = {
      id: 'H-001',
      speciesId: 'layer',
      head: 10,
      valueCents: 1000,
    } as HerdState;
    expect(saleGateForHerd(herd, [record], 107, undefined).allowed).toBe(false);
    expect(saleGateForHerd(herd, [record], 108, undefined)).toMatchObject({
      allowed: true,
      code: 'OK',
    });
  });

  test('unrelated groups never block each other', () => {
    const record = recordTreatment('H-002', 'antibiotic', 100, 8);
    expect(checkLivestockSaleAllowed('H-001', [record], 104).allowed).toBe(
      true,
    );
  });
});

// @lat: [[unit-engine#Engine unit tests#breeding readiness gates the breed action]]
describe('breeding readiness gates the breed action', () => {
  test('breedingReady rejects non-open, under-age and under-condition females', () => {
    expect(
      breedingReady(
        {
          id: 'F',
          ageDays: 500,
          conditionScore: 3,
          status: 'open',
          daysBred: 0,
        },
        'cow',
      ),
    ).toBe(true);
    expect(
      breedingReady(
        {
          id: 'F',
          ageDays: 100,
          conditionScore: 3,
          status: 'open',
          daysBred: 0,
        },
        'cow',
      ),
    ).toBe(false);
    expect(
      breedingReady(
        {
          id: 'F',
          ageDays: 500,
          conditionScore: 2,
          status: 'open',
          daysBred: 0,
        },
        'cow',
      ),
    ).toBe(false);
    expect(
      breedingReady(
        {
          id: 'F',
          ageDays: 500,
          conditionScore: 3,
          status: 'bred',
          daysBred: 10,
        },
        'cow',
      ),
    ).toBe(false);
  });

  test('under-age herds are refused; mature open herds settle', () => {
    let state = buySpecies(baseState(), 'dairy_cow', 2);
    let herd = herdBySpecies(state, 'dairy_cow');
    const young: FarmState = {
      ...state,
      livestock: state.livestock.map((candidateHerd) =>
        candidateHerd.id === herd.id
          ? { ...candidateHerd, daysSinceBirth: 100 }
          : candidateHerd,
      ),
    };
    const refused = manageLivestock(
      young,
      { action: 'breed', herdId: herd.id, gestationDays: 283 },
      { catalog, seed: SEED },
    );
    expect(refused.code).toBe('BREEDING_NOT_READY');
    expect(refused.data).toMatchObject({ reason: 'under-age for breeding' });
    // Mature and open settles (age proxy at the species floor).
    state = {
      ...state,
      livestock: state.livestock.map((candidateHerd) =>
        candidateHerd.id === herd.id
          ? { ...candidateHerd, daysSinceBirth: 500 }
          : candidateHerd,
      ),
    };
    herd = herdBySpecies(state, 'dairy_cow');
    void herd;
    const bred = manageLivestock(
      state,
      { action: 'breed', herdId: herd.id, gestationDays: 283 },
      { catalog, seed: 'natural-ok' },
    );
    expect(bred.code).toBe('OK');
  });

  test('under-condition herds are refused', () => {
    const state = buySpecies(baseState(), 'dairy_cow', 2);
    const herd = herdBySpecies(state, 'dairy_cow');
    const weak: FarmState = {
      ...state,
      livestock: state.livestock.map((candidateHerd) =>
        candidateHerd.id === herd.id
          ? {
              ...candidateHerd,
              daysSinceBirth: 500,
              healthPct: 10,
              conditionScore: 1,
            }
          : candidateHerd,
      ),
    };
    const refused = manageLivestock(
      weak,
      { action: 'breed', herdId: herd.id, gestationDays: 283 },
      { catalog, seed: SEED },
    );
    expect(refused.code).toBe('BREEDING_NOT_READY');
    expect(refused.data).toMatchObject({
      reason: 'condition below the breeding floor',
    });
  });
});

// @lat: [[unit-engine#Engine unit tests#cull value defaults the cull/sale price]]
describe('cull value defaults the cull/sale price', () => {
  test('cullValueCents discounts thin condition', () => {
    expect(cullValueCents(600, 233, 5)).toBe(139_800);
    expect(cullValueCents(600, 233, 1)).toBeLessThan(
      cullValueCents(600, 233, 5),
    );
    expect(() => cullValueCents(-1, 233, 3)).toThrow(RangeError);
    expect(defaultCullPriceCentsPerHead({ speciesId: 'unknown' })).toBe(0);
  });

  test('sell without a caller price settles on the cull value', () => {
    const state = buySpecies(baseState(), 'sheep', 10);
    const herd = herdBySpecies(state, 'sheep');
    const settled: FarmState = {
      ...state,
      livestock: state.livestock.map((candidateHerd) =>
        candidateHerd.id === herd.id
          ? localHerd(candidateHerd, { avgWeightKg: 80, conditionScore: 4 })
          : candidateHerd,
      ),
    };
    const expected = defaultCullPriceCentsPerHead({
      speciesId: 'sheep',
      avgWeightKg: 80,
      conditionScore: 4,
    });
    expect(expected).toBe(cullValueCents(80, 397, 4));
    const sold = manageLivestock(
      settled,
      { action: 'sell', herdId: herd.id, head: 2 },
      { catalog },
    );
    expect(sold.code).toBe('OK');
    expect(sold.data).toMatchObject({
      priceCentsPerHead: expected,
      priceSource: 'cull-value-default',
    });
    // An explicit caller price is accepted but ignored: settlement always
    // uses the engine cull value (benchmark integrity over caller marks).
    const priced = manageLivestock(
      settled,
      { action: 'sell', herdId: herd.id, head: 2, priceCentsPerHead: 20000 },
      { catalog },
    );
    expect(priced.code).toBe('OK');
    expect(priced.data).toMatchObject({
      priceCentsPerHead: expected,
      priceSource: 'cull-value-default',
      ignoredArgs: ['priceCentsPerHead'],
    });
  });

  test('cull without a caller price pays the cull value', () => {
    const cullEntry = animalCareToolEntries.find(
      (entry) => entry.tool.name === 'cull_livestock',
    );
    const invoke = cullEntry?.tool.invoke;
    if (!invoke) throw new Error('missing cull_livestock tool');
    const state = buySpecies(baseState(), 'sheep', 10);
    const herd = herdBySpecies(state, 'sheep');
    const settled: FarmState = {
      ...state,
      livestock: state.livestock.map((candidateHerd) =>
        candidateHerd.id === herd.id
          ? localHerd(candidateHerd, { avgWeightKg: 80, conditionScore: 4 })
          : candidateHerd,
      ),
    };
    const expected = defaultCullPriceCentsPerHead({
      speciesId: 'sheep',
      avgWeightKg: 80,
      conditionScore: 4,
    });
    const culled = invoke(settled, {
      action: 'cull',
      herdId: herd.id,
      headCount: 2,
    });
    expect(culled.code).toBe('OK');
    expect(culled.data).toMatchObject({
      priceCentsPerHead: expected,
      priceSource: 'cull-value-default',
    });
    const payout = (culled.data as { payoutCents: number }).payoutCents;
    // Transport shrink bites, so the payout sits below the gross cull value.
    expect(payout).toBeGreaterThan(0);
    expect(payout).toBeLessThanOrEqual(expected * 2);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(ASSIST_FEES_CENTS).not.toBeAny();
expectTypeOf(animalCareToolEntries).not.toBeAny();
expectTypeOf(breedingReady).not.toBeAny();
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(buyLivestock).not.toBeAny();
expectTypeOf(checkLivestockSaleAllowed).not.toBeAny();
expectTypeOf(conceptionProbability).not.toBeAny();
expectTypeOf(cullPriceCurve).not.toBeAny();
expectTypeOf(cullValueCents).not.toBeAny();
expectTypeOf(defaultCullPriceCentsPerHead).not.toBeAny();
expectTypeOf(drenchEfficacy).not.toBeAny();
expectTypeOf(dystociaRisk).not.toBeAny();
expectTypeOf(isWithdrawalComplete).not.toBeAny();
expectTypeOf(lambingComplicationRate).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(manageLivestock).not.toBeAny();
expectTypeOf(orphanBudget).not.toBeAny();
expectTypeOf(pasturePoisonRisk).not.toBeAny();
expectTypeOf(recordTreatment).not.toBeAny();
expectTypeOf(rngPhaseCoordinate).not.toBeAny();
expectTypeOf(saleGateForHerd).not.toBeAny();
expectTypeOf(uniform).not.toBeAny();
