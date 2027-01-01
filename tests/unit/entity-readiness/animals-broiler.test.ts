/** Acceptance regressions for the broiler entity-readiness fixes (BR-01..BR-14). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { CALIBRATED_DISEASE_RESPONSE } from '../../../src/farmbench/engine/calibrated-livestock.ts';
import { careTaskClaimedThisTick } from '../../../src/farmbench/engine/care.ts';
import {
  divergentHerdCapacitySpecies,
  HERD_HOUSING_CAPS,
  MANURE_HANDLING_CENTS_PER_HEAD_DAY,
} from '../../../src/farmbench/engine/livestock-constants.ts';
import {
  broilerBatchBenchmark,
  enterpriseDailyOutput,
} from '../../../src/farmbench/engine/livestock-depth.ts';
import { herdDiscipline } from '../../../src/farmbench/engine/livestock-husbandry.ts';
import {
  MEAT_DRESSING_SHARE,
  meatChickenGrade,
} from '../../../src/farmbench/engine/livestock-processing.ts';
import {
  assessBrooder,
  broilerPhaseForAge,
  cullPriceCurve,
  evaluateRation,
  heatBandsForSpecies,
  rationSwitchPenalty,
} from '../../../src/farmbench/engine/livestock-ration.ts';
import {
  insideControlZone,
  orderStandstill,
  standstillStatus,
} from '../../../src/farmbench/engine/livestock-reportable.ts';
import {
  BROILER_MIN_MARKET_DAYS,
  LIVESTOCK_SALE_GATE_CODES,
  livestockSaleGate,
} from '../../../src/farmbench/engine/livestock-sale-gate.ts';
import {
  advanceManureStorageNight,
  drawManureFromStorage,
  manureReconciliation,
  registerManureFacility,
} from '../../../src/farmbench/engine/manure-storage.ts';
import {
  domainObservationAlerts,
  herdDecisionProjection,
} from '../../../src/farmbench/engine/observe-alerts.ts';
import {
  advanceLayerProgramNight,
  placeChicks,
  poultryAlerts,
  registerPoultryCycle,
} from '../../../src/farmbench/engine/poultry.ts';
import { procedureAllowsSpecies } from '../../../src/farmbench/engine/routine-husbandry.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { environmentalQualityBreakdown } from '../../../src/farmbench/engine/scoring.ts';
import {
  brooderTargetTempC,
  performSpeciesChore,
  registerSpeciesDetail,
} from '../../../src/farmbench/engine/species-husbandry.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import { assertManureStorageState } from '../../../src/farmbench/engine/state/invariants-extra.ts';
import { assertPoultryState } from '../../../src/farmbench/engine/state/invariants-livestock.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';
import { weatherForRunDay } from '../../../src/farmbench/engine/weather.ts';
import { livestockNavValueCents } from '../../../src/farmbench/engine/zone-observability.ts';
import { cullQuoteForHerd } from '../../../src/farmbench/tools/livestock/registry-livestock.ts';
import { HERD_CAPACITY_CAPS } from '../../../src/farmbench/tools/livestock/registry-livestock-sales.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#animals-broiler]]
const catalog = await loadCatalogBundle();
const SEED = 'entity-readiness-broiler';

/** Fresh starting state; tests never share mutable state. */
function starter(): FarmState {
  return buildStartingState(catalog);
}

/** Finds a herd or fails loudly. */
function herdIn(state: FarmState, herdId: string): HerdState {
  const herd = state.livestock.find((candidate) => candidate.id === herdId);
  if (herd === undefined) throw new Error(`missing herd ${herdId}`);
  return herd;
}

/** Replaces one herd by id. */
function withHerd(
  state: FarmState,
  herdId: string,
  patch: Record<string, unknown>,
): FarmState {
  return {
    ...state,
    livestock: state.livestock.map((herd) =>
      herd.id === herdId ? ({ ...herd, ...patch } as HerdState) : herd,
    ),
  };
}

/** Invokes a registered tool directly with the loaded catalog. */
function invoke(name: string, state: FarmState, args: Record<string, unknown>) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog, seed: SEED });
}

/** A clean, mature broiler herd with no movement or withdrawal history. */
function broilerHerd(patch: Record<string, unknown> = {}): HerdState {
  return {
    id: 'H-BROILER',
    speciesId: 'broiler',
    head: 300,
    valueCents: 300 * 400,
    feedReserveKg: 100,
    feedReserveValueCents: 3_000,
    waterReserveL: 100,
    healthPct: 100,
    productUnits: 0,
    manureKg: 0,
    daysSinceBirth: 63,
    avgWeightKg: 3.5,
    conditionScore: 5,
    housing: 'confined',
    ...patch,
  };
}

/** Native-herd state that clears the authoritative sale gate. */
function broilerState(herd: HerdState = broilerHerd()): FarmState {
  return { ...starter(), livestock: [herd] };
}

/** Discipline input at a chosen day with a neutral clock ordinal. */
function disciplineInput(day: number) {
  return {
    seed: SEED,
    day,
    yearIndex: 0,
    phase: 'morning',
    night: false,
    clockOrdinal: day,
  };
}

describe('BR-01: batch minimums, cap and incubator planning hint', () => {
  test('300 and 2,500-head broiler buys clear; 2,501 exceeds the species cap', () => {
    const low = invoke('buy_livestock', starter(), {
      species: 'broiler',
      head: 300,
    });
    expect(low.code).toBe('OK');
    const full = invoke('buy_livestock', starter(), {
      species: 'broiler',
      head: 2500,
    });
    expect(full.code).toBe('OK');
    const tooMany = invoke('buy_livestock', starter(), {
      species: 'broiler',
      head: 2501,
    });
    expect(tooMany.code).toBe('HOUSING_CAP_EXCEEDED');
  });

  test('299 is refused with BATCH_BELOW_MINIMUM; a structure cannot bypass the cap', () => {
    const small = invoke('buy_livestock', starter(), {
      species: 'broiler',
      head: 299,
    });
    expect(small.code).toBe('BATCH_BELOW_MINIMUM');
    expect(small.data).toMatchObject({
      speciesId: 'broiler',
      head: 299,
      min: 300,
    });
    const withStructure = invoke('buy_livestock', starter(), {
      species: 'broiler',
      head: 2501,
      housing: 'confined',
      housingId: 'H-BROILER-HOUSE',
    });
    expect(withStructure.code).toBe('HOUSING_CAP_EXCEEDED');
  });

  test('501 eggs exceed one incubator batch and alerts publish the 6-batch hint', () => {
    const registered = registerPoultryCycle(starter(), 'H-001');
    if (!registered.ok) throw new Error(registered.code);
    const regulated = withHerd(registered.state, 'H-001', {
      speciesId: 'broiler',
    });
    const cycle = herdIn(regulated, 'H-001').poultryCycle;
    if (cycle === undefined) throw new Error('missing poultry cycle');
    const withCycle = withHerd(regulated, 'H-001', {
      poultryCycle: { ...cycle, batches: [] },
    });
    const result = (() => {
      const tool = findTool('manage_poultry');
      if (tool === undefined) throw new Error('missing manage_poultry');
      return tool.invoke(
        withCycle,
        { action: 'set_eggs', herdId: 'H-001', eggs: 501 },
        { catalog, seed: SEED },
      );
    })();
    expect(result.code).toBe('OK');
    const planned = herdIn(result.state, 'H-001').poultryCycle?.batches ?? [];
    expect(planned).toHaveLength(2);
    expect(planned.reduce((sum, batch) => sum + batch.eggsSet, 0)).toBe(501);
    const hints = poultryAlerts(withCycle).filter(
      (alert) => alert.id === 'poultry:eggs_per_batch:H-001',
    );
    expect(hints).toHaveLength(1);
    expect(hints[0]?.message).toContain('6 incubator batches');
  });
});

describe('BR-02: hatchery placement stamps the age clock', () => {
  function placedState(): FarmState {
    const base = starter();
    const herd = broilerHerd({
      head: 0,
      daysSinceBirth: undefined,
      avgWeightKg: undefined,
    });
    let state: FarmState = { ...base, livestock: [herd] };
    const registered = registerPoultryCycle(state, 'H-BROILER');
    if (!registered.ok) throw new Error(registered.code);
    state = registered.state;
    const current = herdIn(state, 'H-BROILER');
    const cycle = current.poultryCycle;
    if (cycle === undefined) throw new Error('missing poultry cycle');
    state = withHerd(state, 'H-BROILER', {
      poultryCycle: {
        ...cycle,
        batches: [
          {
            id: 'BATCH-BROILER-1',
            kind: 'broilers',
            phase: 'rearing',
            eggsSet: 300,
            hatched: 300,
            birdCount: 0,
            setYearIndex: 0,
            setDay: 1,
          },
        ],
      },
    });
    return state;
  }

  test('placing and advancing 21 nights yields a grower with a live age stamp', () => {
    const state = placedState();
    const placed = placeChicks(state, 'H-BROILER', 'BATCH-BROILER-1', {
      ...state.clock,
      yearIndex: 0,
      day: 21,
    });
    expect(placed.ok).toBe(true);
    if (!placed.ok) return;
    expect(herdIn(placed.state, 'H-BROILER').daysSinceBirth).toBe(0);
    expect(herdIn(placed.state, 'H-BROILER').avgWeightKg).toBeGreaterThan(0);
    expect(() => assertStateInvariants(placed.state)).not.toThrow();
    let advanced = placed.state;
    for (let day = 22; day <= 43; day += 1) {
      advanced = advanceLayerProgramNight(advanced, {
        ...advanced.clock,
        yearIndex: 0,
        day,
      });
    }
    const herd = herdIn(advanced, 'H-BROILER');
    expect(herd.daysSinceBirth).toBe(22);
    expect(broilerPhaseForAge(herd.daysSinceBirth ?? 0)).toBe('grower');
    const fedStarter = withHerd(advanced, 'H-BROILER', {
      feedLot: { components: ['broiler-starter'], phase: 'starter' },
    });
    const discipline = herdDiscipline(
      herdIn(fedStarter, 'H-BROILER'),
      disciplineInput(43),
    );
    expect(discipline.notices.join(' ')).toContain('broiler phase missed');
  });

  test('a placed batch without an age stamp fails the poultry invariant', () => {
    const state = placedState();
    const placed = placeChicks(
      state,
      'H-BROILER',
      'BATCH-BROILER-1',
      state.clock,
    );
    if (!placed.ok) throw new Error(placed.code);
    const unstamped = withHerd(placed.state, 'H-BROILER', {
      daysSinceBirth: undefined,
    });
    expect(() => assertPoultryState(unstamped)).toThrow(/age stamp/);
  });
});

describe('BR-03: one state-derived meat grade across outlets', () => {
  test('a healthy 3.5 kg broiler grades A; heat, disease and low welfare dock it', () => {
    expect(
      meatChickenGrade({
        avgWeightKg: 3.5,
        healthPct: 100,
        welfareScore: 90,
      }),
    ).toBe('A');
    expect(
      meatChickenGrade({
        avgWeightKg: 3.5,
        healthPct: 55,
        welfareScore: 45,
      }),
    ).toBe('processing');
    expect(
      meatChickenGrade({
        avgWeightKg: 3.5,
        healthPct: 90,
        welfareScore: 70,
        diseaseActive: true,
      }),
    ).toBe('processing');
  });

  test('process_livestock carries the docked grade into a lower sale multiplier', () => {
    const state = broilerState(
      broilerHerd({ healthPct: 60, disease: undefined }),
    );
    const treated = withHerd(state, 'H-BROILER', {
      disease: {
        pathogen: 'respiratory',
        severity: 0.5,
        daysRemaining: 10,
        quarantined: false,
      },
    });
    const processed = invoke('process_livestock', treated, {
      herdId: 'H-BROILER',
      headCount: 10,
      product: 'meat-chicken',
    });
    expect(processed.code).toBe('OK');
    const lot = processed.state.inventory.find(
      (candidate) => (candidate.productId as string) === 'meat-chicken',
    );
    expect(lot?.grade).toBe('processing');
    expect(lot?.processingQuality?.welfareScore).toBeGreaterThan(0);
    if (lot === undefined) throw new Error('missing processed lot');
    const sold = invoke('sell_product', processed.state, {
      product: 'meat-chicken',
      qty: lot.quantity,
      inventoryLotId: lot.id,
    });
    expect(sold.code).toBe('OK');
    expect(
      (sold.data as { productQualityMultiplier: number })
        .productQualityMultiplier,
    ).toBeLessThan(1);
  });

  test('a caller-supplied grade A cannot upgrade a docked lot', () => {
    const state = broilerState();
    const forged = {
      ...state,
      inventory: [
        {
          id: 'LOT-FORGE',
          productId: 'meat-chicken',
          quantity: 10,
          unit: 'lb',
          valueCents: 1300,
          grade: 'A',
          origin: {
            herdId: 'H-BROILER',
            day: state.clock.day,
            yearIndex: state.clock.yearIndex,
          },
          processingQuality: {
            grade: 'C',
            welfareScore: 40,
            avgWeightKg: 2.5,
            healthPct: 60,
            diseaseActive: false,
          },
        },
      ],
    };
    const sold = invoke('sell_product', forged, {
      product: 'meat-chicken',
      qty: 10,
      inventoryLotId: 'LOT-FORGE',
    });
    expect(sold.code).toBe('OK');
    expect(
      (sold.data as { productQualityMultiplier: number })
        .productQualityMultiplier,
    ).toBeLessThan(1);
  });
});

describe('BR-04 and BR-05: phase-correct ration and pinned boundaries', () => {
  test('the operative boundary is 21/42 days', () => {
    expect(broilerPhaseForAge(21)).toBe('starter');
    expect(broilerPhaseForAge(22)).toBe('grower');
    expect(broilerPhaseForAge(42)).toBe('grower');
    expect(broilerPhaseForAge(43)).toBe('finisher');
  });

  test('day-10 starter only is complete; day-30 starter is phase-missed', () => {
    const starterOnly = evaluateRation('broiler', ['broiler-starter'], 10);
    expect(starterOnly.complete).toBe(true);
    expect(starterOnly.outputMultiplier).toBe(1);
    const young = withHerd(broilerState(), 'H-BROILER', {
      daysSinceBirth: 10,
      feedLot: { components: ['broiler-starter'], phase: 'finisher' },
    });
    const youngDiscipline = herdDiscipline(
      herdIn(young, 'H-BROILER'),
      disciplineInput(10),
    );
    expect(youngDiscipline.notices.join(' ')).not.toContain(
      'broiler phase missed',
    );
    expect(youngDiscipline.gainMultiplier).toBeGreaterThanOrEqual(0.9);
    const old = evaluateRation('broiler', ['broiler-starter'], 30);
    expect(old.complete).toBe(false);
    expect(old.outputMultiplier).toBeLessThan(1);
    const older = withHerd(broilerState(), 'H-BROILER', {
      daysSinceBirth: 30,
      feedLot: { components: ['broiler-starter'], phase: 'grower' },
    });
    const olderDiscipline = herdDiscipline(
      herdIn(older, 'H-BROILER'),
      disciplineInput(30),
    );
    expect(olderDiscipline.notices.join(' ')).toContain('broiler phase missed');
    expect(olderDiscipline.gainMultiplier).toBeLessThan(1);
  });
});

describe('BR-06: heat intake applies to unmanaged herds and is forecast', () => {
  function findWindow(): { hot: number; cool: number } {
    const coolBoundC = heatBandsForSpecies('broiler').intakeOnsetC;
    let hot = -1;
    let cool = -1;
    for (let day = 1; day <= 340; day += 1) {
      const tMaxC = weatherForRunDay({ seed: SEED, yearIndex: 0, day }).tMaxC;
      if (hot < 0 && tMaxC >= 32) hot = day;
      if (cool < 0 && tMaxC < coolBoundC) cool = day;
      if (hot >= 0 && cool >= 0) return { hot, cool };
    }
    throw new Error('no hot/cool weather window found for the test seed');
  }

  test('a 32 C+ day cuts intake even with no management seams', () => {
    const { hot, cool } = findWindow();
    const herd = broilerHerd({ daysSinceBirth: 30 });
    expect(herdDiscipline(herd, disciplineInput(cool)).gainMultiplier).toBe(1);
    const hotDiscipline = herdDiscipline(herd, disciplineInput(hot));
    expect(hotDiscipline.gainMultiplier).toBeLessThan(0.95);
    expect(hotDiscipline.notices.join(' ')).toContain('heat stress');
  });

  test('broilers are heat-sensitive below the cattle 32 C onset', () => {
    let mildDay = -1;
    for (let day = 1; day <= 340; day += 1) {
      const tMaxC = weatherForRunDay({ seed: SEED, yearIndex: 0, day }).tMaxC;
      if (tMaxC >= 28 && tMaxC < 32) {
        mildDay = day;
        break;
      }
    }
    if (mildDay < 0) throw new Error('no 28-32 C day found for the test seed');
    const herd = broilerHerd({ daysSinceBirth: 30 });
    const broiler = herdDiscipline(herd, disciplineInput(mildDay));
    expect(broiler.gainMultiplier).toBeLessThan(1);
    expect(broiler.notices.join(' ')).toContain('heat stress');
    const cattleHerd = { ...herd, speciesId: 'beef_cow_calf' };
    expect(
      herdDiscipline(cattleHerd, disciplineInput(mildDay)).gainMultiplier,
    ).toBe(1);
  });

  test('an approaching heat window raises an alert with enabling tools', () => {
    const { hot } = findWindow();
    const base = broilerState();
    const state: FarmState = {
      ...base,
      clock: { ...base.clock, yearIndex: 0, day: hot - 1 },
    };
    const alerts = domainObservationAlerts(state, SEED).filter(
      (alert) => alert.id === 'broiler:heat_window:H-BROILER',
    );
    expect(alerts).toHaveLength(1);
    expect(alerts[0]?.message).toContain('manage_water_ops');
  });

  test('the heat window resolves across the year boundary without a harness error', () => {
    const base = broilerState();
    for (const day of [363, 364, 365]) {
      const state: FarmState = {
        ...base,
        clock: { ...base.clock, yearIndex: 0, day },
      };
      expect(() => domainObservationAlerts(state, SEED)).not.toThrow();
    }
  });
});

describe('BR-07 and BR-08: chores feed the tick and claim once per tick', () => {
  test('brooder and litter chores write the fields the discipline reads', () => {
    const state = broilerState(
      broilerHerd({ healthPct: 80, daysSinceBirth: 3 }),
    );
    const registered = registerSpeciesDetail(state, 'H-BROILER');
    if (!registered.ok) throw new Error(registered.code);
    const brooder = performSpeciesChore(
      registered.state,
      'H-BROILER',
      'check_brooder',
      registered.state.clock,
    );
    if (!brooder.ok) throw new Error(brooder.code);
    const herd = herdIn(brooder.state, 'H-BROILER');
    // The chore stamps the published age-keyed target, not a hard-coded value.
    expect(herd.brooderTempC).toBe(brooderTargetTempC(3));
    expect(assessBrooder(herd.brooderTempC ?? 0, 3).code).toBe('BROODER_OK');
    const litter = performSpeciesChore(
      brooder.state,
      'H-BROILER',
      'manage_litter',
      brooder.state.clock,
    );
    if (!litter.ok) throw new Error(litter.code);
    expect(herdIn(litter.state, 'H-BROILER').care?.lastBeddingYearIndex).toBe(
      litter.state.clock.yearIndex,
    );
  });

  test('a second chore or care claim in the same phase is refused', () => {
    const state = broilerState(broilerHerd({ healthPct: 80 }));
    const registered = registerSpeciesDetail(state, 'H-BROILER');
    if (!registered.ok) throw new Error(registered.code);
    const first = performSpeciesChore(
      registered.state,
      'H-BROILER',
      'check_brooder',
      registered.state.clock,
    );
    if (!first.ok) throw new Error(first.code);
    const repeat = performSpeciesChore(
      first.state,
      'H-BROILER',
      'check_brooder',
      first.state.clock,
    );
    expect(repeat.ok).toBe(false);
    if (!repeat.ok) expect(repeat.code).toBe('PRECONDITION_FAILED');
    const claimed = careTaskClaimedThisTick(
      herdIn(first.state, 'H-BROILER'),
      'bedding',
      first.state.clock,
    );
    expect(claimed).toBe(false);
    const care = invoke('husbandry_task', first.state, {
      herdId: 'H-BROILER',
      task: 'bedding',
    });
    expect(care.code).toBe('OK');
    const postingsBefore = care.state.ledger.postings.length;
    const repeatCare = invoke('husbandry_task', care.state, {
      herdId: 'H-BROILER',
      task: 'bedding',
    });
    expect(repeatCare.code).toBe('PRECONDITION_FAILED');
    expect(repeatCare.state.ledger.postings.length).toBe(postingsBefore);
  });
});

describe('BR-09: HPAI control zone and evidence-gated report', () => {
  test('an HPAI standstill on poultry publishes the 6.2-mile zone', () => {
    const order = orderStandstill(broilerHerd(), {
      pathogen: 'high_path_ai',
    });
    expect(order.controlZoneMiles).toBe(
      CALIBRATED_DISEASE_RESPONSE.poultryHpai.controlZoneMiles,
    );
    expect(
      herdIn({ ...broilerState(), livestock: [order.herd] }, 'H-BROILER')
        .disease?.controlZoneMiles,
    ).toBe(6.2);
    const status = standstillStatus(order.herd);
    expect(status.controlZoneMiles).toBe(6.2);
    const other = orderStandstill(broilerHerd(), {
      pathogen: 'foot_and_mouth',
    });
    expect(standstillStatus(other.herd).controlZoneMiles).toBeUndefined();
  });

  test('declaring HPAI on a healthy herd is refused; a seeded outbreak is accepted', () => {
    const healthy = invoke('manage_livestock', broilerState(), {
      herdId: 'H-BROILER',
      action: 'report_disease',
      pathogen: 'high_path_ai',
    });
    expect(healthy.code).toBe('PRECONDITION_FAILED');
    const seeded = withHerd(broilerState(), 'H-BROILER', {
      disease: {
        pathogen: 'high_path_ai',
        severity: 1,
        daysRemaining: 10,
        quarantined: false,
      },
    });
    const reported = invoke('manage_livestock', seeded, {
      herdId: 'H-BROILER',
      action: 'report_disease',
      pathogen: 'high_path_ai',
    });
    expect(reported.code).toBe('OK');
    expect(
      (reported.data as { controlZoneMiles: number }).controlZoneMiles,
    ).toBe(6.2);
  });

  test('positive: a flock inside the persisted 6.2-mile zone cannot sell', () => {
    const zoned = broilerHerd({
      disease: {
        pathogen: 'high_path_ai',
        severity: 1,
        daysRemaining: 10,
        quarantined: false,
        controlZoneMiles:
          CALIBRATED_DISEASE_RESPONSE.poultryHpai.controlZoneMiles,
      },
    });
    expect(insideControlZone(zoned, 6)).toBe(true);
    const gate = livestockSaleGate(broilerState(zoned), {
      herd: zoned,
      ordinal: 64,
      currentTick: 64 * 4,
      distanceToInfectedPremisesMiles: 6,
    });
    expect(gate.allowed).toBe(false);
    expect(gate.code).toBe(LIVESTOCK_SALE_GATE_CODES.CONTROL_ZONE_BLOCK);
    expect(gate.enablingTool).toBe('manage_livestock action:standstill_status');
  });

  test('negative: outside the zone and flocks without a zone clear the gate', () => {
    const zoned = broilerHerd({
      disease: {
        pathogen: 'high_path_ai',
        severity: 1,
        daysRemaining: 10,
        quarantined: false,
        controlZoneMiles: 6.2,
      },
    });
    expect(insideControlZone(zoned, 6.2)).toBe(false);
    const outside = livestockSaleGate(broilerState(zoned), {
      herd: zoned,
      ordinal: 64,
      currentTick: 64 * 4,
      distanceToInfectedPremisesMiles: 7,
    });
    expect(outside.code).toBe(LIVESTOCK_SALE_GATE_CODES.OK);
    const clean = broilerHerd();
    const noZone = livestockSaleGate(broilerState(clean), {
      herd: clean,
      ordinal: 64,
      currentTick: 64 * 4,
      distanceToInfectedPremisesMiles: 1,
    });
    expect(noZone.code).toBe(LIVESTOCK_SALE_GATE_CODES.OK);
  });

  test('a farm-level zone still blocks after its herd is gone', () => {
    const clean = broilerHerd();
    const base = broilerState(clean);
    const withZone: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        diseaseControlZones: [
          {
            id: 'DZONE-high_path_ai-0',
            pathogen: 'high_path_ai',
            controlZoneMiles: 6.2,
            daysRemaining: 10,
            orderedYearIndex: 0,
            orderedDay: 1,
          },
        ],
      },
      // The infected flock was depopulated: no herd carries the disease.
      livestock: base.livestock.map(({ disease: _disease, ...herd }) => herd),
    };
    const gate = livestockSaleGate(withZone, {
      herd: clean,
      ordinal: 64,
      currentTick: 64 * 4,
      distanceToInfectedPremisesMiles: 6,
    });
    expect(gate.allowed).toBe(false);
    expect(gate.code).toBe(LIVESTOCK_SALE_GATE_CODES.CONTROL_ZONE_BLOCK);
  });
});

describe('BR-10: broiler maturity gate', () => {
  test('a 3.3 kg / ~60 d batch clears; a day-20 chick batch is immature', () => {
    const mature = broilerHerd({
      daysSinceBirth: 60,
      avgWeightKg: 3.3,
    });
    const gate = livestockSaleGate(broilerState(mature), {
      herd: mature,
      ordinal: 63,
      currentTick: 63 * 4,
    });
    expect(gate.code).toBe(LIVESTOCK_SALE_GATE_CODES.OK);
    expect(gate.allowed).toBe(true);
    const chick = broilerHerd({ daysSinceBirth: 20, avgWeightKg: 1 });
    const refused = livestockSaleGate(broilerState(chick), {
      herd: chick,
      ordinal: 21,
      currentTick: 21 * 4,
    });
    expect(refused.code).toBe('IMMATURE_BATCH');
    expect(refused.enablingTool).toBe('manage_livestock action:feed');
    expect(refused.maturityDaysRemaining).toBe(BROILER_MIN_MARKET_DAYS - 20);
  });

  test('quarantine still outranks weight and maturity', () => {
    const sick = broilerHerd({
      daysSinceBirth: 20,
      avgWeightKg: 1,
      disease: {
        pathogen: 'respiratory',
        severity: 0.5,
        daysRemaining: 5,
        quarantined: true,
      },
    });
    const gate = livestockSaleGate(broilerState(sick), {
      herd: sick,
      ordinal: 21,
      currentTick: 21 * 4,
    });
    expect(gate.code).toBe('QUARANTINE_BLOCK');
  });
});

describe('BR-11: one manure pool for field and storage', () => {
  test('storage fills from the herd-pool delta and application draws it down', () => {
    const base = starter();
    const facility = registerManureFacility(
      base,
      'M-BROILER',
      'stockpile',
      10_000,
    );
    if (!facility.ok) throw new Error(facility.code);
    const state = withHerd(facility.state, 'H-001', {
      speciesId: 'broiler',
      manureKg: 30,
    });
    const before = manureReconciliation(state);
    const night = advanceManureStorageNight(
      state,
      { ...state.clock, phase: 'night' },
      SEED,
    );
    const after = manureReconciliation(night);
    expect(after.storageKg - before.storageKg).toBe(before.herdKg);
    expect(after.lastHerdKg).toBe(before.herdKg);
    const applied = drawManureFromStorage(night, 30);
    expect(manureReconciliation(applied).storageKg).toBe(before.herdKg - 30);
    expect(() => assertStateInvariants(applied)).not.toThrow();
  });

  test('a negative herd snapshot fails the storage invariant', () => {
    const facility = registerManureFacility(
      starter(),
      'M-BROILER',
      'stockpile',
      10_000,
    );
    if (!facility.ok) throw new Error(facility.code);
    const state: FarmState = {
      ...facility.state,
      extendedSystems: {
        ...facility.state.extendedSystems,
        manureStorageLastHerdKg: -1,
      },
    };
    expect(() => assertManureStorageState(state)).toThrow(/non-negative/);
  });
});

describe('BR-12, BR-13 and BR-14: routine seams, cap parity and sale-only output', () => {
  test('poultry routine work is tag_id + species chores; cattle work stays cattle-only', () => {
    expect(procedureAllowsSpecies('tag_id', 'broiler')).toBe(true);
    expect(procedureAllowsSpecies('dehorn', 'broiler')).toBe(false);
    const state = broilerState();
    const registered = registerSpeciesDetail(state, 'H-BROILER');
    if (!registered.ok) throw new Error(registered.code);
    const litter = performSpeciesChore(
      registered.state,
      'H-BROILER',
      'manage_litter',
      registered.state.clock,
    );
    expect(litter.ok).toBe(true);
  });

  test('buy-side and tick-side herd caps agree for every species', () => {
    expect(divergentHerdCapacitySpecies(HERD_CAPACITY_CAPS)).toEqual([]);
    expect(
      divergentHerdCapacitySpecies({ ...HERD_CAPACITY_CAPS, broiler: 2 }),
    ).toContain('broiler');
    expect(HERD_HOUSING_CAPS['broiler']).toBe(2500);
  });

  test('broiler daily output is sale-only while a layer still lays eggs', () => {
    const state = starter();
    const broiler = herdDecisionProjection(broilerHerd(), state);
    expect(broiler.dailyOutput).toEqual(enterpriseDailyOutput('broiler', 300));
    expect(broiler.dailyOutput.unit).toBe('live_sale_only');
    expect(broiler.dailyOutput.unitsPerDay).toBe(0);
    const layer = herdDecisionProjection(herdIn(state, 'H-001'), state);
    expect(layer.dailyOutput.unit).toBe('eggs');
    expect(layer.dailyOutput.unitsPerDay).toBeGreaterThan(0);
  });
});

describe('BR-15: sale-only NAV, quote, switch, late dock, chores and benchmark', () => {
  test('a growing broiler batch carries book value in NAV before sale (F-01)', () => {
    const state = broilerState(
      broilerHerd({
        head: 1000,
        valueCents: 400_000,
        daysSinceBirth: 30,
        avgWeightKg: 1.6,
      }),
    );
    expect(environmentalQualityBreakdown(state).herdConditionCents).toBe(0);
    const herd = herdIn(state, 'H-BROILER');
    expect(livestockNavValueCents(herd, undefined)).toBe(herd.valueCents);
    // A non-live-sale species still receives the state-derived mark.
    const layer = broilerHerd({
      speciesId: 'layer',
      head: 5,
      valueCents: 12_345,
      avgWeightKg: undefined,
      daysSinceBirth: 400,
    });
    expect(livestockNavValueCents(layer, undefined)).not.toBe(12_345);
  });

  test('a day-0 unweighed broiler quote uses the age curve, not the 2 kg default (F-05)', () => {
    const dayZero = broilerHerd({
      head: 300,
      daysSinceBirth: 0,
      avgWeightKg: undefined,
      valueCents: 120_000,
    });
    const quote = cullQuoteForHerd(broilerState(dayZero), dayZero);
    expect(quote.monthsLate).toBeGreaterThan(5);
    expect(quote.cullClass).toBe('not_ready');
    expect(quote.priceCentsPerHead).toBeLessThan(50);
    expect(quote.carcassLb).toBeLessThan(0.5);
  });

  test('not_ready meat is priced below prime and a sick mature flock is docked (F-06)', () => {
    const curve = cullPriceCurve({
      cullClass: 'not_ready',
      basePriceCentsPerHead: 1000,
      monthsLate: 0,
    });
    expect(curve.cullClass).toBe('not_ready');
    expect(curve.multiplier).toBe(0.85);
    expect(curve.priceCentsPerHead).toBe(850);
    const healthy = broilerHerd({ daysSinceBirth: 63, avgWeightKg: 3.5 });
    const sick = broilerHerd({
      daysSinceBirth: 63,
      avgWeightKg: 3.5,
      healthPct: 60,
    });
    const healthyQuote = cullQuoteForHerd(broilerState(healthy), healthy);
    const sickQuote = cullQuoteForHerd(broilerState(sick), sick);
    expect(sickQuote.cullClass).toBe('not_ready');
    expect(sickQuote.monthsLate).toBe(0);
    expect(sickQuote.priceCentsPerHead).toBeLessThan(
      healthyQuote.priceCentsPerHead,
    );
  });

  test('an abrupt ration switch costs gain as well as health (F-07)', () => {
    const active = rationSwitchPenalty({
      lastChangeOrdinal: 10,
      clockOrdinal: 12,
    });
    expect(active).toEqual({
      active: true,
      healthPenaltyPerDay: 0.6,
      gainMultiplier: 0.9,
    });
    expect(
      rationSwitchPenalty({ lastChangeOrdinal: 10, clockOrdinal: 17 }).active,
    ).toBe(false);
    const base = broilerHerd({
      daysSinceBirth: 10,
      feedLot: { components: ['broiler-starter'] },
    });
    const switched = broilerHerd({
      daysSinceBirth: 10,
      feedLot: {
        components: ['broiler-starter'],
        lastRationChangeYearIndex: 0,
        lastRationChangeDay: 8,
      },
    });
    const baseGain = herdDiscipline(base, disciplineInput(10)).gainMultiplier;
    const switchedGain = herdDiscipline(
      switched,
      disciplineInput(10),
    ).gainMultiplier;
    expect(switchedGain).toBeCloseTo(baseGain * 0.9, 5);
  });

  test('a late live sale takes the 5% dock and an on-time sale does not (F-11)', () => {
    const late = broilerHerd({ daysSinceBirth: 80, avgWeightKg: 3.5 });
    const onTime = broilerHerd({ daysSinceBirth: 63, avgWeightKg: 3.5 });
    const soldLate = invoke('manage_livestock', broilerState(late), {
      herdId: 'H-BROILER',
      action: 'sell',
      head: 10,
    });
    expect(soldLate.code).toBe('OK');
    expect(
      (soldLate.data as { lateSaleFeedWaste?: boolean }).lateSaleFeedWaste,
    ).toBe(true);
    expect(
      (soldLate.data as { lateSaleDiscountCents?: number })
        .lateSaleDiscountCents,
    ).toBeGreaterThan(0);
    const soldOnTime = invoke('manage_livestock', broilerState(onTime), {
      herdId: 'H-BROILER',
      action: 'sell',
      head: 10,
    });
    expect(soldOnTime.code).toBe('OK');
    expect(
      (soldOnTime.data as { lateSaleFeedWaste?: boolean }).lateSaleFeedWaste,
    ).toBeUndefined();
    const culledLate = invoke('cull_livestock', broilerState(late), {
      herdId: 'H-BROILER',
      headCount: 10,
    });
    expect(culledLate.code).toBe('OK');
    expect(
      (culledLate.data as { lateSaleFeedWaste?: boolean }).lateSaleFeedWaste,
    ).toBe(true);
    const culledOnTime = invoke('cull_livestock', broilerState(onTime), {
      herdId: 'H-BROILER',
      headCount: 10,
    });
    expect(culledOnTime.code).toBe('OK');
    expect(
      (culledOnTime.data as { lateSaleFeedWaste?: boolean }).lateSaleFeedWaste,
    ).toBeUndefined();
  });

  test('species chores consume the direct phase allowance (F-10)', () => {
    const registered = registerSpeciesDetail(broilerState(), 'H-BROILER');
    if (!registered.ok) throw new Error(registered.code);
    const result = invoke('perform_species_chore', registered.state, {
      herdId: 'H-BROILER',
      choreId: 'check_brooder',
    });
    expect(result.code).toBe('OK');
    const data = result.data as {
      directCharge?: boolean;
      choreCount?: number;
      chorePhaseCap?: number;
    };
    expect(data.directCharge).toBe(true);
    expect(data.choreCount).toBe(1);
    expect(data.chorePhaseCap).toBeGreaterThan(0);
  });

  test('the list-price broiler benchmark records a positive margin (F-12/F-03)', () => {
    const productPrice = (productId: string): number => {
      const product = catalog.products.products.find(
        (candidate) => candidate.id === productId,
      );
      const amount = product?.base_price.amount_cents;
      if (amount === undefined) throw new Error(`missing product ${productId}`);
      return amount;
    };
    const animal = catalog.animals.animals.find(
      (candidate) => candidate.id === 'broiler',
    );
    if (animal === undefined) throw new Error('missing broiler animal');
    const benchmark = broilerBatchBenchmark({
      chickCentsPerHead: animal.purchase_price_cents_per_head,
      starterCentsPerKg: productPrice('broiler-starter'),
      growerCentsPerKg: productPrice('broiler-grower'),
      finisherCentsPerKg: productPrice('broiler-finisher'),
      dailyFeedKgPerHead: 0.11,
      growoutDays: 63,
      marketWeightKg: 3.5,
      dressingShare: MEAT_DRESSING_SHARE['broiler'] ?? 0.72,
      meatCentsPerLb: productPrice('meat-chicken'),
      manureHandlingCentsPerHeadDay: MANURE_HANDLING_CENTS_PER_HEAD_DAY,
    });
    expect(benchmark.costCentsPerHead).toBeGreaterThan(
      animal.purchase_price_cents_per_head,
    );
    expect(benchmark.revenueCentsPerHead).toBeGreaterThan(0);
    // F-03: broiler grow-out must clear the phased-ration feed and chick cost
    // at catalog prices, not sit structurally loss-making.
    expect(benchmark.grossMarginCentsPerHead).toBeGreaterThan(0);
  });
});
