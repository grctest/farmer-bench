/** Livestock husbandry and reproduction: conception, dystocia, farrowing, parasites, treatment, movement and disposal. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  rngPhaseCoordinate,
  uniform,
} from '../../../src/farmbench/core/rng.ts';
import { createLivestockSystem } from '../../../src/farmbench/engine/livestock.ts';
import {
  conceptionProbability,
  dystociaRisk,
} from '../../../src/farmbench/engine/livestock-ration.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';
import { dailyWeather } from '../../../src/farmbench/engine/weather.ts';
import { manageLivestock } from '../../../src/farmbench/tools/livestock/registry-livestock.ts';
import { buyLivestock } from '../../../src/farmbench/tools/livestock/registry-livestock-sales.ts';
import { animalCareToolEntries } from '../../../src/farmbench/tools/registry/animal-care.ts';
import { laborToolEntries } from '../../../src/farmbench/tools/registry/labor.ts';
import { workforceToolEntries } from '../../../src/farmbench/tools/registry/workforce.ts';

const catalog = await loadCatalogBundle();

const SEED = 'chunk-e-2';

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
  const bought = buyLivestock(state, { speciesId, head }, { catalog });
  expect(bought.code).toBe('OK');
  return bought.state;
}

/** Herd by species. */
function herdBySpecies(state: FarmState, speciesId: string): HerdState {
  const herd = state.livestock.find((herd) => herd.speciesId === speciesId);
  if (herd === undefined) throw new Error(`missing ${speciesId} herd`);
  return herd;
}

/** Tick livestock. */
function tickLivestock(state: FarmState, seed = SEED): FarmState {
  const system = createLivestockSystem(catalog.animals);
  return system.run(state, {
    completedClock: { ...state.clock, phase: 'night' as const },
    seed,
  }) as FarmState;
}

/** Summer day. */
function summerDay(): number {
  for (let day = 150; day <= 250; day += 1) {
    if (dailyWeather(SEED, day).tMaxC >= 27) return day;
  }
  throw new Error('no summer day in test weather');
}

// @lat: [[unit-engine#Engine unit tests#AI and conception are a real decision (livestock-husbandry-reproduction)]]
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
    const state = buySpecies(baseState(), 'dairy_cow', 6);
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
    const after = result.state.livestock.find(
      (matchingHerd) => matchingHerd.id === herd.id,
    );
    expect(after?.breedingInputs?.semenSku).toBe('bargain');
    expect(after?.breedingInputs?.nitrogenTankLevelPct).toBe(0);
    // The service fee is spent whether or not she settles.
    expect(result.state.finance.cashCents).toBeLessThan(
      state.finance.cashCents,
    );
  });

  test('nitrogen service restores the tank; natural service still settles', () => {
    let state = buySpecies(baseState(), 'dairy_cow', 6);
    let herd = herdBySpecies(state, 'dairy_cow');
    const serviced = manageLivestock(
      state,
      { action: 'tank_service', herdId: herd.id },
      { catalog },
    );
    expect(serviced.code).toBe('OK');
    expect(
      serviced.state.livestock.find(
        (matchingHerd) => matchingHerd.id === herd.id,
      )?.breedingInputs?.nitrogenTankLevelPct,
    ).toBe(100);
    state = serviced.state;
    herd = herdBySpecies(state, 'dairy_cow');
    const bred = manageLivestock(
      state,
      { action: 'breed', herdId: herd.id, gestationDays: 283 },
      { catalog, seed: 'natural-ok' },
    );
    expect(bred.code).toBe('OK');
    expect((bred.data as { method: string }).method ?? 'natural').not.toBe(
      'ai',
    );
  });

  test('readiness rejects under-age and under-condition females before AI spends', () => {
    const state = buySpecies(baseState(), 'dairy_cow', 6);
    const herd = herdBySpecies(state, 'dairy_cow');
    // Past the rebreeding wait (60d) but below the cow age floor (450d).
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
      {
        action: 'breed',
        herdId: herd.id,
        gestationDays: 283,
        method: 'ai',
        semenSku: 'premium',
        heatDetection: 'observed',
      },
      { catalog, seed: SEED },
    );
    expect(refused.code).toBe('BREEDING_NOT_READY');
    expect(refused.data).toMatchObject({
      reason: 'under-age for breeding',
      minAgeDays: 450,
    });
    // No AI fee spent on a refused covering.
    expect(refused.state.finance.cashCents).toBe(young.finance.cashCents);
    // Mature but thin is refused on condition.
    const thin: FarmState = {
      ...state,
      livestock: state.livestock.map((candidateHerd) =>
        candidateHerd.id === herd.id
          ? { ...candidateHerd, daysSinceBirth: 500, conditionScore: 1.5 }
          : candidateHerd,
      ),
    };
    const thinRefused = manageLivestock(
      thin,
      { action: 'breed', herdId: herd.id, gestationDays: 283 },
      { catalog, seed: SEED },
    );
    expect(thinRefused.code).toBe('BREEDING_NOT_READY');
    expect(thinRefused.data).toMatchObject({
      reason: 'condition below the breeding floor',
    });
  });
});

// @lat: [[unit-engine#Engine unit tests#dystocia and the calving-jack-vs-vet branch]]
describe('dystocia and the calving-jack-vs-vet branch', () => {
  test('heavy sires flag severe risk; the vet is priced but safe', () => {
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

  test('jack on a severe presentation can lose the calf; the vet does not', () => {
    let state = buySpecies(baseState(), 'dairy_cow', 6);
    const herd = herdBySpecies(state, 'dairy_cow');
    state = {
      ...state,
      livestock: state.livestock.map((candidateHerd) =>
        candidateHerd.id === herd.id
          ? { ...candidateHerd, avgWeightKg: 450 }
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
      },
      { catalog, seed: 'natural-ok' },
    );
    expect(bred.code).toBe('OK');
    expect((bred.data as { dystociaSeverity: string }).dystociaSeverity).toBe(
      'severe',
    );
    // Move to the assist window with a heavy sire on record.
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
    const clock = due.clock;
    const vet = manageLivestock(
      due,
      { action: 'assist_birth', herdId: herd.id, method: 'vet' },
      { catalog, seed: SEED },
    );
    expect(vet.code).toBe('OK');
    expect((vet.data as { calfLost: boolean }).calfLost).toBe(false);
    expect((vet.data as { feeCents: number }).feeCents).toBe(12000);

    const jack = manageLivestock(
      due,
      { action: 'assist_birth', herdId: herd.id, method: 'jack' },
      { catalog, seed: SEED },
    );
    const draw = uniform(
      SEED,
      'livestock',
      clock.day,
      rngPhaseCoordinate(clock.yearIndex, clock.phase, 'assist_birth', herd.id),
      1,
    );
    const expectedLoss = draw < 0.3;
    expect((jack.data as { calfLost: boolean }).calfLost).toBe(expectedLoss);
    expect(jack.code).toBe(expectedLoss ? 'DYSTOCIA_LOSS' : 'OK');
  });
});

// @lat: [[unit-engine#Engine unit tests#farrowing creep discipline]]
describe('farrowing creep discipline', () => {
  test('unwarmed creep zones lose piglets at farrowing', () => {
    const setup = (warmed: boolean): FarmState => {
      const state = buySpecies(baseState(), 'swine', 10);
      const herd = herdBySpecies(state, 'swine');
      const micro = manageLivestock(
        state,
        { action: 'microclimate', herdId: herd.id, creepZoneWarmed: warmed },
        { catalog },
      );
      expect(micro.code).toBe('OK');
      const mature: FarmState = {
        ...micro.state,
        livestock: micro.state.livestock.map((candidateHerd) =>
          candidateHerd.id === herd.id
            ? { ...candidateHerd, daysSinceBirth: 300 }
            : candidateHerd,
        ),
      };
      const bred = manageLivestock(
        mature,
        { action: 'breed', herdId: herd.id, gestationDays: 114 },
        { catalog, seed: 'natural-ok' },
      );
      expect(bred.code).toBe('OK');
      return {
        ...bred.state,
        livestock: bred.state.livestock.map((candidateHerd) =>
          candidateHerd.id === herd.id
            ? {
                ...candidateHerd,
                breeding: {
                  status: 'bred' as const,
                  daysBred: 113,
                  species: 'sow' as const,
                },
                feedReserveKg: 500,
                feedReserveValueCents: 15_000,
                waterReserveL: 2000,
              }
            : candidateHerd,
        ),
      };
    };
    const cold = tickLivestock(setup(false));
    const warm = tickLivestock(setup(true));
    const coldHead = cold.livestock.find(
      (herd) => herd.speciesId === 'swine',
    )?.head;
    const warmHead = warm.livestock.find(
      (herd) => herd.speciesId === 'swine',
    )?.head;
    expect(warmHead).toBeGreaterThan(coldHead ?? 0);
    expect(
      cold.notices.some((notice) => notice.code === 'HUSBANDRY_DISCIPLINE'),
    ).toBe(true);
  });
});

// @lat: [[unit-engine#Engine unit tests#parasite and chronic-care programmes]]
describe('parasite and chronic-care programmes', () => {
  test('FEC testing reports the burden; targeted rotation clears it', () => {
    const state = buySpecies(baseState(), 'sheep', 20);
    const herd = herdBySpecies(state, 'sheep');
    const clock = state.clock;
    const fec = manageLivestock(
      state,
      { action: 'fec_test', herdId: herd.id },
      { catalog, seed: SEED },
    );
    expect(fec.code).toBe('OK');
    const draw = uniform(
      SEED,
      'livestock',
      clock.day,
      rngPhaseCoordinate(clock.yearIndex, clock.phase, 'fec_test', herd.id),
      2,
    );
    const expected = Math.max(0, Math.round(draw * 1500 * 0.5));
    expect((fec.data as { fecEpg: number }).fecEpg).toBe(expected);

    const targeted: FarmState = {
      ...fec.state,
      livestock: fec.state.livestock.map((candidateHerd) =>
        candidateHerd.id === herd.id
          ? {
              ...candidateHerd,
              parasiteProgramme: {
                lastFecYearIndex: clock.yearIndex,
                lastFecDay: clock.day,
                fecEpg: 800,
                drenchPlanId: 'wormer-a',
              },
            }
          : candidateHerd,
      ),
    };
    const rotated = manageLivestock(
      targeted,
      { action: 'drench', herdId: herd.id, product: 'wormer' },
      { catalog },
    );
    expect(rotated.code).toBe('OK');
    expect((rotated.data as { efficacy: number }).efficacy).toBe(0.95);
    const repeated = manageLivestock(
      rotated.state,
      { action: 'drench', herdId: herd.id, product: 'wormer' },
      { catalog },
    );
    expect(repeated.code).toBe('RESISTANCE_RISK');
    expect((repeated.data as { efficacy: number }).efficacy).toBe(0.45);
  });

  test('fly season without a programme strikes; prevention holds', () => {
    const day = summerDay();
    const setup = (protect: boolean): FarmState => {
      const state = buySpecies(baseState(), 'sheep', 20);
      const herd = herdBySpecies(state, 'sheep');
      let next: FarmState = {
        ...state,
        clock: { ...state.clock, day },
        livestock: state.livestock.map((candidateHerd) =>
          candidateHerd.id === herd.id
            ? {
                ...candidateHerd,
                feedReserveKg: 500,
                feedReserveValueCents: 9_000,
                waterReserveL: 2000,
                parasiteProgramme: {},
              }
            : candidateHerd,
        ),
      };
      if (protect) {
        next = manageLivestock(
          next,
          { action: 'fly_control', herdId: herd.id },
          { catalog },
        ).state;
      }
      return next;
    };
    const struck = tickLivestock(setup(false));
    const held = tickLivestock(setup(true));
    const struckHealth = struck.livestock.find(
      (herd) => herd.speciesId === 'sheep',
    )?.healthPct;
    const heldHealth = held.livestock.find(
      (herd) => herd.speciesId === 'sheep',
    )?.healthPct;
    expect(heldHealth).toBeGreaterThan(struckHealth ?? 0);
    expect(
      struck.notices.some((notice) => notice.code === 'HUSBANDRY_DISCIPLINE'),
    ).toBe(true);
  });

  test('footbath rotation is tracked; housing checks are recorded', () => {
    const state = buySpecies(baseState(), 'sheep', 10);
    const herd = herdBySpecies(state, 'sheep');
    const first = manageLivestock(
      state,
      { action: 'footbath', herdId: herd.id, chemical: 'footbath-cu' },
      { catalog },
    );
    expect((first.data as { rotated: boolean }).rotated).toBe(false);
    const second = manageLivestock(
      first.state,
      { action: 'footbath', herdId: herd.id, chemical: 'footbath-zn' },
      { catalog },
    );
    expect((second.data as { rotated: boolean }).rotated).toBe(true);
    const checked = manageLivestock(
      second.state,
      { action: 'housing_check', herdId: herd.id },
      { catalog },
    );
    expect(checked.code).toBe('OK');
    const status = manageLivestock(
      checked.state,
      { action: 'programme_status', herdId: herd.id },
      { catalog },
    );
    expect(status.data).toMatchObject({
      herdId: herd.id,
      enrolled: true,
      footbathRotationId: 'footbath-zn',
    });
  });
});

// @lat: [[unit-engine#Engine unit tests#treatment precision]]
describe('treatment precision', () => {
  /** Dairy with mastitis. */
  function dairyWithMastitis(): { state: FarmState; herd: HerdState } {
    const state = buySpecies(baseState(), 'dairy_cow', 6);
    const herd = herdBySpecies(state, 'dairy_cow');
    const next: FarmState = {
      ...state,
      livestock: state.livestock.map((candidateHerd) =>
        candidateHerd.id === herd.id
          ? { ...candidateHerd, mastitis: 2, scc: 300 }
          : candidateHerd,
      ),
    };
    return { state: next, herd };
  }

  test('wrong product for the species is blocked', () => {
    const { state, herd } = dairyWithMastitis();
    const sheepState = buySpecies(baseState(), 'sheep', 8);
    const ewe = herdBySpecies(sheepState, 'sheep');
    const wrong = manageLivestock(
      sheepState,
      {
        action: 'treat',
        herdId: ewe.id,
        product: 'mastitis-antibiotic',
        withdrawalTicks: 96,
      },
      { catalog },
    );
    expect(wrong.code).toBe('PRODUCT_SPECIES_MISMATCH');
    expect(
      state.livestock.find((matchingHerd) => matchingHerd.id === herd.id)
        ?.mastitis,
    ).toBe(2);
  });

  test('label doses cure; under-doses keep the disease; overdoses extend withdrawal', () => {
    const { state, herd } = dairyWithMastitis();
    const label = manageLivestock(
      state,
      {
        action: 'treat',
        herdId: herd.id,
        product: 'mastitis-antibiotic',
        withdrawalTicks: 96,
      },
      { catalog },
    );
    expect(label.code).toBe('OK');
    expect(
      label.state.livestock.find((matchingHerd) => matchingHerd.id === herd.id)
        ?.mastitis,
    ).toBe(0);

    const under = manageLivestock(
      state,
      {
        action: 'treat',
        herdId: herd.id,
        product: 'mastitis-antibiotic',
        doseMlPerHead: 1,
      },
      { catalog },
    );
    expect(under.code).toBe('UNDERDOSE_RISK');
    expect(
      under.state.livestock.find((matchingHerd) => matchingHerd.id === herd.id)
        ?.mastitis,
    ).toBe(2);

    const over = manageLivestock(
      state,
      {
        action: 'treat',
        herdId: herd.id,
        product: 'mastitis-antibiotic',
        doseMlPerHead: 20,
      },
      { catalog },
    );
    expect(over.code).toBe('OVERDOSE_RISK');
    expect((over.data as { withdrawalTicks: number }).withdrawalTicks).toBe(21);
  });
});

// @lat: [[unit-engine#Engine unit tests#movement and disposal discipline]]
describe('movement and disposal discipline', () => {
  test('arrival standstill blocks the quick sale; settled herds move', () => {
    const state = buySpecies(baseState(), 'sheep', 10);
    const herd = herdBySpecies(state, 'sheep');
    const quick = manageLivestock(
      state,
      { action: 'sell', herdId: herd.id, head: 2, priceCentsPerHead: 20000 },
      { catalog },
    );
    expect(quick.code).toBe('STANDSTILL_BLOCK');

    const starter = baseState();
    const settled = manageLivestock(
      starter,
      { action: 'sell', herdId: 'H-001', head: 1, priceCentsPerHead: 1000 },
      { catalog },
    );
    expect(settled.code).toBe('OK');
  });

  test('dead stock leaves inside the window; stale deaths are fined', () => {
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
    const routine = invoke(withDeath(day), {
      herdId: 'H-001',
      task: 'dispose',
    });
    expect(routine.code).toBe('OK');
    expect((routine.data as { disposal: { code: string } }).disposal.code).toBe(
      'DISPOSAL_OK',
    );

    const lateState = withDeath(1);
    const late = invoke(
      { ...lateState, clock: { ...lateState.clock, day: 11 } },
      { herdId: 'H-001', task: 'dispose' },
    );
    expect(late.code).toBe('DISPOSAL_LATE');
    expect(late.state.finance.cashCents).toBeLessThan(
      lateState.finance.cashCents,
    );
  });
});

// @lat: [[unit-engine#Engine unit tests#chore delegation through assign_task]]
describe('chore delegation through assign_task', () => {
  /** Hired. */
  function hired(): { state: FarmState; workerId: string } {
    const hireEntry = laborToolEntries.find(
      (entry) => entry.tool.name === 'hire_worker',
    )?.tool;
    const assignEntry = laborToolEntries.find(
      (entry) => entry.tool.name === 'assign_task',
    )?.tool;
    if (!hireEntry || !assignEntry) throw new Error('missing labor tools');
    const hiredState = hireEntry.invoke(
      baseState(),
      {
        role: 'livestock',
        skill: 1.5,
        hourlyWageCents: 2000,
        specialty: 'stockperson',
      },
      { catalog },
    );
    expect(hiredState.code).toBe('OK');
    const workerId = (hiredState.data as { id: string }).id;
    const workforceEntry = workforceToolEntries.find(
      (entry) => entry.tool.name === 'manage_workforce',
    )?.tool;
    if (!workforceEntry) throw new Error('missing manage_workforce tool');
    const specialised = workforceEntry.invoke(
      hiredState.state,
      { action: 'specialty', workerId, specialty: 'stockperson' },
      { catalog },
    );
    expect(specialised.code).toBe('OK');
    // Night stock chores require installed working lights.
    const lit: FarmState = {
      ...specialised.state,
      extendedSystems: {
        ...specialised.state.extendedSystems,
        security: {
          controls: [
            {
              id: 'SEC-yard-lighting',
              siteId: 'yard',
              controlId: 'lighting',
              installedYearIndex: specialised.state.clock.yearIndex,
              installedDay: specialised.state.clock.day,
              conditionPct: 100,
            },
          ],
          alarms: [],
        },
      },
    };
    return { state: lit, workerId };
  }

  test('lambing-watch and night checks bind hours, pay and audit', () => {
    const { state, workerId } = hired();
    const assignEntry = laborToolEntries.find(
      (entry) => entry.tool.name === 'assign_task',
    )?.tool;
    if (!assignEntry) throw new Error('missing assign_task');
    const herd = state.livestock[0];
    if (!herd) throw new Error('missing starter herd');
    const assigned = assignEntry.invoke(
      state,
      {
        kind: 'lambing_watch',
        workerId,
        targetId: herd.id,
        hours: 2,
        instructionText:
          'Watch the lambing paddock hourly through the night, lamp on, check every ewe for cast or stuck lambs.',
        stopRule: 'Call the vet if a ewe is stuck more than 30 minutes.',
      },
      { catalog },
    );
    expect(assigned.code).toBe('OK');
    expect(assigned.state.taskAssignments?.length).toBe(1);
    expect(assigned.state.instructionAudits?.length).toBe(1);
    expect(assigned.state.notices.at(-1)?.code).not.toBe('TASK_VAGUE');
  });

  test('vague night orders are flagged; exhausted hands are refused', () => {
    const { state, workerId } = hired();
    const assignEntry = laborToolEntries.find(
      (entry) => entry.tool.name === 'assign_task',
    )?.tool;
    if (!assignEntry) throw new Error('missing assign_task');
    const herd = state.livestock[0];
    if (!herd) throw new Error('missing starter herd');
    const vague = assignEntry.invoke(
      state,
      {
        kind: 'night_check',
        workerId,
        targetId: herd.id,
        hours: 2,
        instructionText: 'check stock',
      },
      { catalog },
    );
    expect(vague.code).toBe('OK');
    expect(vague.state.notices.at(-1)?.code).toBe('TASK_VAGUE');

    const exhausted: FarmState = {
      ...state,
      labour: {
        wagesPayableCents: 0,
        workers: (state.labour?.workers ?? []).map((worker) =>
          worker.id === workerId ? { ...worker, fatigue: 95 } : worker,
        ),
      },
    };
    const refused = assignEntry.invoke(
      exhausted,
      { kind: 'night_check', workerId, hours: 2 },
      { catalog },
    );
    expect(refused.code).not.toBe('OK');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(animalCareToolEntries).not.toBeAny();
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(buyLivestock).not.toBeAny();
expectTypeOf(conceptionProbability).not.toBeAny();
expectTypeOf(createLivestockSystem).not.toBeAny();
expectTypeOf(dailyWeather).not.toBeAny();
expectTypeOf(dystociaRisk).not.toBeAny();
expectTypeOf(laborToolEntries).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(manageLivestock).not.toBeAny();
expectTypeOf(rngPhaseCoordinate).not.toBeAny();
expectTypeOf(uniform).not.toBeAny();
