/** Wave-4 herd-work and care findings: gating, validation, reserves and observability. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  careDutyCoverage,
  damSideDystociaRisk,
  PEN_CLEANING_INTERVAL_DAYS,
  penCleaningDueDays,
} from '../../src/farmbench/engine/care.ts';
import { clockAtTick } from '../../src/farmbench/engine/clock.ts';
import {
  advanceHerdWorkNight,
  type HerdWorkResult,
  herdWorkFor,
  herdWorkPhaseHours,
  runDrenchDecision,
  runHoofTrimSession,
  runWeighSession,
  scheduleHerdWorkDay,
  VACCINE_FRIDGE_TARGET_C,
  vaccineEfficacy,
} from '../../src/farmbench/engine/herd-work.ts';
import { createLivestockSystem } from '../../src/farmbench/engine/livestock.ts';
import {
  applyRoutineProcedure,
  procedureAllowsSpecies,
} from '../../src/farmbench/engine/routine-husbandry.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import {
  availableCrewHours,
  capacityResourcesForState,
  DEFAULT_CAPACITY_RESOURCES,
  phaseCapacity,
  resolveOverheadReserveHours,
} from '../../src/farmbench/engine/scheduler/capacity.ts';
import { speciesChoreAlerts } from '../../src/farmbench/engine/species-husbandry.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { animalCareToolEntries } from '../../src/farmbench/tools/registry/animal-care.ts';
import { foundationToolEntries } from '../../src/farmbench/tools/registry/foundation.ts';

// @lat: [[unit#Unit test suite#w4-care]]
const catalog = await loadCatalogBundle();
const SEED = 'w4-care-tests';
const HERD = 'H-001';

function base(): FarmState {
  return buildStartingState(catalog);
}

function resultCode(result: HerdWorkResult): string {
  return result.ok ? 'OK' : result.code;
}

function tool(name: string) {
  const entry = [...animalCareToolEntries, ...foundationToolEntries].find(
    (candidate) => candidate.tool.name === name,
  );
  if (entry === undefined) throw new Error(`missing tool ${name}`);
  return entry.tool;
}

function invokeTool(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
  seed: string = SEED,
) {
  return tool(name).invoke(state, args, { catalog, seed });
}

function book(
  state: FarmState,
  kind: 'weigh' | 'hoof_trim' | 'drench',
  day: number,
) {
  const result = scheduleHerdWorkDay(state, HERD, kind, day, state.clock);
  if (!result.ok) throw new Error(`booking ${kind} failed: ${result.code}`);
  return { state: result.state, id: result.data.id };
}

function runNights(state: FarmState, nights: number, seed: string = SEED) {
  const system = createLivestockSystem(catalog.animals);
  let current = state;
  for (let night = 0; night < nights; night += 1) {
    current = system.run(current, {
      completedClock: clockAtTick(3 + night * 4),
      seed,
    }) as FarmState;
  }
  return current;
}

describe('W4 herd-work completion gates', () => {
  test('scheduled ordinal gates weigh, trim and drench completions', () => {
    const state = base();
    const future = state.clock.day + 2;
    const weigh = book(state, 'weigh', future);
    expect(resultCode(runWeighSession(weigh.state, weigh.id, SEED))).toBe(
      'NOT_YET_DUE',
    );
    const trim = book(state, 'hoof_trim', future);
    expect(resultCode(runHoofTrimSession(trim.state, trim.id))).toBe(
      'NOT_YET_DUE',
    );
    const drench = book(state, 'drench', future);
    expect(
      resultCode(
        runDrenchDecision(
          drench.state,
          drench.id,
          'ivermectin',
          800,
          1,
          state.clock,
          SEED,
        ),
      ),
    ).toBe('NOT_YET_DUE');
  });

  test('published hours are budgeted against phase capacity', () => {
    const state = base();
    const resources = capacityResourcesForState(
      state,
      DEFAULT_CAPACITY_RESOURCES,
    );
    expect(herdWorkPhaseHours(state)).toBe(
      availableCrewHours(
        phaseCapacity(state.clock, resources),
        resolveOverheadReserveHours(state, resources),
      ),
    );
  });

  test('a drench product is checked against species treatment rules', () => {
    const state = base();
    const booked = book(state, 'drench', state.clock.day);
    const mismatch = runDrenchDecision(
      booked.state,
      booked.id,
      'wormer',
      800,
      1,
      state.clock,
      SEED,
    );
    expect(resultCode(mismatch)).toBe('PRODUCT_SPECIES_MISMATCH');
    const dairyState: FarmState = {
      ...state,
      livestock: [
        {
          ...(state.livestock[0] as NonNullable<
            FarmState['livestock'][number]
          >),
          id: 'H-DAIRY',
          speciesId: 'dairy_cow',
        },
      ],
    };
    const dairySession = scheduleHerdWorkDay(
      dairyState,
      'H-DAIRY',
      'drench',
      dairyState.clock.day,
      dairyState.clock,
    );
    if (!dairySession.ok) throw new TypeError('dairy booking failed');
    const allowed = runDrenchDecision(
      dairySession.state,
      dairySession.data.id,
      'wormer',
      800,
      1,
      dairyState.clock,
      SEED,
    );
    expect(allowed.ok).toBe(true);
  });

  test('weigh seeds the condition history', () => {
    const state = base();
    expect(state.livestock[0]?.conditionScoreHistory).toBeUndefined();
    const booked = book(state, 'weigh', state.clock.day);
    const done = runWeighSession(booked.state, booked.id, SEED);
    expect(done.ok).toBe(true);
    if (!done.ok) return;
    expect(done.state.livestock[0]?.conditionScoreHistory?.length).toBe(1);
  });
});

describe('W4 cold chain', () => {
  test('a never-mustered herd still warms its fridge during an outage', () => {
    const state = base();
    expect(state.extendedSystems?.herdWork).toBeUndefined();
    expect(advanceHerdWorkNight(state, state.clock, SEED)).toEqual(state);
    const outage = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        power: {
          gridUp: false,
          generatorKw: 0,
          generatorFuelL: 0,
          autoTransfer: false,
          outageDaysRemaining: 3,
        },
      },
    } as FarmState;
    const warmed = advanceHerdWorkNight(
      advanceHerdWorkNight(outage, outage.clock, SEED),
      outage.clock,
      SEED,
    );
    expect(herdWorkFor(warmed).fridgeTempC).toBeGreaterThan(
      VACCINE_FRIDGE_TARGET_C,
    );
    expect(herdWorkFor(warmed).fridgeExcursions).toBeGreaterThan(0);
    expect(vaccineEfficacy(warmed)).toBeLessThan(1);
  });

  test('the vaccine roll uses the dispatcher seed', () => {
    const state = base();
    const cold = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        herdWork: {
          sessions: [],
          drenchResistance: {},
          fridgeTempC: 4,
          fridgeExcursions: 6,
        },
      },
    } as FarmState;
    expect(vaccineEfficacy(cold)).toBeLessThan(1);
    const outcomes = new Set<boolean>();
    for (let index = 0; index < 16; index += 1) {
      const result = invokeTool(
        'husbandry_task',
        cold,
        { herdId: HERD, task: 'vaccinate', pathogen: 'respiratory' },
        `roll-seed-${index}`,
      );
      const data = result.data as { vaccineEffective: boolean };
      outcomes.add(data.vaccineEffective);
    }
    expect(outcomes.size).toBe(2);
    const first = invokeTool(
      'husbandry_task',
      cold,
      { herdId: HERD, task: 'vaccinate', pathogen: 'respiratory' },
      'fixed-roll-seed',
    );
    const second = invokeTool(
      'husbandry_task',
      cold,
      { herdId: HERD, task: 'vaccinate', pathogen: 'respiratory' },
      'fixed-roll-seed',
    );
    expect(first.data).toEqual(second.data);
  });

  test('a degraded husbandry vaccination stores the rolled efficacy', () => {
    const state = base();
    const cold = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        herdWork: {
          sessions: [],
          drenchResistance: {},
          fridgeTempC: 20,
          fridgeExcursions: 6,
        },
      },
    } as FarmState;
    const efficacy = vaccineEfficacy(cold);
    expect(efficacy).toBeLessThan(1);
    let stored: number | undefined;
    for (let index = 0; index < 64 && stored === undefined; index += 1) {
      const result = invokeTool(
        'husbandry_task',
        cold,
        { herdId: HERD, task: 'vaccinate', pathogen: 'respiratory' },
        `efficacy-roll-${index}`,
      );
      const data = result.data as { vaccineEffective?: boolean };
      if (data.vaccineEffective !== true) continue;
      const record = result.state.livestock
        .find((herd) => herd.id === HERD)
        ?.vaccinations?.at(-1);
      stored = record?.efficacy;
    }
    expect(stored).toBe(efficacy);
  });
});

describe('W4 care ledger', () => {
  test('daily feed/water tasks hold reserves above zero', () => {
    let state: FarmState = {
      ...base(),
      inventory: [
        ...base().inventory,
        {
          id: 'W4-FEED',
          productId: 'layer-ration',
          quantity: 10_000,
          unit: 'kg',
          valueCents: 300_000,
        },
      ],
    };
    for (let day = 0; day < 4; day += 1) {
      const fed = invokeTool('husbandry_task', state, {
        herdId: HERD,
        task: 'feed',
        inventoryLotId: 'W4-FEED',
      });
      const watered = invokeTool('husbandry_task', fed.state, {
        herdId: HERD,
        task: 'water',
      });
      const care = (watered.data as { care: { reasons: readonly string[] } })
        .care;
      expect(care.reasons).not.toContain('feed_reserve_empty');
      expect(care.reasons).not.toContain('water_reserve_empty');
      state = {
        ...runNights(watered.state, 1, `care-night-${day}`),
        clock: {
          ...watered.state.clock,
          day: watered.state.clock.day + 1,
          ticks: watered.state.clock.ticks + 4,
        },
      };
      expect(state.livestock[0]?.feedReserveKg ?? 0).toBeGreaterThan(0);
      expect(state.livestock[0]?.waterReserveL ?? 0).toBeGreaterThan(0);
    }
    expect(state.livestock[0]?.healthPct ?? 0).toBeGreaterThanOrEqual(95);
  });

  test('care-duty coverage is published by status and welfare tools', () => {
    const state = base();
    const status = invokeTool('get_herd_status', state, {});
    const herds = (
      status.data as {
        herds: readonly Record<string, unknown>[];
      }
    ).herds;
    const coverage = herds[0]?.['careDutyCoverage'] as readonly {
      readonly dutyId: string;
      readonly tasks: readonly string[];
    }[];
    expect(coverage.find((row) => row.dutyId === 'feed-water')?.tasks).toEqual([
      'feed',
      'water',
    ]);
    expect(coverage).toEqual(careDutyCoverage());
    const welfare = invokeTool('get_welfare_report', state, { herdId: HERD });
    const welfareData = welfare.data as {
      readonly careDutyCoverage: readonly { readonly dutyId: string }[];
    };
    expect(welfareData.careDutyCoverage).toEqual(careDutyCoverage());
  });

  test('pen cleaning authority follows the care interval on a layer flock', () => {
    const state = base();
    const herd = state.livestock[0];
    if (herd === undefined) throw new Error('no starting herd');
    expect(herd.speciesId).toBe('layer');
    expect(procedureAllowsSpecies('pen_cleaning', herd.speciesId)).toBe(true);

    // The husbandry clean path stamps the same bedding clock the pen alert reads.
    const cleaned = invokeTool('husbandry_task', state, {
      herdId: herd.id,
      task: 'clean',
    });
    expect(cleaned.code).toBe('OK');
    const stamped = cleaned.state.livestock.find(
      (entry) => entry.id === herd.id,
    );
    if (stamped === undefined) throw new Error('herd vanished');
    expect(stamped.care?.lastBeddingDay).toBe(state.clock.day);
    expect(penCleaningDueDays(stamped, cleaned.state.clock)).toBeNull();

    const later: FarmState = {
      ...cleaned.state,
      clock: {
        ...cleaned.state.clock,
        day: cleaned.state.clock.day + PEN_CLEANING_INTERVAL_DAYS + 3,
      },
    };
    const overdue = later.livestock.find((entry) => entry.id === herd.id);
    if (overdue === undefined) throw new Error('herd vanished');
    expect(penCleaningDueDays(overdue, later.clock)).toBe(3);
    const alert = speciesChoreAlerts(later).find(
      (entry) => entry.id === `species:${herd.id}:pen_cleaning`,
    );
    expect(alert?.enablingTool).toBe('manage_livestock action=pen_cleaning');

    // The advertised procedure is claimable by the same flock that got the alert.
    const applied = applyRoutineProcedure(
      later,
      herd.id,
      'pen_cleaning',
      1,
      later.clock,
      SEED,
    );
    expect(applied.ok).toBe(true);
    if (!applied.ok) return;
    expect(
      applied.state.livestock.find((entry) => entry.id === herd.id)?.care
        ?.lastBeddingDay,
    ).toBe(later.clock.day);
  });

  test('care-less standard mortality still writes a death movement', () => {
    const state = base();
    const careless: FarmState = {
      ...state,
      livestock: [
        {
          id: 'H-CARELESS',
          speciesId: 'sheep',
          head: 60,
          valueCents: 500_000,
          feedReserveKg: 0,
          feedReserveValueCents: 0,
          waterReserveL: 100_000,
          healthPct: 100,
        },
      ],
    };
    const after = runNights(careless, 6);
    const herd = after.livestock.find((entry) => entry.id === 'H-CARELESS');
    expect(herd?.care).toBeUndefined();
    expect(
      (herd?.movements ?? []).filter((movement) => movement.kind === 'death')
        .length,
    ).toBeGreaterThan(0);
  });
});

describe('W4 calving-risk observability', () => {
  test('a bred dam without sire weight exposes an assist-birth alert', () => {
    const state = base();
    const foundation = state.livestock[0] as NonNullable<
      FarmState['livestock'][number]
    >;
    const bred: FarmState = {
      ...state,
      livestock: [
        {
          ...foundation,
          id: 'H-BRED',
          healthPct: 60,
          conditionScore: 1.5,
          breeding: { status: 'bred', daysBred: 200, species: 'cow' },
        },
      ],
    };
    expect(
      damSideDystociaRisk(bred.livestock[0] as typeof foundation).severity,
    ).toBe('severe');
    const status = invokeTool('get_herd_status', bred, { herdId: 'H-BRED' });
    const herd = (
      status.data as {
        herds: readonly { alerts: readonly Record<string, unknown>[] }[];
      }
    ).herds[0];
    const alert = herd?.alerts.find(
      (entry) => entry['code'] === 'CALVING_RISK',
    );
    expect(alert?.['requires']).toBe('assist_birth');
  });
});
