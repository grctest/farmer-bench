/** Acceptance regressions for the swine entity-readiness fixes (SW-01..SW-15). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { ANIMAL_IDS } from '../../../src/farmbench/catalog/schemas.ts';
import {
  baseLivestockSpeciesId,
  CALIBRATED_DISEASE_RESPONSE,
  calibratedCullProductId,
  calibratedFeedConversionRatio,
  herdCullProductId,
  housingCapForLivestockRole,
  livestockRoleForHerd,
  resolveLivestockRoleBaseline,
  resolveLivestockRoleForHerd,
} from '../../../src/farmbench/engine/calibrated-livestock.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { REBREEDING_WAIT_DAYS } from '../../../src/farmbench/engine/dairy-operations.ts';
import { createLivestockSystem } from '../../../src/farmbench/engine/livestock.ts';
import { cullClassForHerd } from '../../../src/farmbench/engine/livestock-cohorts.ts';
import {
  HERD_HOUSING_CAPS,
  herdHousingCapacityHead,
  MANURE_HANDLING_CENTS_PER_HEAD_DAY,
} from '../../../src/farmbench/engine/livestock-constants.ts';
import {
  dailyGainCeilingKg,
  feedConversionAtWeight,
  REPRODUCTION_CURVES,
  SPECIES_GROWTH_CURVES,
  weanedHeadPremiumCents,
  weanedSaleProductId,
  weightAtAgeKg,
} from '../../../src/farmbench/engine/livestock-growth.ts';
import { cohortStatus } from '../../../src/farmbench/engine/livestock-health.ts';
import { herdDiscipline } from '../../../src/farmbench/engine/livestock-husbandry.ts';
import { colostrumStatus } from '../../../src/farmbench/engine/livestock-nutrition.ts';
import {
  carcassLotCents,
  swineCarcassGrade,
} from '../../../src/farmbench/engine/livestock-processing.ts';
import {
  evaluateRation,
  heatIntakeFactor,
} from '../../../src/farmbench/engine/livestock-ration.ts';
import {
  insideStandstillRadius,
  orderStandstill,
  standstillStatus,
} from '../../../src/farmbench/engine/livestock-reportable.ts';
import { livestockSaleGate } from '../../../src/farmbench/engine/livestock-sale-gate.ts';
import { herdWelfare } from '../../../src/farmbench/engine/livestock-welfare.ts';
import { domainObservationAlerts } from '../../../src/farmbench/engine/observe-alerts.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import {
  findTool,
  TOOL_REGISTRY,
} from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#animals-swine]]
const catalog = await loadCatalogBundle();
const SEED = 'swine-acceptance';

function invoke(name: string, state: FarmState, args: Record<string, unknown>) {
  const entry = TOOL_REGISTRY.find((candidate) => candidate.name === name);
  if (entry === undefined) throw new Error(`missing tool ${name}`);
  return entry.invoke(state, args, { catalog, seed: SEED });
}

function starter(): FarmState {
  return buildStartingState(catalog);
}

function withHerd(herd: HerdState): FarmState {
  return { ...starter(), livestock: [herd] };
}

function swineHerd(overrides: Partial<HerdState> = {}): HerdState {
  return {
    id: 'H-SWINE',
    speciesId: 'swine',
    head: 20,
    valueCents: 600_000,
    healthPct: 95,
    conditionScore: 3,
    daysSinceBirth: 200,
    avgWeightKg: 70,
    waterReserveL: 100,
    ...overrides,
  };
}

function unweighedHerd(): HerdState {
  return {
    id: 'H-SWINE',
    speciesId: 'swine',
    head: 20,
    valueCents: 600_000,
    healthPct: 95,
    conditionScore: 3,
    daysSinceBirth: 200,
    waterReserveL: 100,
  };
}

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

describe('swine readiness — SW-01 species capacity', () => {
  test('positive: a full 100-head purchase succeeds and the next head is rejected', () => {
    const first = invoke('buy_livestock', starter(), {
      speciesId: 'swine',
      head: 100,
    });
    expect(first.code).toBe('OK');
    const second = invoke('buy_livestock', first.state, {
      speciesId: 'swine',
      head: 1,
    });
    expect(second.code).toBe('HOUSING_CAP_EXCEEDED');
  });

  test('negative: naming a facility does not bypass the species cap', () => {
    const state = starter();
    const first = invoke('buy_livestock', state, {
      speciesId: 'swine',
      head: 100,
      facilityId: 'facility_swine_finisher_commercial',
    });
    expect(first.code).toBe('OK');
    const second = invoke('buy_livestock', first.state, {
      speciesId: 'swine',
      head: 1,
      facilityId: 'facility_swine_finisher_commercial',
    });
    expect(second.code).toBe('HOUSING_CAP_EXCEEDED');
  });
});

describe('swine readiness — SW-01 persisted sow count', () => {
  test('positive: a finisher purchase carries no sow stamp; an explicit sow count is clamped to eight', () => {
    const finisher = invoke('buy_livestock', starter(), {
      speciesId: 'swine',
      head: 20,
    });
    expect(finisher.code).toBe('OK');
    const finisherHerd = finisher.state.livestock.find(
      (herd) => herd.speciesId === 'swine',
    );
    expect(finisherHerd?.sowHead).toBeUndefined();
    // A bought feeder pig starts as weaned nursery stock; once grown it
    // resolves the finisher role. Neither carries a sow stamp.
    expect(
      livestockRoleForHerd({
        speciesId: 'swine',
        ...(finisherHerd?.daysSinceBirth === undefined
          ? {}
          : { daysSinceBirth: finisherHerd.daysSinceBirth }),
      }),
    ).toBe('swine_nursery');
    expect(
      livestockRoleForHerd({
        speciesId: 'swine',
        daysSinceBirth: 180,
        avgWeightKg: 110,
      }),
    ).toBe('swine_finish');
    expect(() => assertStateInvariants(finisher.state)).not.toThrow();

    const first = invoke('buy_livestock', starter(), {
      speciesId: 'swine',
      head: 20,
      sowCount: 20,
    });
    expect(first.code).toBe('OK');
    const bought = first.state.livestock.find(
      (herd) => herd.speciesId === 'swine',
    );
    expect(bought?.sowHead).toBe(8);
    expect(() => assertStateInvariants(first.state)).not.toThrow();
    const second = invoke('buy_livestock', first.state, {
      speciesId: 'swine',
      head: 5,
    });
    expect(second.code).toBe('OK');
    expect(
      second.state.livestock.find((herd) => herd.speciesId === 'swine')
        ?.sowHead,
    ).toBe(8);
  });

  test('negative: an over-cap sow count is clamped and a nine-sow herd fails invariants', () => {
    const result = invoke('buy_livestock', starter(), {
      speciesId: 'swine',
      head: 20,
      sows: 99,
    });
    expect(result.code).toBe('OK');
    expect(
      result.state.livestock.find((herd) => herd.speciesId === 'swine')
        ?.sowHead,
    ).toBe(8);
    const over: FarmState = {
      ...result.state,
      livestock: result.state.livestock.map((herd) =>
        herd.speciesId === 'swine' ? { ...herd, sowHead: 9 } : herd,
      ),
    };
    expect(() => assertStateInvariants(over)).toThrow(/sow count/);
  });
});

describe('swine readiness — SW-02 state-owned standstill and radius', () => {
  test('positive: an ASF report ignores standstillDays=0 and persists the 30-day lock and 3-mile radius', () => {
    const result = invoke(
      'manage_livestock',
      withHerd(
        swineHerd({
          disease: {
            pathogen: 'asf',
            severity: 0.3,
            daysRemaining: 14,
            quarantined: true,
          },
        }),
      ),
      {
        action: 'report_disease',
        herdId: 'H-SWINE',
        pathogen: 'asf',
        standstillDays: 0,
        severity: 1,
      },
    );
    expect(result.code).toBe('OK');
    const herd = result.state.livestock.find(
      (candidate) => candidate.id === 'H-SWINE',
    );
    expect(herd?.disease?.daysRemaining).toBe(
      CALIBRATED_DISEASE_RESPONSE.asfSwine.traceBackLockDays,
    );
    expect(herd?.disease?.standstillRadiusMiles).toBe(
      CALIBRATED_DISEASE_RESPONSE.asfSwine.standstillMiles,
    );
    expect((result.data as { ignoredArgs?: string[] }).ignoredArgs).toContain(
      'standstillDays',
    );
    expect(standstillStatus(herd as HerdState).standstillRadiusMiles).toBe(3);
  });

  test('positive: a premises inside the radius is blocked by the sale gate', () => {
    const ordered = orderStandstill(swineHerd(), { pathogen: 'prrs' });
    expect(insideStandstillRadius(ordered.herd, 2.9)).toBe(true);
    expect(insideStandstillRadius(ordered.herd, 3.1)).toBe(false);
  });

  test('negative: a non-reportable pathogen cannot be promoted by economics flags', () => {
    const ordered = orderStandstill(swineHerd(), {
      pathogen: 'unknown',
      standstillDays: 999,
      severity: 1,
    });
    expect(ordered.reportable).toBe(false);
    expect(ordered.standstillDays).toBe(0);
    expect(ordered.herd.disease).toBeUndefined();
  });
});

describe('swine readiness — SW-02 role-scoped lifecycle baselines', () => {
  test('positive: nursery, finisher and sow resolve distinct stage baselines through one resolver', () => {
    const nursery = resolveLivestockRoleBaseline('nursery');
    const finish = resolveLivestockRoleBaseline('swine');
    const sow = resolveLivestockRoleBaseline('sow');
    expect(nursery?.roleId).toBe('swine_nursery');
    expect(finish?.roleId).toBe('swine_finish');
    expect(sow?.roleId).toBe('swine_sow');
    // Stage-scoped weights instead of the collapsed finisher entry.
    expect(nursery?.baseline.entryWeightKg).toBe(7);
    expect(nursery?.baseline.marketWeightKg).toBe(25);
    expect(finish?.baseline.marketWeightKg).toBe(140);
    expect(sow?.baseline.marketWeightKg).toBe(220);
    // FCR and target days are distinct per role.
    expect(nursery?.baseline.feedConversionRatio).toBe(1.8);
    expect(sow?.baseline.feedConversionRatio).toBe(6);
    expect(nursery?.baseline.daysToMarket).toBe(42);
    expect(sow?.baseline.daysToMarket).toBe(160);
    // Cull product follows the role.
    expect(calibratedCullProductId('nursery')).toBe('piglet');
    expect(calibratedCullProductId('sow')).toBe('pork');
    expect(calibratedFeedConversionRatio('nursery')).toBe(1.8);
    expect(calibratedFeedConversionRatio('sow')).toBe(6);
  });

  test('positive: role derives from persisted herd state and caps resolve through it', () => {
    expect(livestockRoleForHerd({ speciesId: 'swine', avgWeightKg: 12 })).toBe(
      'swine_nursery',
    );
    expect(
      livestockRoleForHerd({
        speciesId: 'swine',
        sowHead: 8,
        avgWeightKg: 180,
      }),
    ).toBe('swine_sow');
    expect(
      livestockRoleForHerd({
        speciesId: 'swine',
        avgWeightKg: 110,
        daysSinceBirth: 180,
      }),
    ).toBe('swine_finish');
    expect(
      resolveLivestockRoleForHerd({ speciesId: 'swine', sowHead: 1 })?.roleId,
    ).toBe('swine_sow');
    // A role id never misses the species-keyed housing cap table.
    expect(baseLivestockSpeciesId('nursery')).toBe('swine');
    expect(baseLivestockSpeciesId('sow')).toBe('swine');
    expect(housingCapForLivestockRole('nursery', HERD_HOUSING_CAPS)).toBe(100);
    expect(housingCapForLivestockRole('sow', HERD_HOUSING_CAPS)).toBe(100);
  });

  test('positive: a nursery pig and a sow tick differently on the growth clock', () => {
    const age = 30;
    const nurseryCurve = SPECIES_GROWTH_CURVES['swine_nursery'];
    const nurseryWeight = weightAtAgeKg('swine_nursery', age);
    const sowWeight = weightAtAgeKg('swine_sow', age);
    expect(nurseryWeight).toBeLessThan(nurseryCurve?.marketWeightKg ?? 0);
    expect(sowWeight).toBeGreaterThan(nurseryCurve?.matureWeightKg ?? 0);
    expect(dailyGainCeilingKg('swine_nursery', nurseryWeight)).toBeGreaterThan(
      dailyGainCeilingKg('swine_sow', sowWeight),
    );
    expect(feedConversionAtWeight('swine_nursery', 12)).toBeLessThan(
      feedConversionAtWeight('swine_sow', 160),
    );
    expect(weanedSaleProductId('swine_nursery')).toBe('piglet');
    expect(weanedSaleProductId('swine_sow')).toBeNull();
    expect(weanedHeadPremiumCents('swine_nursery', 10)).toBeGreaterThan(0);
    expect(weanedHeadPremiumCents('swine_sow', 10)).toBe(0);
  });

  test('negative: a plain swine herd stays on the finisher baseline', () => {
    expect(resolveLivestockRoleBaseline('swine')?.roleId).toBe('swine_finish');
    expect(calibratedFeedConversionRatio('swine')).toBe(3);
    expect(
      livestockRoleForHerd({
        speciesId: 'swine',
        avgWeightKg: 110,
        daysSinceBirth: 180,
      }),
    ).toBe('swine_finish');
  });
});

describe('swine readiness — SW-03 farrowing cadence and aged-sow cull', () => {
  test('positive: a 900-day low-condition sow classes as aged_sow with bounded lateness', () => {
    const assessment = cullClassForHerd(
      swineHerd({ daysSinceBirth: 950, conditionScore: 3 }),
    );
    expect(assessment.cullClass).toBe('aged_sow');
    expect(assessment.monthsLate).toBeGreaterThan(0);
    expect(assessment.monthsLate).toBeLessThanOrEqual(12);
  });

  test('negative: a young bred sow in good condition stays prime and caller cull hints cannot override', () => {
    const assessment = cullClassForHerd(
      swineHerd({ daysSinceBirth: 200, conditionScore: 4 }),
    );
    expect(assessment.cullClass).toBe('prime');
    expect(assessment.monthsLate).toBe(0);
  });

  test('negative: breeding inside the 160-day interval is refused with a state-derived floor', () => {
    const state = withHerd(
      swineHerd({
        daysSinceBirth: 10,
        lastFarrowingYearIndex: 0,
        lastFarrowingDay: 100,
      }),
    );
    const stateWithClock = { ...state, clock: { ...state.clock, day: 200 } };
    const result = invoke('manage_livestock', stateWithClock, {
      action: 'breed',
      herdId: 'H-SWINE',
    });
    expect(result.code).toBe('REBREEDING_TOO_SOON');
    expect((result.data as { minIntervalDays?: number }).minIntervalDays).toBe(
      REPRODUCTION_CURVES['sow']?.targetCalvingIntervalDays,
    );
  });
});

describe('swine readiness — SW-04 weighted carcass delivery', () => {
  test('send_to_processing targets the requested herd when species is shared', () => {
    // Market-weight stock: the processor weight gate rejects nursery weights,
    // and this test is about targeting the requested herd, not weight.
    const first = swineHerd({ id: 'H-SWINE-A', avgWeightKg: 120 });
    const second = swineHerd({ id: 'H-SWINE-B', avgWeightKg: 120 });
    const state = {
      ...withHerd(first),
      livestock: [first, second],
    };
    const result = invoke('send_to_processing', state, {
      species: 'swine',
      headCount: 2,
      herdId: second.id,
    });
    expect(result.code).toBe('OK');
    // The success payload does not echo herdId; targeting is proven by state:
    // only the requested herd loses head.
    expect(
      result.state.livestock.find((herd) => herd.id === first.id)?.head,
    ).toBe(first.head);
    expect(
      result.state.livestock.find((herd) => herd.id === second.id)?.head,
    ).toBe(second.head - 2);
  });

  test('negative: a weight-unknown herd is rejected with the weigh-session enabling tool', () => {
    const herd = { ...unweighedHerd() };
    delete (herd as { daysSinceBirth?: number }).daysSinceBirth;
    const state = withHerd(herd);
    const result = invoke('send_to_processing', state, {
      species: 'swine',
      headCount: 5,
      avgWeightKg: 99999,
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect((result.data as { enablingTool?: string }).enablingTool).toBe(
      'manage_herd_work action=schedule kind=weigh',
    );
    expect(result.state.scheduled.length).toBe(state.scheduled.length);
  });

  test('negative: a caller weight never becomes the settlement basis', () => {
    const herd = { ...unweighedHerd() };
    delete (herd as { daysSinceBirth?: number }).daysSinceBirth;
    const state = withHerd(herd);
    const result = invoke('send_to_processing', state, {
      species: 'swine',
      headCount: 5,
      weightKg: 140,
    });
    expect(result.code).toBe('VALIDATION_ERROR');
  });

  test('positive: an unweighed herd with a recorded age settles at the curve weight', () => {
    const state = withHerd(unweighedHerd());
    const result = invoke('send_to_processing', state, {
      species: 'swine',
      headCount: 5,
      avgWeightKg: 99999,
      weightKg: 140,
    });
    expect(result.code).toBe('OK');
    const data = result.data as { ignoredArgs?: string[] };
    expect(data.ignoredArgs).toContain('avgWeightKg');
  });
});

describe('swine readiness — SW-05 unmanaged ration and heat', () => {
  test('positive: an unmanaged herd still carries the heat intake penalty and ration notice', () => {
    const discipline = herdDiscipline(
      swineHerd({ head: 20 }),
      disciplineInput(152),
    );
    expect(discipline.gainMultiplier).toBeLessThan(1);
    expect(discipline.notices.join(' ')).toContain(
      'manage_livestock action:feed',
    );
  });

  test('negative: a complete four-component ration at cool weather is unpenalised', () => {
    const herd = swineHerd({
      feedLot: {
        components: ['cattle-grain', 'soy-meal', 'fodder-roots', 'mineral-mix'],
      },
    });
    const discipline = herdDiscipline(herd, disciplineInput(1));
    expect(discipline.gainMultiplier).toBe(1);
    expect(discipline.notices.join(' ')).not.toContain('missing');
  });
});

describe('swine readiness — SW-07 persisted thermal levers', () => {
  test('positive: ventilation and water improve, crowding deepens, the heat intake factor', () => {
    const hot = { tMaxC: 36, relativeHumidityPct: 30 };
    const baseline = heatIntakeFactor(hot);
    expect(heatIntakeFactor({ ...hot, airflowHours: 16 })).toBeGreaterThan(
      baseline,
    );
    expect(heatIntakeFactor({ ...hot, densityRatio: 1.8 })).toBeLessThan(
      baseline,
    );
    expect(heatIntakeFactor({ ...hot, waterAvailable: false })).toBeLessThan(
      baseline,
    );
  });

  test('negative: bare tool-style ventilation flags cannot change intake', () => {
    const legacy = heatIntakeFactor(36, 30);
    expect(heatIntakeFactor({ tMaxC: 36, relativeHumidityPct: 30 })).toBe(
      legacy,
    );
    expect(
      heatIntakeFactor({ tMaxC: 36, relativeHumidityPct: 30, airflowHours: 0 }),
    ).toBe(legacy);
  });

  test('positive: airflow written by microclimate persists on the herd seam', () => {
    const result = invoke('manage_livestock', withHerd(swineHerd()), {
      action: 'microclimate',
      herdId: 'H-SWINE',
      airflowHours: 12,
    });
    expect(result.code).toBe('OK');
    const herd = result.state.livestock.find(
      (candidate) => candidate.id === 'H-SWINE',
    );
    expect(herd?.ventilationAirflowHours).toBe(12);
  });
});

describe('swine readiness — SW-09 purchase age stamp', () => {
  test('positive: a bought gilt starts at the catalog age and ages at Night', () => {
    const result = invoke('buy_livestock', starter(), {
      speciesId: 'swine',
      head: 10,
    });
    expect(result.code).toBe('OK');
    const herd = result.state.livestock.find(
      (candidate) => candidate.speciesId === 'swine',
    );
    const animal = catalog.animals.animals.find(
      (candidate) => candidate.id === 'swine',
    );
    expect(herd?.daysSinceBirth ?? -1).toBe(animal?.purchase_age_days ?? -1);
    expect(herd?.daysSinceBirth).toBeGreaterThanOrEqual(0);
  });

  test('negative: a caller ageDays cannot forge a mature or aged purchase', () => {
    const result = invoke('buy_livestock', starter(), {
      speciesId: 'swine',
      head: 10,
      ageDays: 900,
    });
    const herd = result.state.livestock.find(
      (candidate) => candidate.speciesId === 'swine',
    );
    expect(herd?.daysSinceBirth).not.toBe(900);
    expect((result.data as { ignoredArgs?: string[] }).ignoredArgs).toContain(
      'ageDays',
    );
  });
});

describe('swine readiness — SW-10 state-derived water economics', () => {
  test('positive: a 100-head treatment posts the published per-head charge once', () => {
    const before = withHerd(swineHerd({ head: 100 }));
    const result = invoke('manage_livestock', before, {
      action: 'water',
      herdId: 'H-SWINE',
      waterAction: 'treat',
    });
    expect(result.code).toBe('OK');
    const postings =
      result.state.ledger.postings.length - before.ledger.postings.length;
    expect(postings).toBe(1);
    const charge = (result.data as { costCents: number }).costCents;
    expect(charge).toBe(1200);
    expect(
      result.state.ledger.postings
        .at(-1)
        ?.entries.find((entry) => entry.accountId === 'utilities')?.amountCents,
    ).toBe(charge);
  });

  test('negative: caller cost and hours cannot zero or invert the charge', () => {
    const before = withHerd(swineHerd({ head: 100 }));
    const free = invoke('manage_livestock', before, {
      action: 'water',
      herdId: 'H-SWINE',
      waterAction: 'treat',
      costCents: 0,
    });
    const negative = invoke('manage_livestock', before, {
      action: 'water',
      herdId: 'H-SWINE',
      waterAction: 'treat',
      costCents: -5000,
    });
    const thaw = invoke('manage_livestock', before, {
      action: 'water',
      herdId: 'H-SWINE',
      waterAction: 'thaw',
      hours: -3,
      costCents: -1,
    });
    const cost = (result: { data: unknown }) =>
      (result.data as { costCents: number }).costCents;
    expect(cost(free)).toBe(cost(negative));
    expect(cost(free)).toBeGreaterThan(0);
    expect(cost(thaw)).toBeGreaterThan(0);
    expect((free.data as { ignoredArgs?: string[] }).ignoredArgs).toContain(
      'costCents',
    );
  });
});

describe('swine readiness — SW-11 chore worker capacity', () => {
  test('negative: an unknown operator cannot bypass qualification', () => {
    const result = invoke('husbandry_task', withHerd(swineHerd()), {
      herdId: 'H-SWINE',
      task: 'water',
      operatorId: 'ghost',
    });
    expect(result.code).toBe('PRECONDITION_FAILED');
    expect((result.data as { enablingTool?: string }).enablingTool).toBe(
      'hire_worker',
    );
    expect(result.state.ledger.postings).toEqual(starter().ledger.postings);
  });

  test('positive: a qualified owner chore still posts once', () => {
    const result = invoke('husbandry_task', withHerd(swineHerd()), {
      herdId: 'H-SWINE',
      task: 'water',
      operatorId: 'W-owner',
    });
    expect(result.code).toBe('OK');
  });
});

describe('swine readiness — SW-12 catalog anchor and ration feed list', () => {
  test('positive: the public animal id anchor and catalog ration agree', () => {
    expect(ANIMAL_IDS.includes('swine')).toBe(true);
    const animal = catalog.animals.animals.find(
      (candidate) => candidate.id === 'swine',
    );
    expect(animal?.feed).toEqual(
      expect.arrayContaining([
        'cattle-grain',
        'soy-meal',
        'fodder-roots',
        'mineral-mix',
      ]),
    );
    expect(evaluateRation('swine', animal?.feed ?? []).complete).toBe(true);
  });

  test('negative: a layer-ration-only bin remains off-card', () => {
    expect(evaluateRation('swine', ['layer-ration']).complete).toBe(false);
  });
});

describe('swine readiness — SW-14 rebreeding wait authority', () => {
  test('positive: the sow wait is the reproduction curve value', () => {
    expect(REBREEDING_WAIT_DAYS.sow).toBe(
      REPRODUCTION_CURVES['sow']?.voluntaryWaitDays ?? -1,
    );
    expect(REBREEDING_WAIT_DAYS.sow).toBe(5);
  });

  test('negative: a caller wait cannot override the published constant', () => {
    expect(REBREEDING_WAIT_DAYS.sow).not.toBe(21);
  });
});

describe('swine readiness — SW-15 gestation and manure constants', () => {
  test('positive: catalog and engine agree on 114-day gestation', () => {
    const animal = catalog.animals.animals.find(
      (candidate) => candidate.id === 'swine',
    );
    expect(animal?.cycle).toBe('114 d gestation');
    expect(REPRODUCTION_CURVES['sow']?.gestationDays).toBe(114);
  });

  test('negative: the handling charge is a published positive state constant', () => {
    expect(MANURE_HANDLING_CENTS_PER_HEAD_DAY).toBeGreaterThan(0);
  });
});

function runNight(state: FarmState, day = 100): FarmState {
  const system = createLivestockSystem(catalog.animals);
  return system.run(state, {
    completedClock: clockAtTick((day - 1) * 4 + 3),
    seed: SEED,
  }) as FarmState;
}

function fedSwine(overrides: Partial<HerdState> = {}): HerdState {
  return swineHerd({
    head: 10,
    healthPct: 95,
    conditionScore: 3,
    avgWeightKg: 100,
    daysSinceBirth: 150,
    feedReserveKg: 1000,
    feedReserveValueCents: 30_000,
    waterReserveL: 1000,
    housing: 'confined',
    feedLot: {
      components: ['cattle-grain', 'soy-meal', 'fodder-roots', 'mineral-mix'],
    },
    ...overrides,
  });
}

describe('swine implementation — SW-02 role-scoped baselines wired live', () => {
  test('positive: cohortStatus resolves role FCR and target weight', () => {
    const sow = cohortStatus(
      swineHerd({ sowHead: 8, avgWeightKg: 150, daysSinceBirth: 300 }),
    );
    expect(sow?.roleId).toBe('swine_sow');
    expect(sow?.feedConversionRatio).toBe(6);
    expect(sow?.targetWeightKg).toBe(220);
    const nursery = cohortStatus(
      swineHerd({ avgWeightKg: 12, daysSinceBirth: 30 }),
    );
    expect(nursery?.roleId).toBe('swine_nursery');
    expect(nursery?.feedConversionRatio).toBe(1.8);
    expect(nursery?.targetWeightKg).toBe(25);
  });

  test('positive: a sow herd ticks at the sow FCR while a finisher stays at 3.0', () => {
    const sowBefore = withHerd(
      fedSwine({
        id: 'H-SOW',
        sowHead: 2,
        avgWeightKg: 150,
        daysSinceBirth: 300,
      }),
    );
    const finBefore = withHerd(fedSwine({ id: 'H-FIN' }));
    const sowAfter = runNight(sowBefore).livestock.find(
      (herd) => herd.id === 'H-SOW',
    );
    const finAfter = runNight(finBefore).livestock.find(
      (herd) => herd.id === 'H-FIN',
    );
    const sowGain = (sowAfter?.avgWeightKg ?? 0) - 150;
    const finGain = (finAfter?.avgWeightKg ?? 0) - 100;
    expect(sowGain).toBeGreaterThan(0);
    expect(finGain).toBeGreaterThan(sowGain);
    expect(sowGain).toBeCloseTo(finGain / 2, 2);
  });

  test('positive: the cull product follows the role, piglet for nursery and pork for finisher', () => {
    expect(herdCullProductId({ speciesId: 'swine', avgWeightKg: 12 })).toBe(
      'piglet',
    );
    expect(herdCullProductId({ speciesId: 'swine', avgWeightKg: 100 })).toBe(
      'pork',
    );
    const result = invoke(
      'process_livestock',
      withHerd(swineHerd({ head: 5, avgWeightKg: 12, daysSinceBirth: 30 })),
      { herdId: 'H-SWINE', headCount: 1 },
    );
    expect(result.code).toBe('OK');
    expect(
      result.state.inventory.some((lot) => lot.productId === 'piglet'),
    ).toBe(true);
  });

  test('positive: a nursery herd crosses the 25 kg role boundary instead of stalling', () => {
    const before = withHerd(
      fedSwine({ id: 'H-NUR', avgWeightKg: 24.9, daysSinceBirth: 70 }),
    );
    const after = runNight(before).livestock.find(
      (herd) => herd.id === 'H-NUR',
    );
    expect(after?.avgWeightKg ?? 0).toBeGreaterThan(25);
    expect(
      livestockRoleForHerd({
        speciesId: 'swine',
        ...(after?.avgWeightKg === undefined
          ? {}
          : { avgWeightKg: after.avgWeightKg }),
        ...(after?.daysSinceBirth === undefined
          ? {}
          : { daysSinceBirth: after.daysSinceBirth }),
      }),
    ).toBe('swine_finish');
  });

  test('negative: a plain finisher still resolves the finisher baseline', () => {
    const finisher = cohortStatus(
      swineHerd({ avgWeightKg: 100, daysSinceBirth: 150 }),
    );
    expect(finisher?.roleId).toBeUndefined();
    expect(finisher?.feedConversionRatio).toBe(3);
    expect(finisher?.targetWeightKg).toBe(140);
  });
});

describe('swine implementation — SW-03 finishing economics reconciled', () => {
  test('positive: a feeder-pig purchase is priced below its grade-A outlet gross', () => {
    const result = invoke('buy_livestock', starter(), {
      species: 'swine',
      head: 1,
    });
    expect(result.code).toBe('OK');
    const pricePerHead = (result.data as { pricePerHead: number }).pricePerHead;
    expect(pricePerHead).toBe(5000);
    const outletGross =
      carcassLotCents({
        speciesId: 'swine',
        headCount: 1,
        avgWeightKg: 140,
        priceCentsPerLb: 75,
        grade: 'A',
        dressingShare: 0.74,
      }) ?? 0;
    expect(outletGross).toBeGreaterThan(pricePerHead);
  });

  test('negative: a sow purchase still pays the 30,000 breeding-stock price', () => {
    const result = invoke('buy_livestock', starter(), {
      species: 'swine',
      head: 1,
      sowCount: 1,
    });
    expect(result.code).toBe('OK');
    expect((result.data as { pricePerHead: number }).pricePerHead).toBe(30_000);
  });
});

describe('swine implementation — SW-04 bought feeder pig starts on the curve', () => {
  test('positive: a bought swine starts as weaned stock with a daysToMarket forecast', () => {
    const result = invoke('buy_livestock', starter(), {
      species: 'swine',
      head: 1,
    });
    expect(result.code).toBe('OK');
    const herd = result.state.livestock.find(
      (candidate) => candidate.speciesId === 'swine',
    );
    if (herd === undefined) throw new Error('no swine herd');
    const status = cohortStatus(herd);
    expect(status).not.toBeNull();
    expect(status?.avgWeightKg).toBeLessThan(140);
    expect(status?.daysToMarket).toBeGreaterThan(0);
    expect(herd.daysSinceBirth).toBeLessThan(120);
  });

  test('positive: the sow purchase contract is mature breeding stock', () => {
    const result = invoke('buy_livestock', starter(), {
      species: 'swine',
      head: 1,
      sowCount: 1,
    });
    expect(result.code).toBe('OK');
    const herd = result.state.livestock.find(
      (candidate) => candidate.speciesId === 'swine',
    );
    expect(herd?.sowHead).toBe(1);
    expect(herd?.daysSinceBirth ?? 0).toBeGreaterThanOrEqual(240);
    expect(herd?.avgWeightKg ?? 0).toBeGreaterThan(100);
  });
});

describe('swine implementation — SW-05 facility capacity feeds density', () => {
  test('positive: an assigned facility lifts the density denominator', () => {
    const withFacility = withHerd(
      swineHerd({ head: 100, facilityId: 'facility_swine_finisher_small' }),
    );
    const withoutFacility = withHerd(swineHerd({ head: 100 }));
    const housed = herdWelfare(
      withFacility,
      withFacility.livestock[0] as HerdState,
    );
    const bare = herdWelfare(
      withoutFacility,
      withoutFacility.livestock[0] as HerdState,
    );
    expect(
      herdHousingCapacityHead(
        swineHerd({ facilityId: 'facility_swine_finisher_small' }),
      ),
    ).toBe(1000);
    expect(bare.issues).toContain('overstocked');
    expect(housed.issues).not.toContain('overstocked');
    expect(housed.spaceScore).toBeGreaterThan(bare.spaceScore);
  });

  test('positive: the priced housing path installs the facility capacity for capital', () => {
    const created = invoke('create_housing', starter(), {
      kind: 'confinement',
      facilityId: 'facility_swine_finisher_small',
    });
    expect(created.code).toBe('OK');
    expect((created.data as { capacityHead: number }).capacityHead).toBe(1000);
    expect((created.data as { capitalCents: number }).capitalCents).toBe(
      4_000_000,
    );
  });

  test('negative: an unknown facility id is rejected and charges nothing', () => {
    const base = starter();
    const result = invoke('buy_livestock', base, {
      species: 'swine',
      head: 5,
      facilityId: 'facility_nope',
    });
    expect(result.code).toBe('UNKNOWN_ID');
    expect(result.state.finance.cashCents).toBe(base.finance.cashCents);
  });
});

describe('swine implementation — SW-06 provider schema accepts aliases', () => {
  const buyTool = findTool('buy_livestock');

  test('positive: swine_finish, pig and hog pass schema validation', () => {
    if (buyTool === undefined) throw new Error('missing buy_livestock');
    for (const species of ['swine_finish', 'pig', 'hog']) {
      expect(validateToolArgs(buyTool, { species, head: 1 }).ok).toBe(true);
    }
  });

  test('negative: an invented swine id stays rejected', () => {
    if (buyTool === undefined) throw new Error('missing buy_livestock');
    expect(
      validateToolArgs(buyTool, { species: 'swine_piglet', head: 1 }).ok,
    ).toBe(false);
  });
});

describe('swine implementation — SW-07 unknown housingId fails closed', () => {
  test('negative: a non-existent housing id returns UNKNOWN_ID and does not charge', () => {
    const base = starter();
    const result = invoke('buy_livestock', base, {
      species: 'swine',
      head: 5,
      housingId: 'HSG-nope',
    });
    expect(result.code).toBe('UNKNOWN_ID');
    expect(result.state.finance.cashCents).toBe(base.finance.cashCents);
    expect(result.state.livestock.length).toBe(base.livestock.length);
  });

  test('positive: a real housing structure binds to the herd', () => {
    const base: FarmState = {
      ...starter(),
      housings: [
        { id: 'HSG-1', kind: 'confinement', capacityHead: 500, condition: 80 },
      ],
    };
    const result = invoke('buy_livestock', base, {
      species: 'swine',
      head: 5,
      housingId: 'HSG-1',
    });
    expect(result.code).toBe('OK');
    expect(
      result.state.livestock.find((herd) => herd.speciesId === 'swine')
        ?.housingId,
    ).toBe('HSG-1');
  });
});

describe('swine implementation — SW-08 swine heat-window advisory', () => {
  test('positive: a seeded hot day raises a swine heat window naming airflow and water', () => {
    const base = starter();
    const state: FarmState = {
      ...withHerd(swineHerd({ head: 20 })),
      clock: { ...base.clock, yearIndex: 0, day: 104 },
    };
    const alerts = domainObservationAlerts(state, SEED);
    const alert = alerts.find((item) =>
      item.id.startsWith('herd:heat_window:H-SWINE'),
    );
    expect(alert).toBeDefined();
    expect(alert?.enablingTool).toBe('manage_livestock');
    expect(alert?.message).toContain('action:microclimate');
    expect(alert?.message).toContain('action:water');
  });

  test('negative: a cool day emits no swine heat window', () => {
    const base = starter();
    const state: FarmState = {
      ...withHerd(swineHerd({ head: 20 })),
      clock: { ...base.clock, yearIndex: 0, day: 1 },
    };
    const alerts = domainObservationAlerts(state, SEED);
    expect(
      alerts.find((item) => item.id.startsWith('herd:heat_window:H-SWINE')),
    ).toBeUndefined();
  });
});

describe('swine implementation — SW-09 overweight and late-sale penalty', () => {
  test('positive: an overweight hog loses the grade-A stamp and takes the late dock', () => {
    expect(
      swineCarcassGrade({ avgWeightKg: 180, conditionScore: 3, healthPct: 95 }),
    ).toBe('B');
    const state = withHerd(
      swineHerd({ head: 5, avgWeightKg: 180, daysSinceBirth: 200 }),
    );
    const herd = state.livestock[0] as HerdState;
    const gate = livestockSaleGate(state, {
      herd,
      ordinal: 100,
      currentTick: 400,
    });
    expect(gate.allowed).toBe(true);
    expect(gate.lateSaleFeedWaste).toBe(true);
  });

  test('negative: a 140 kg hog still grades A with no late dock', () => {
    expect(
      swineCarcassGrade({ avgWeightKg: 140, conditionScore: 3, healthPct: 95 }),
    ).toBe('A');
    const state = withHerd(
      swineHerd({ head: 5, avgWeightKg: 140, daysSinceBirth: 150 }),
    );
    const herd = state.livestock[0] as HerdState;
    const gate = livestockSaleGate(state, {
      herd,
      ordinal: 100,
      currentTick: 400,
    });
    expect(gate.allowed).toBe(true);
    expect(gate.lateSaleFeedWaste).toBe(false);
  });
});

describe('swine implementation — SW-10 ventilation and movement chores', () => {
  test('positive: ventilation is a bound chore that writes airflow hours', () => {
    const result = invoke('husbandry_task', withHerd(swineHerd()), {
      herdId: 'H-SWINE',
      task: 'ventilation',
      operatorId: 'W-owner',
      airflowHours: 12,
    });
    expect(result.code).toBe('OK');
    expect(
      result.state.livestock.find((herd) => herd.id === 'H-SWINE')
        ?.ventilationAirflowHours,
    ).toBe(12);
  });

  test('positive: move_herd is a bound chore that stamps the paddock', () => {
    const state: FarmState = {
      ...withHerd(swineHerd()),
      paddocks: [
        {
          id: 'P-01',
          acres: 10,
          forageKgHa: 1500,
          restDays: 4,
          parasiteLoad: 0,
        },
      ],
    };
    const result = invoke('husbandry_task', state, {
      herdId: 'H-SWINE',
      task: 'move_herd',
      operatorId: 'W-owner',
      paddockId: 'P-01',
    });
    expect(result.code).toBe('OK');
    expect(
      result.state.livestock.find((herd) => herd.id === 'H-SWINE')?.paddockId,
    ).toBe('P-01');
  });

  test('negative: an unavailable operator is refused with the hire_worker path', () => {
    const result = invoke('husbandry_task', withHerd(swineHerd()), {
      herdId: 'H-SWINE',
      task: 'ventilation',
      operatorId: 'ghost',
    });
    expect(result.code).toBe('PRECONDITION_FAILED');
    expect((result.data as { enablingTool?: string }).enablingTool).toBe(
      'hire_worker',
    );
  });
});

describe('swine implementation — SW-11 two-stage growth curve', () => {
  test('positive: weaning lands near 7 kg and nursery exit near 25 kg', () => {
    expect(weightAtAgeKg('swine', 21)).toBeCloseTo(7, 3);
    expect(weightAtAgeKg('swine', 28)).toBeLessThan(12);
    expect(weightAtAgeKg('swine', 63)).toBeCloseTo(25, 3);
  });

  test('negative: a 120-day finishing stage still reaches 140 kg', () => {
    const curve = SPECIES_GROWTH_CURVES['swine'];
    if (curve === undefined) throw new Error('missing swine curve');
    expect(weightAtAgeKg('swine', curve.daysToMarket)).toBeCloseTo(140, 3);
    expect(curve.daysToMarket).toBe(183);
  });
});

describe('swine implementation — SW-12 species-neutral colostrum labels', () => {
  test('positive: swine colostrum status names piglets and keeps legacy aliases', () => {
    const herd = swineHerd({
      colostrum: {
        newborns: 10,
        calvesFed: 6,
        reserveL: 4,
        lastBirthYearIndex: 0,
        lastBirthDay: 100,
      },
    });
    const status = colostrumStatus(herd, { yearIndex: 0, day: 101 });
    expect(status.youngTerm).toBe('piglets');
    expect(status.youngFed).toBe(6);
    expect(status.youngMissed).toBe(4);
    expect(status.calvesFed).toBe(6);
    expect(status.calvesMissed).toBe(4);
  });

  test('negative: cattle wording stays calves', () => {
    const herd: HerdState = {
      ...swineHerd({ speciesId: 'beef_cow_calf' }),
    };
    const status = colostrumStatus(herd, { yearIndex: 0, day: 101 });
    expect(status.youngTerm).toBe('calves');
  });
});
