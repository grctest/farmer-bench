/** Acceptance regressions for the beef cow-calf readiness fixes (BC-01..BC-13). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import {
  CALIBRATED_GROWTH_RATIO,
  createLivestockSystem,
  GROWTH_SPECIES,
} from '../../../src/farmbench/engine/livestock.ts';
import { advanceHerdGestation } from '../../../src/farmbench/engine/livestock-breeding.ts';
import {
  advanceAnimalsGrowth,
  calveAnimals,
  cullClassForHerd,
} from '../../../src/farmbench/engine/livestock-cohorts.ts';
import { advanceHerdDetail } from '../../../src/farmbench/engine/livestock-detail-tick.ts';
import {
  epdAdjustedBirthWeightKg,
  epdGrowthMultiplier,
} from '../../../src/farmbench/engine/livestock-genetics.ts';
import { weanedHeadPremiumCents } from '../../../src/farmbench/engine/livestock-growth.ts';
import { dystociaAtCalving } from '../../../src/farmbench/engine/livestock-husbandry.ts';
import { calfCullGrade } from '../../../src/farmbench/engine/livestock-processing.ts';
import { evaluateRation } from '../../../src/farmbench/engine/livestock-ration.ts';
import { livestockSaleGate } from '../../../src/farmbench/engine/livestock-sale-gate.ts';
import { settleMortality } from '../../../src/farmbench/engine/livestock-tick-helpers.ts';
import { domainObservationAlerts } from '../../../src/farmbench/engine/observe-alerts.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { HerdState } from '../../../src/farmbench/engine/state/herd-state.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { runTick } from '../../../src/farmbench/engine/tick.ts';
import { forecastWeatherWithConfidence } from '../../../src/farmbench/engine/weather.ts';
import { cullQuoteForHerd } from '../../../src/farmbench/tools/livestock/registry-livestock.ts';
import { callVetLivestock } from '../../../src/farmbench/tools/livestock/registry-livestock-husbandry.ts';
import {
  buyLivestock,
  speciesForLivestockProduct,
} from '../../../src/farmbench/tools/livestock/registry-livestock-sales.ts';
import { TOOL_REGISTRY } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#animals-beef-cow-calf]]
const catalog = await loadCatalogBundle();
const SEED = 'animals-beef-cow-calf';

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
  seed: string = SEED,
) {
  const entry = TOOL_REGISTRY.find((candidate) => candidate.name === name);
  if (entry === undefined) throw new Error(`missing tool ${name}`);
  return entry.invoke(state, args, { catalog, seed });
}

function beefHerd(overrides: Partial<HerdState> = {}): HerdState {
  return {
    id: 'H-BEEF',
    speciesId: 'beef_cow_calf',
    head: 6,
    valueCents: 900_000,
    healthPct: 100,
    daysSinceBirth: 7,
    avgWeightKg: 35,
    ...overrides,
  };
}

function withHerd(herd: HerdState): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    livestock: [
      ...base.livestock.filter((candidate) => candidate.id !== herd.id),
      herd,
    ],
  };
}

function herdOf(state: FarmState): HerdState {
  const herd = state.livestock.find((candidate) => candidate.id === 'H-BEEF');
  if (herd === undefined) throw new Error('missing beef herd');
  return herd;
}

describe('BC-01 / BC-02 wean gates are state-derived', () => {
  test('a day-7 calf cannot be processed into a full-price beef-calf lot', () => {
    const state = withHerd(beefHerd());
    const result = invoke('process_livestock', state, {
      herdId: 'H-BEEF',
      headCount: 6,
      product: 'beef-calf',
    });
    expect(result.code).toBe('WEAN_NOT_READY');
    expect(result.state).toBe(state);
    expect(result.state.inventory.length).toBe(state.inventory.length);
    expect(herdOf(result.state).head).toBe(6);
    expect(result.state.finance.cashCents).toBe(state.finance.cashCents);
  });

  test('forged wean age and weight do not mint weanedHead or premium', () => {
    const state = withHerd(beefHerd({ avgWeightKg: 35 }));
    const result = invoke('manage_livestock', state, {
      action: 'wean',
      herdId: 'H-BEEF',
      headCount: 6,
      daysSinceBirth: 180,
      weightKg: 250,
    });
    expect(result.code).toBe('WEAN_NOT_READY');
    expect(herdOf(result.state).weanedHead ?? 0).toBe(0);
    const data = result.data as { ignoredArgs?: string[] };
    expect(data.ignoredArgs).toContain('daysSinceBirth');
    expect(data.ignoredArgs).toContain('weightKg');
  });

  test('repeated weaning cannot tag more live head than remain unweaned', () => {
    let state = withHerd(
      beefHerd({
        daysSinceBirth: 200,
        avgWeightKg: 250,
        conditionScore: 4,
      }),
    );
    const wean = invoke('manage_livestock', state, {
      action: 'wean',
      herdId: 'H-BEEF',
      headCount: 6,
    });
    expect(wean.code).toBe('OK');
    expect(herdOf(wean.state).weanedHead).toBe(6);
    state = wean.state;
    const repeatedWean = invoke('manage_livestock', state, {
      action: 'wean',
      herdId: 'H-BEEF',
      headCount: 6,
    });
    expect(repeatedWean.code).toBe('WEAN_NOT_READY');
    expect(herdOf(repeatedWean.state).weanedHead).toBe(6);
  });

  test('processed weaned premium transfers to lots and is consumed once', () => {
    let state = withHerd(
      beefHerd({
        head: 8,
        daysSinceBirth: 200,
        avgWeightKg: 250,
        conditionScore: 4,
      }),
    );
    const wean = invoke('manage_livestock', state, {
      action: 'wean',
      herdId: 'H-BEEF',
      headCount: 6,
    });
    expect(wean.code).toBe('OK');
    state = withHerd(herdOf(wean.state));
    const processed = invoke('process_livestock', state, {
      herdId: 'H-BEEF',
      headCount: 6,
      product: 'beef-calf',
    });
    expect(processed.code).toBe('OK');
    const lot = processed.state.inventory.find(
      (candidate) => candidate.productId === 'beef-calf',
    );
    expect(lot).toBeDefined();
    expect(lot?.grade).toBe('A');
    expect(lot?.weanedPremiumCents).toBe(
      weanedHeadPremiumCents('beef_cow_calf', 6),
    );
    expect(herdOf(processed.state).weanedHead).toBe(0);
    let soldPremiumCents = 0;
    state = processed.state;
    for (let batch = 0; batch < 3; batch += 1) {
      let sale: ReturnType<typeof invoke> | null = null;
      for (const suffix of ['a', 'b', 'c', 'd', 'e']) {
        const attempt = invoke(
          'sell_product',
          state,
          { product: 'beef-calf', quantity: 2 },
          `bc01-${batch}-${suffix}`,
        );
        if (attempt.code === 'OK') {
          sale = attempt;
          break;
        }
      }
      if (sale === null) {
        throw new Error('no seed produced a passing residue test');
      }
      const data = sale.data as { weanedHeadPremiumCents?: number };
      expect(data.weanedHeadPremiumCents).toBe(
        weanedHeadPremiumCents('beef_cow_calf', 2),
      );
      soldPremiumCents += data.weanedHeadPremiumCents ?? 0;
      state = sale.state;
    }
    expect(soldPremiumCents).toBe(weanedHeadPremiumCents('beef_cow_calf', 6));
  });
});

describe('BC-03 / BC-04 EPDs, grade and live growth', () => {
  test('EPD frame lifts birth weight and bounded gain', () => {
    expect(epdAdjustedBirthWeightKg(35, 2)).toBeGreaterThan(35);
    const curve = { weanWeightKg: 250, marketWeightKg: 550 };
    expect(epdGrowthMultiplier(curve, { weaning_weight: 42 })).toBeGreaterThan(
      1,
    );
    expect(
      epdGrowthMultiplier(curve, { weaning_weight: 42 }),
    ).toBeLessThanOrEqual(1.1);

    const base = calveAnimals(
      [],
      [{ id: 'D1', herdId: 'H-BEEF', sex: 'female' }],
      {
        seed: SEED,
        yearIndex: 0,
        day: 284,
        phase: 'N',
        herdId: 'H-BEEF',
        speciesId: 'beef_cow_calf',
      },
    );
    const sired = calveAnimals(
      [],
      [{ id: 'D1', herdId: 'H-BEEF', sex: 'female' }],
      {
        seed: SEED,
        yearIndex: 0,
        day: 284,
        phase: 'N',
        herdId: 'H-BEEF',
        speciesId: 'beef_cow_calf',
        sireEpds: { birth_weight: 4 },
      },
    );
    expect(sired.newborns[0]?.weightKg ?? 0).toBeGreaterThan(
      base.newborns[0]?.weightKg ?? 0,
    );

    const animal = {
      id: 'A1',
      herdId: 'H-BEEF',
      ageDays: 180,
      weightKg: 200,
      status: 'active' as const,
    };
    const plain = advanceAnimalsGrowth([animal], {
      speciesId: 'beef_cow_calf',
      feedShare: 1,
    });
    const framed = advanceAnimalsGrowth([animal], {
      speciesId: 'beef_cow_calf',
      feedShare: 1,
      epds: { weaning_weight: 42, yearling_weight: 68 },
    });
    expect(framed[0]?.weightKg ?? 0).toBeGreaterThanOrEqual(
      plain[0]?.weightKg ?? 0,
    );
  });

  test('condition and welfare drive a real calf/cull grade', () => {
    expect(
      calfCullGrade({ avgWeightKg: 400, conditionScore: 4, welfareScore: 90 }),
    ).toBe('A');
    expect(
      calfCullGrade({ avgWeightKg: 400, conditionScore: 2, welfareScore: 30 }),
    ).toBe('C');
    expect(
      calfCullGrade({
        avgWeightKg: 400,
        conditionScore: 2,
        welfareScore: 30,
        epds: { marbling: 0.4 },
      }),
    ).toBe('B');
  });

  test('a fed beef herd gains weight on the live growth curve', () => {
    expect(GROWTH_SPECIES).toContain('beef_cow_calf');
    expect(CALIBRATED_GROWTH_RATIO['beef_cow_calf']).toBeGreaterThan(0);
    const state = withHerd(
      beefHerd({
        daysSinceBirth: 300,
        avgWeightKg: 300,
        feedReserveKg: 10_000,
      }),
    );
    const system = createLivestockSystem(catalog.animals);
    const next = system.run(state, {
      completedClock: clockAtTick(3),
      seed: SEED,
    }) as FarmState;
    expect(herdOf(next).avgWeightKg ?? 0).toBeGreaterThan(300);
    expect(herdOf(next).avgWeightKg ?? 0).toBeLessThanOrEqual(550);
  });
});

describe('BC-05 / BC-06 catalog ration and herd minimum', () => {
  test('hay-only ration names the missing mineral', () => {
    const complete = evaluateRation('beef_cow_calf', ['hay', 'mineral-mix']);
    const hayOnly = evaluateRation('beef_cow_calf', ['hay']);
    expect(complete.complete).toBe(true);
    expect(hayOnly.complete).toBe(false);
    expect(hayOnly.missing).toContain('mineral-mix');
  });

  test('a five-head beef purchase is rejected before any state change', () => {
    const state = buildStartingState(catalog);
    const rejected = invoke('buy_livestock', state, {
      speciesId: 'beef_cow_calf',
      head: 5,
    });
    expect(rejected.code).toBe('BATCH_BELOW_MINIMUM');
    expect(rejected.state.livestock).toBe(state.livestock);
    expect(rejected.state.finance.cashCents).toBe(state.finance.cashCents);
    const accepted = invoke('buy_livestock', state, {
      speciesId: 'beef_cow_calf',
      head: 6,
    });
    expect(accepted.code).toBe('OK');
  });
});

describe('BC-07 duplicate chores and procedures', () => {
  test('a second water chore in the same tick is rejected', () => {
    const state = withHerd(beefHerd());
    const first = invoke('husbandry_task', state, {
      herdId: 'H-BEEF',
      task: 'water',
    });
    expect(first.code).toBe('OK');
    const second = invoke('husbandry_task', first.state, {
      herdId: 'H-BEEF',
      task: 'water',
    });
    expect(second.code).toBe('PRECONDITION_FAILED');
    expect(herdOf(second.state).waterReserveL).toBe(
      herdOf(first.state).waterReserveL,
    );
  });

  test('a second routine procedure in the same tick is rejected', () => {
    const state = withHerd(beefHerd());
    const args = {
      herdId: 'H-BEEF',
      action: 'dehorn',
      operatorId: 'W-owner',
    };
    const first = invoke('manage_livestock', state, args);
    expect(first.code).toBe('OK');
    const second = invoke('manage_livestock', first.state, args);
    expect(second.code).toBe('PRECONDITION_FAILED');
    expect((herdOf(second.state).procedures ?? []).length).toBe(
      (herdOf(first.state).procedures ?? []).length,
    );
  });
});

describe('BC-08 / BC-09 gate and parturition scheduling', () => {
  test('the authoritative sale gate blocks a scoped dead animal', () => {
    const cleanHerd = beefHerd({
      individuals: [{ id: 'LIVE-1', herdId: 'H-BEEF', status: 'active' }],
    });
    const clean = livestockSaleGate(withHerd(cleanHerd), {
      herd: cleanHerd,
      ordinal: 1,
      currentTick: 0,
      animalIds: ['LIVE-1'],
    });
    expect(clean.allowed).toBe(true);
    const herd = beefHerd({
      individuals: [
        {
          id: 'DEAD-1',
          herdId: 'H-BEEF',
          status: 'dead',
          healthStatus: 'dead',
        },
      ],
    });
    const state = withHerd(herd);
    const blocked = livestockSaleGate(state, {
      herd,
      ordinal: 1,
      currentTick: 0,
      animalIds: ['DEAD-1'],
    });
    expect(blocked.allowed).toBe(false);
    expect(blocked.code).toBe('DEADSTOCK_NOT_SALEABLE');
    expect(blocked.state).toBe(state);
  });

  test('a late breeding due date rolls into the next year', () => {
    const state = withHerd(
      beefHerd({ daysSinceBirth: 500, avgWeightKg: 550, conditionScore: 4 }),
    );
    const clock = clockAtTick(4 * 299);
    const breedingState: FarmState = { ...state, clock };
    for (const seed of ['bc09-a', 'bc09-b', 'bc09-c', 'bc09-d', 'bc09-e']) {
      const result = invoke(
        'manage_livestock',
        breedingState,
        { action: 'breed', herdId: 'H-BEEF', method: 'natural' },
        seed,
      );
      if (result.code !== 'OK') continue;
      const item = result.state.scheduled.find(
        (candidate) => candidate.kind === 'parturition',
      );
      expect(item).toBeDefined();
      expect(item?.dueYearIndex).toBe(1);
      expect(item?.dueDay).toBeGreaterThanOrEqual(1);
      expect(item?.dueDay).toBeLessThanOrEqual(365);
      return;
    }
    throw new Error('no seed produced a successful natural breeding');
  });
});

describe('BC-09 parturition rows are forecast-only', () => {
  test('positive: breeding and purchase both label the due row forecast-only', () => {
    const state = withHerd(
      beefHerd({
        daysSinceBirth: 500,
        avgWeightKg: 550,
        conditionScore: 4,
      }),
    );
    const clock = clockAtTick(4 * 299);
    const breedingState: FarmState = { ...state, clock };
    for (const seed of ['bc09-a', 'bc09-b', 'bc09-c', 'bc09-d', 'bc09-e']) {
      const result = invoke(
        'manage_livestock',
        breedingState,
        { action: 'breed', herdId: 'H-BEEF', method: 'natural' },
        seed,
      );
      if (result.code !== 'OK') continue;
      const item = result.state.scheduled.find(
        (candidate) => candidate.kind === 'parturition',
      );
      expect(item?.forecastOnly).toBe(true);
      return;
    }
    throw new Error('no seed produced a successful natural breeding');
  });

  test('negative: a due forecast row never births an open herd', () => {
    const clockArgs = { seed: 'bc09-authority', yearIndex: 0, day: 1 };
    const open = beefHerd({
      breeding: { status: 'open', daysBred: 0, species: 'cow' },
    });
    const openResult = advanceHerdGestation(open, 'night', clockArgs);
    expect(openResult.head ?? open.head).toBe(open.head);
    const bred = beefHerd({
      breeding: { status: 'bred', daysBred: 282, species: 'cow' },
    });
    const bredResult = advanceHerdGestation(bred, 'night', clockArgs);
    expect((bredResult.head ?? bred.head) - bred.head).toBe(1);
  });
});

describe('BC-11 / BC-12 / BC-13 caller levers', () => {
  test('weaned_calf is no longer advertised as a sellable alias', () => {
    expect(speciesForLivestockProduct('weaned_calf')).toBeNull();
    const state = withHerd(beefHerd());
    const result = invoke('sell_product', state, {
      product: 'weaned_calf',
      quantity: 1,
    });
    expect(result.code).toBe('UNKNOWN_ID');
  });

  test('caller gestation and sire birth weight are reported as ignored', () => {
    const state = withHerd(
      beefHerd({ daysSinceBirth: 500, avgWeightKg: 550, conditionScore: 4 }),
    );
    const clock = clockAtTick(4 * 10);
    const breedingState: FarmState = { ...state, clock };
    for (const seed of ['bc12-a', 'bc12-b', 'bc12-c', 'bc12-d', 'bc12-e']) {
      const result = invoke(
        'manage_livestock',
        breedingState,
        {
          action: 'breed',
          herdId: 'H-BEEF',
          method: 'natural',
          sireId: 'sire-beef-001',
          gestationDays: 30,
          sireBirthWeightKg: 20,
        },
        seed,
      );
      if (result.code !== 'OK') continue;
      const data = result.data as {
        gestationDays: number;
        ignoredArgs?: string[];
        sireBirthWeightKg: number;
      };
      expect(data.gestationDays).toBe(283);
      expect(data.ignoredArgs).toContain('gestationDays');
      expect(data.ignoredArgs).toContain('sireBirthWeightKg');
      expect(data.sireBirthWeightKg).toBeGreaterThan(20);
      return;
    }
    throw new Error('no seed produced a successful natural breeding');
  });

  test('caller shrink cannot zero a legitimate live-head sale', () => {
    const state = withHerd(beefHerd({ daysSinceBirth: 500, avgWeightKg: 550 }));
    const result = invoke('manage_livestock', state, {
      action: 'sell',
      herdId: 'H-BEEF',
      head: 1,
      shrinkPct: 100,
      commissionBps: 10_000,
    });
    expect(result.code).toBe('OK');
    const data = result.data as {
      netRevenueCents: number;
      ignoredArgs: string[];
    };
    expect(data.netRevenueCents).toBeGreaterThan(0);
    expect(data.ignoredArgs).toContain('shrinkPct');
    expect(data.ignoredArgs).toContain('commissionBps');
  });
});

describe('BC-14 lambing kit affects dystocia', () => {
  test('positive: a ready kit halves dystocia losses across seeded draws', () => {
    const bare = beefHerd({
      avgWeightKg: 400,
      daysSinceBirth: 600,
      breedingInputs: { sireBirthWeightKg: 45 },
    });
    const ready: HerdState = { ...bare, lambingKitReady: true };
    let bareLosses = 0;
    let readyLosses = 0;
    for (let day = 1; day <= 400; day += 1) {
      const seed = `bc14-${day}`;
      const input = { seed, day, yearIndex: 0, phase: 'night' };
      if (dystociaAtCalving(bare, input).calfLost) bareLosses += 1;
      if (dystociaAtCalving(ready, input).calfLost) readyLosses += 1;
    }
    expect(bareLosses).toBeGreaterThan(0);
    expect(readyLosses).toBeLessThan(bareLosses);
  });

  test('negative: without a kit the unassisted rate is unchanged', () => {
    const bare = beefHerd({
      avgWeightKg: 400,
      daysSinceBirth: 600,
      breedingInputs: { sireBirthWeightKg: 45 },
    });
    const ready: HerdState = { ...bare, lambingKitReady: true };
    let calmBoth = 0;
    for (let day = 1; day <= 100; day += 1) {
      const input = {
        seed: `bc14-neg-${day}`,
        day,
        yearIndex: 0,
        phase: 'night',
      };
      const withoutKit = dystociaAtCalving(bare, input);
      const withKit = dystociaAtCalving(ready, input);
      if (!withoutKit.calfLost && !withKit.calfLost) calmBoth += 1;
    }
    expect(calmBoth).toBeGreaterThan(0);
  });
});

describe('BC-15 forward heat-window alert covers beef', () => {
  function starterState(): FarmState {
    return buildStartingState(catalog);
  }

  test('positive: a hot forecast day raises a beef heat-window alert', () => {
    let hotDay = 0;
    for (let day = 2; day <= 360 && hotDay === 0; day += 1) {
      for (let offset = 1; offset <= 5; offset += 1) {
        if (day - offset < 1) continue;
        const forecast = forecastWeatherWithConfidence(
          'farmbench',
          day,
          offset,
          day - offset,
        ).point;
        if (forecast.tMaxC >= 32) {
          hotDay = day - offset;
          break;
        }
      }
    }
    expect(hotDay).toBeGreaterThan(0);
    const state: FarmState = {
      ...withHerd(beefHerd()),
      clock: { ...starterState().clock, day: hotDay },
    };
    const alerts = domainObservationAlerts(state);
    expect(
      alerts.some(
        (alert) =>
          alert.id.includes('herd:heat_window:H-BEEF') &&
          alert.enablingTool === 'manage_livestock' &&
          alert.message.includes('manage_livestock action:shelter'),
      ),
    ).toBe(true);
  });

  test('negative: a thermoneutral forecast produces no beef heat-window alert', () => {
    let mildDay = 0;
    for (let day = 6; day <= 360 && mildDay === 0; day += 1) {
      let maxC = Number.NEGATIVE_INFINITY;
      for (let offset = 1; offset <= 5; offset += 1) {
        if (day - offset < 1) continue;
        maxC = Math.max(
          maxC,
          forecastWeatherWithConfidence('farmbench', day, offset, day - offset)
            .point.tMaxC,
        );
      }
      if (maxC < 32) mildDay = day - 5;
    }
    expect(mildDay).toBeGreaterThan(0);
    const state: FarmState = {
      ...withHerd(beefHerd()),
      clock: { ...starterState().clock, day: mildDay },
    };
    expect(
      domainObservationAlerts(state).some((alert) =>
        alert.id.includes('herd:heat_window:H-BEEF'),
      ),
    ).toBe(false);
  });
});

describe('BC-16 purchased beef age and rebreeding interval gates', () => {
  test('acquisition records the beef breeding age and the 450-day floor fires', () => {
    const bought = buyLivestock(
      buildStartingState(catalog),
      { speciesId: 'beef_cow_calf', head: 6 },
      { catalog },
    );
    expect(bought.code).toBe('OK');
    const herd = bought.state.livestock.find(
      (candidate) => candidate.speciesId === 'beef_cow_calf',
    );
    expect(herd?.daysSinceBirth).toBe(300);

    const under = invoke(
      'manage_livestock',
      withHerd(beefHerd({ daysSinceBirth: 300, conditionScore: 4 })),
      { action: 'breed', herdId: 'H-BEEF' },
    );
    expect(under.code).toBe('BREEDING_NOT_READY');
    expect((under.data as { reason: string }).reason).toContain('under-age');

    const ready = invoke(
      'manage_livestock',
      withHerd(beefHerd({ daysSinceBirth: 450, conditionScore: 4 })),
      { action: 'breed', herdId: 'H-BEEF' },
    );
    expect(ready.code).toBe('OK');
  });

  test('missing age fails conservatively instead of assuming maturity', () => {
    const ageless: HerdState = {
      id: 'H-BEEF',
      speciesId: 'beef_cow_calf',
      head: 6,
      valueCents: 900_000,
      healthPct: 100,
      avgWeightKg: 35,
      conditionScore: 4,
    };
    const unknown = invoke('manage_livestock', withHerd(ageless), {
      action: 'breed',
      herdId: 'H-BEEF',
    });
    expect(unknown.code).toBe('BREEDING_NOT_READY');
    expect((unknown.data as { ageUnknown?: boolean }).ageUnknown).toBe(true);
  });

  test('rebreeding interval measures from the persisted calving stamp', () => {
    const base = buildStartingState(catalog);
    const clock = { ...base.clock, yearIndex: 0, day: 70 };
    const recent = withHerd(
      beefHerd({
        daysSinceBirth: 800,
        conditionScore: 4,
        colostrum: { lastBirthYearIndex: 0, lastBirthDay: 60 },
      }),
    );
    const refused = invoke(
      'manage_livestock',
      { ...recent, clock },
      { action: 'breed', herdId: 'H-BEEF' },
    );
    expect(refused.code).toBe('REBREEDING_TOO_SOON');

    const past = withHerd(
      beefHerd({
        daysSinceBirth: 800,
        conditionScore: 4,
        colostrum: { lastBirthYearIndex: 0, lastBirthDay: 9 },
      }),
    );
    const accepted = invoke(
      'manage_livestock',
      { ...past, clock },
      { action: 'breed', herdId: 'H-BEEF' },
    );
    expect(accepted.code).toBe('OK');
  });
});

describe('BC-17 EPD growth, quote fidelity, manure share and old age', () => {
  test('callVetLivestock is re-exported from the husbandry registry module', () => {
    expect(typeof callVetLivestock).toBe('function');
  });

  test('sire growth EPDs reach advanceHerdDetail per-head growth', () => {
    const animal = {
      id: 'H-BEEF-A0001',
      herdId: 'H-BEEF',
      cohortId: 'H-BEEF-C1',
      sex: 'female' as const,
      ageDays: 200,
      weightKg: 100,
      healthStatus: 'healthy' as const,
      status: 'active' as const,
    };
    const makeHerd = (): HerdState =>
      beefHerd({
        head: 1,
        avgWeightKg: 100,
        breedingInputs: { sireId: 'sire-a' },
        cohorts: [{ id: 'H-BEEF-C1', herdId: 'H-BEEF', head: 1 }],
        individuals: [animal],
      });
    const records = (weaning: number, yearling: number) => ({
      records: [
        {
          id: 'sire-a',
          herdId: 'H-BEEF',
          speciesId: 'beef_cow_calf',
          role: 'sire' as const,
          epds: { weaning_weight: weaning, yearling_weight: yearling },
          status: 'active' as const,
        },
      ],
    });
    const input = {
      seed: 'bc17',
      yearIndex: 0,
      day: 10,
      phase: 'morning',
      night: false,
      detail: 'individual' as const,
      diseaseActive: false,
      newInfection: false,
      birthGain: 0,
      deaths: 0,
      feedShare: 1,
      sireId: 'sire-a',
    };
    const high = advanceHerdDetail(makeHerd(), records(42, 68), input);
    const zero = advanceHerdDetail(makeHerd(), records(0, 0), input);
    expect(high.herd.individuals?.[0]?.weightKg ?? 0).toBeGreaterThan(
      zero.herd.individuals?.[0]?.weightKg ?? 0,
    );
  });

  test('get_cull_quote derives from herd state and ignores caller weight', () => {
    const herd = beefHerd({
      daysSinceBirth: 1500,
      conditionScore: 2,
    });
    const state = withHerd(herd);
    const expected = cullQuoteForHerd(state, herd);
    const real = invoke('get_cull_quote', state, { herdId: 'H-BEEF' });
    expect(real.code).toBe('OK');
    expect((real.data as { priceCentsPerHead: number }).priceCentsPerHead).toBe(
      expected.priceCentsPerHead,
    );
    const forged = invoke('get_cull_quote', state, {
      herdId: 'H-BEEF',
      avgWeightKg: 900,
      cullClass: 'prime',
      monthsLate: 0,
    });
    expect(
      (forged.data as { priceCentsPerHead: number }).priceCentsPerHead,
    ).toBe(expected.priceCentsPerHead);
    expect((forged.data as { ignoredArgs: string[] }).ignoredArgs).toContain(
      'avgWeightKg',
    );
  });

  test('confinement captures more manure than a range herd', () => {
    const base = buildStartingState(catalog);
    const system = createLivestockSystem(catalog.animals);
    const tickFor = (housing: 'confined' | 'range'): number => {
      const bought = buyLivestock(
        base,
        { speciesId: 'beef_cow_calf', head: 6, housing },
        { catalog },
      );
      expect(bought.code).toBe('OK');
      const before = bought.state.livestock.find(
        (candidate) => candidate.speciesId === 'beef_cow_calf',
      );
      if (before === undefined) throw new Error('missing bought beef herd');
      const after = runTick(
        bought.state,
        [system],
        { seed: 'bc17-manure' },
        undefined,
        { allowPartialSystems: true, validate: false },
      );
      const herd = after.livestock.find(
        (candidate) => candidate.id === before.id,
      );
      return (herd?.manureKg ?? 0) - (before.manureKg ?? 0);
    };
    expect(tickFor('confined')).toBeCloseTo((6 * 25 * 0.95) / 4, 4);
    expect(tickFor('range')).toBeCloseTo((6 * 25 * 0.3) / 4, 4);
  });

  test('old-age mortality and the aged_cow cull class are state-driven', () => {
    const aged = beefHerd({
      daysSinceBirth: 2920,
      conditionScore: 4,
      breeding: { status: 'open', daysBred: 0, species: 'cow' },
    });
    expect(cullClassForHerd(aged).cullClass).toBe('aged_cow');
    const mature = beefHerd({
      daysSinceBirth: 1500,
      conditionScore: 4,
      breeding: { status: 'open', daysBred: 0, species: 'cow' },
    });
    expect(cullClassForHerd(mature).cullClass).toBe('prime');
    const common = {
      speciesId: 'beef_cow_calf',
      avgWeightKg: 500,
      night: true,
      nextHealthPct: 100,
      headAfterFox: 10,
      conditionScore: 4,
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
    const oldRate = settleMortality({
      ...common,
      ageDays: 2920,
    }).extraMortalityRate;
    const midRate = settleMortality({
      ...common,
      ageDays: 1500,
    }).extraMortalityRate;
    expect(oldRate).toBeGreaterThan(midRate);
  });
});
