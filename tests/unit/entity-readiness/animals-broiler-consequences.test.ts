/** Regressions for the 05-broilers consequence audit findings F-01..F-10. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createLivestockSystem } from '../../../src/farmbench/engine/livestock.ts';
import { withinHerdIncidencePct } from '../../../src/farmbench/engine/livestock-cohorts.ts';
import {
  advanceHerdDisease,
  herdSharesWaterWith,
} from '../../../src/farmbench/engine/livestock-disease.ts';
import {
  ammoniaPpmForHerd,
  staleDisposalClock,
} from '../../../src/farmbench/engine/livestock-husbandry.ts';
import {
  meatChickenGrade,
  observedBroilerFeedConversion,
} from '../../../src/farmbench/engine/livestock-processing.ts';
import { settleMortality } from '../../../src/farmbench/engine/livestock-tick-helpers.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { placeChicks } from '../../../src/farmbench/engine/poultry.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { performSpeciesChore } from '../../../src/farmbench/engine/species-husbandry.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#animals-broiler]]
const catalog = await loadCatalogBundle();
const SEED = 'broiler-consequences';

function invoke(name: string, state: FarmState, args: Record<string, unknown>) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog, seed: SEED });
}

function broilerHerd(overrides: Partial<HerdState> = {}): HerdState {
  return {
    id: 'H-BROILER',
    speciesId: 'broiler',
    head: 300,
    valueCents: 300 * 400,
    feedReserveKg: 500,
    feedReserveValueCents: 15_000,
    waterReserveL: 500,
    healthPct: 100,
    conditionScore: 5,
    productUnits: 0,
    manureKg: 0,
    avgWeightKg: 3.5,
    daysSinceBirth: 63,
    housing: 'confined',
    ...overrides,
  };
}

function stateWith(herd: HerdState): FarmState {
  return { ...buildStartingState(catalog), livestock: [herd] };
}

function herdIn(state: FarmState, herdId = 'H-BROILER'): HerdState {
  const herd = state.livestock.find((candidate) => candidate.id === herdId);
  if (herd === undefined) throw new Error(`missing herd ${herdId}`);
  return herd;
}

function runOneNight(state: FarmState, seed: string, day: number): FarmState {
  const system = createLivestockSystem(catalog.animals);
  return system.run(state, {
    completedClock: clockAtTick((day - 1) * 4 + 3),
    seed,
  }) as FarmState;
}

describe('F-01 poultry litter feeds ammonia and is observed', () => {
  test('negative: stale poultry litter raises ammonia without register_predation', () => {
    const dirty = broilerHerd({
      speciesDetail: { kind: 'poultry', litterConditionPct: 10 },
    });
    expect(ammoniaPpmForHerd(dirty)).toBeGreaterThanOrEqual(25);
    const observed = buildObservation(stateWith(dirty), { seed: SEED });
    expect(observed.herds[0]?.ammoniaPpm ?? 0).toBeGreaterThanOrEqual(25);
  });

  test('positive: clean litter stays under the health threshold', () => {
    const clean = broilerHerd({
      speciesDetail: { kind: 'poultry', litterConditionPct: 95 },
    });
    expect(ammoniaPpmForHerd(clean)).toBeLessThan(25);
  });
});

describe('F-02 observed feed conversion reaches the meat grade', () => {
  test('positive: an observed poor FCR docks the processed lot grade', () => {
    const state = stateWith(
      broilerHerd({ batchFeedKg: 230, batchGainKg: 100 }),
    );
    expect(observedBroilerFeedConversion(herdIn(state))).toBeCloseTo(2.3, 2);
    const processed = invoke('process_livestock', state, {
      herdId: 'H-BROILER',
      headCount: 10,
      product: 'meat-chicken',
    });
    expect(processed.code).toBe('OK');
    const lot = processed.state.inventory.find(
      (candidate) => (candidate.productId as string) === 'meat-chicken',
    );
    expect(lot?.grade).toBe('B');
    expect(lot?.processingQuality?.feedConversionRatio).toBeCloseTo(2.3, 2);
    const sold = invoke('sell_product', processed.state, {
      product: 'meat-chicken',
      qty: lot?.quantity ?? 0,
      inventoryLotId: lot?.id,
    });
    expect(sold.code).toBe('OK');
    expect(
      (sold.data as { productQualityMultiplier: number })
        .productQualityMultiplier,
    ).toBeLessThan(1);
  });

  test('negative: a well-converted batch keeps grade A', () => {
    expect(
      meatChickenGrade({
        avgWeightKg: 3.5,
        healthPct: 100,
        welfareScore: 90,
        feedConversionRatio: 1.85,
      }),
    ).toBe('A');
    expect(
      meatChickenGrade({
        avgWeightKg: 3.5,
        healthPct: 100,
        welfareScore: 90,
        feedConversionRatio: 2.7,
      }),
    ).toBe('C');
  });

  test('tick persists the feed/gain accumulators', () => {
    const growing = stateWith(
      broilerHerd({ head: 300, avgWeightKg: 0.04, daysSinceBirth: 0 }),
    );
    const after = runOneNight(growing, SEED, 2);
    const herd = herdIn(after);
    expect(herd.batchFeedKg ?? 0).toBeGreaterThan(0);
    expect(herd.batchGainKg ?? 0).toBeGreaterThan(0);
  });

  test('a phase-mismatched batch accumulates a poor observed FCR', () => {
    const clock = clockAtTick(43 * 4 + 3);
    const system = createLivestockSystem(catalog.animals);
    const run = (components: string[]): HerdState => {
      const base: FarmState = {
        ...stateWith(
          broilerHerd({
            avgWeightKg: 2,
            daysSinceBirth: 43,
            feedLot: { components },
          }),
        ),
        clock,
      };
      return herdIn(
        system.run(base, {
          completedClock: clock,
          seed: 'fcr-test',
        }) as FarmState,
      );
    };
    const good = observedBroilerFeedConversion(run(['broiler-finisher']));
    const bad = observedBroilerFeedConversion(run(['broiler-starter']));
    expect(good ?? 0).toBeLessThanOrEqual(2.0);
    expect(bad ?? 0).toBeGreaterThanOrEqual(2.2);
  });
});

describe('F-03 rehome_livestock consumes the shared sale gate', () => {
  test('negative: a quarantined broiler batch cannot be rehomed', () => {
    const state = stateWith(
      broilerHerd({
        disease: {
          pathogen: 'foot_and_mouth',
          severity: 0.3,
          daysRemaining: 14,
          quarantined: true,
        },
      }),
    );
    const reported = invoke('manage_livestock', state, {
      action: 'report_disease',
      herdId: 'H-BROILER',
      pathogen: 'foot_and_mouth',
    });
    expect(reported.code).toBe('OK');
    const rehome = invoke('rehome_livestock', reported.state, {
      herdId: 'H-BROILER',
      headCount: 10,
    });
    expect(rehome.code).toBe('QUARANTINE_BLOCK');
    expect(herdIn(rehome.state).head).toBe(300);
    expect(rehome.state.ledger.postings.length).toBe(
      reported.state.ledger.postings.length,
    );
  });

  test('positive: a clean batch rehomes once and settles the fee', () => {
    const state = stateWith(broilerHerd());
    const rehome = invoke('rehome_livestock', state, {
      herdId: 'H-BROILER',
      headCount: 10,
    });
    expect(rehome.code).toBe('OK');
    expect(herdIn(rehome.state).head).toBe(290);
  });
});

describe('F-04 placement resets an emptied broiler batch age and FCR', () => {
  const batch = {
    id: 'BATCH-H-BROILER-0-1-1',
    kind: 'broilers' as const,
    phase: 'rearing' as const,
    eggsSet: 100,
    hatched: 100,
    birdCount: 0,
  };
  const cycle = {
    batches: [batch],
    incubatorCapacityEggs: 500,
    moltCount: 0,
  };

  test('positive: new chicks start at day zero on an emptied herd', () => {
    const emptied = broilerHerd({
      head: 0,
      daysSinceBirth: 63,
      avgWeightKg: 3.5,
      batchFeedKg: 500,
      batchGainKg: 250,
      poultryCycle: cycle,
    });
    const placed = placeChicks(
      stateWith(emptied),
      'H-BROILER',
      batch.id,
      clockAtTick(1),
    );
    expect(placed.ok).toBe(true);
    if (!placed.ok) throw new Error('placement should succeed');
    const herd = herdIn(placed.state);
    expect(herd.daysSinceBirth).toBe(0);
    expect(herd.avgWeightKg).toBeCloseTo(0.04, 5);
    expect(herd.batchFeedKg).toBe(0);
    expect(herd.batchGainKg).toBe(0);
  });

  test('negative: a live flock keeps its oldest age and weighted weight', () => {
    const live = broilerHerd({
      head: 50,
      daysSinceBirth: 30,
      avgWeightKg: 1.5,
      poultryCycle: cycle,
    });
    const placed = placeChicks(
      stateWith(live),
      'H-BROILER',
      batch.id,
      clockAtTick(1),
    );
    expect(placed.ok).toBe(true);
    if (!placed.ok) throw new Error('placement should succeed');
    const herd = herdIn(placed.state);
    expect(herd.daysSinceBirth).toBe(30);
    expect(herd.avgWeightKg ?? 0).toBeGreaterThan(0.04);
  });
});

describe('F-05 natural poultry HPAI draw is ruleset-gated', () => {
  const hpaiSeed = 'broiler-hpai-126262';
  const diseaseInput = {
    seed: hpaiSeed,
    day: 100,
    yearIndex: 0,
    phase: 'night',
    densityRatio: 300 / 2500,
    ranging: false,
  };

  test('realism_v1 can receive the natural HPAI draw', () => {
    const result = advanceHerdDisease(broilerHerd(), {
      ...diseaseInput,
      poultryHpaiDrawEnabled: true,
    });
    expect(result.herd.disease?.pathogen).toBe('high_path_ai');
  });

  test('a run without the realism_v1 ruleset gets no HPAI draw', () => {
    const result = advanceHerdDisease(broilerHerd(), {
      ...diseaseInput,
      poultryHpaiDrawEnabled: false,
    });
    expect(result.herd.disease?.pathogen).not.toBe('high_path_ai');
  });

  test('live tick gates the natural draw and HPAI depopulation on the run config', () => {
    const clock = clockAtTick((100 - 1) * 4 + 3);
    const system = createLivestockSystem(catalog.animals);
    const base: FarmState = {
      ...stateWith(broilerHerd()),
      clock,
    };
    const without = system.run(base, {
      completedClock: clock,
      seed: hpaiSeed,
    }) as FarmState;
    expect(without.livestock[0]?.disease?.pathogen).not.toBe('high_path_ai');
    expect(
      without.notices.some((notice) => notice.code === 'DEPOPULATION_ORDER'),
    ).toBe(false);
    const withConfig = system.run(
      { ...base, runConfig: { rulesetId: 'realism_v1' } },
      { completedClock: clock, seed: hpaiSeed },
    ) as FarmState;
    expect(
      withConfig.livestock.find((herd) => herd.speciesId === 'broiler'),
    ).toBeUndefined();
    expect(
      withConfig.notices.some((notice) => notice.code === 'DEPOPULATION_ORDER'),
    ).toBe(true);
    expect(
      withConfig.notices.some(
        (notice) => notice.code === 'HPAI_MORTALITY_SURGE',
      ),
    ).toBe(true);
    expect(
      withConfig.ledger.postings.some((posting) =>
        posting.memo.startsWith('Depopulation indemnity:'),
      ),
    ).toBe(true);
  });
});

describe('F-06 confined flocks share water/air contact', () => {
  const first = { id: 'H-A', housingId: 'HOUSE-1', head: 300 };
  const second = { id: 'H-B', housingId: 'HOUSE-1', head: 300 };
  const other = { id: 'H-C', housingId: 'HOUSE-2', head: 300 };

  test('positive: two live flocks in one house couple', () => {
    expect(herdSharesWaterWith(first, [first, second])).toBe(true);
  });

  test('negative: separate houses stay independent', () => {
    expect(herdSharesWaterWith(first, [first, other])).toBe(false);
  });
});

describe('F-07 mortality_pickup clears the disposal clock and deadstock', () => {
  test('positive: pickup records dispose and retires dead individuals', () => {
    const deadMovement = {
      id: 'MV-DEATH-1',
      kind: 'death' as const,
      head: 1,
      yearIndex: 0,
      day: 1,
      premisesId: 'PREM-H-BROILER',
    };
    const herd = broilerHerd({
      head: 299,
      movements: [deadMovement],
      individuals: [
        { id: 'A-1', herdId: 'H-BROILER', status: 'dead' as const },
        { id: 'A-2', herdId: 'H-BROILER', status: 'active' as const },
      ],
    });
    const state = stateWith(herd);
    const clock = clockAtTick((5 - 1) * 4 + 1);
    expect(staleDisposalClock(herd, 5)).not.toBeNull();
    const picked = performSpeciesChore(
      { ...state, clock },
      'H-BROILER',
      'mortality_pickup',
      clock,
    );
    expect(picked.ok).toBe(true);
    if (!picked.ok) throw new Error('pickup should succeed');
    const after = herdIn(picked.state);
    expect(
      after.care?.recentTasks.some((task) => task.task === 'dispose'),
    ).toBe(true);
    expect(after.movements?.[0]?.disposedYearIndex).toBe(clock.yearIndex);
    expect(after.individuals?.map((animal) => animal.id)).toEqual(['A-2']);
    expect(staleDisposalClock(after, 5)).toBeNull();
  });

  test('negative: a second pickup on the same day is refused', () => {
    const state = stateWith(broilerHerd());
    const clock = clockAtTick(1);
    const first = performSpeciesChore(
      { ...state, clock },
      'H-BROILER',
      'mortality_pickup',
      clock,
    );
    expect(first.ok).toBe(true);
    if (!first.ok) throw new Error('first pickup should succeed');
    const second = performSpeciesChore(
      first.state,
      'H-BROILER',
      'mortality_pickup',
      clock,
    );
    expect(second.ok).toBe(false);
    if (second.ok) throw new Error('second pickup should refuse');
    expect(second.code).toBe('PRECONDITION_FAILED');
  });
});

describe('F-08 mortality bands receive crowding/thermal/disease/age', () => {
  const baseline = {
    speciesId: 'broiler',
    avgWeightKg: 3.5,
    ageDays: 30,
    night: true,
    nextHealthPct: 100,
    headAfterFox: 2500,
    conditionScore: 5,
    feedSufficiency: 1,
    waterSufficiency: 1,
    livestockCoverFactor: 1,
    thermalMortality: 0,
    diseaseMortality: 0,
    mastitisMortality: 0,
    deficiency: 0,
    neonatalMortality: 0,
    grazingMortality: 0,
    overstock: 0,
    hazardMortality: 0,
    dMortality: 0,
    tickMortalityDebt: 0,
  };

  test('positive: crowding and thermal stress raise nightly mortality', () => {
    const quiet = settleMortality(baseline);
    const crowded = settleMortality({
      ...baseline,
      overcrowding: 1,
      thermalStress: 1,
      diseaseSeverity: 0.4,
    });
    expect(crowded.mortalityHeadLost).toBeGreaterThan(quiet.mortalityHeadLost);
  });

  test('negative: a healthy low-density flock keeps the baseline rate', () => {
    const quiet = settleMortality({
      ...baseline,
      headAfterFox: 1200,
      overcrowding: 0.48,
    });
    expect(quiet.dailyLossRate).toBeCloseTo(0.0002, 5);
  });

  test('tick price differs between a full pen and a light pen', () => {
    const full = runOneNight(
      stateWith(
        broilerHerd({
          head: 2500,
          valueCents: 2500 * 400,
          feedReserveKg: 10_000,
          waterReserveL: 10_000,
        }),
      ),
      SEED,
      10,
    );
    const light = runOneNight(
      stateWith(
        broilerHerd({
          head: 1200,
          valueCents: 1200 * 400,
          feedReserveKg: 10_000,
          waterReserveL: 10_000,
        }),
      ),
      SEED,
      10,
    );
    expect(2500 - herdIn(full).head).toBeGreaterThanOrEqual(
      1200 - herdIn(light).head,
    );
  });
});

describe('F-09 processor slot booking refuses over capacity', () => {
  test('positive: a second delivery over the day cap is refused', () => {
    const firstHerd = broilerHerd({ id: 'H-A' });
    const secondHerd = broilerHerd({
      id: 'H-B',
      valueCents: 300 * 400,
    });
    const state: FarmState = {
      ...buildStartingState(catalog),
      livestock: [firstHerd, secondHerd],
    };
    const first = invoke('send_to_processing', state, {
      species: 'broiler',
      herdId: 'H-A',
      headCount: 300,
      pickupDay: state.clock.day,
    });
    expect(first.code).toBe('OK');
    const second = invoke('send_to_processing', first.state, {
      species: 'broiler',
      herdId: 'H-B',
      headCount: 300,
      pickupDay: state.clock.day,
    });
    expect(['NO_DELIVERY_SLOT', 'DELIVERY_REJECTED']).toContain(second.code);
  });
});

describe('F-10 deterministic single-bird sickness seam', () => {
  test('positive: sourceAnimal seeds within-herd prevalence and spreads', () => {
    const state = stateWith(broilerHerd({ head: 300 }));
    const reported = invoke('manage_livestock', state, {
      action: 'report_disease',
      herdId: 'H-BROILER',
      pathogen: 'enteric',
      sourceAnimal: 1,
    });
    expect(reported.code).toBe('OK');
    const herd = herdIn(reported.state);
    expect(herd.disease?.withinHerdPrevalencePct).toBeCloseTo(0.333, 2);
    const spread = advanceHerdDisease(herd, {
      seed: SEED,
      day: 2,
      yearIndex: 0,
      phase: 'night',
      densityRatio: 300 / 2500,
      ranging: false,
    });
    expect(
      spread.herd.disease?.withinHerdPrevalencePct ?? 0,
    ).toBeGreaterThanOrEqual(herd.disease?.withinHerdPrevalencePct ?? 0);
    expect(
      withinHerdIncidencePct({
        prevalencePct: herd.disease?.withinHerdPrevalencePct ?? 0,
        head: 300,
        densityRatio: 1.12,
        draw: 0.5,
      }),
    ).toBeGreaterThan(0);
  });

  test('negative: reportable HPAI stays gated on a clean herd', () => {
    const state = stateWith(broilerHerd());
    const reported = invoke('manage_livestock', state, {
      action: 'report_disease',
      herdId: 'H-BROILER',
      pathogen: 'high_path_ai',
      sourceAnimal: 1,
    });
    expect(reported.code).toBe('PRECONDITION_FAILED');
  });
});
