/** Regressions for the 01-beef-cow-calf consequence audit findings F-01..F-09. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  beddingStalenessPenaltyPerDay,
  careStatus,
  recordCareTask,
} from '../../../src/farmbench/engine/care.ts';
import { clockAtTick, PHASES } from '../../../src/farmbench/engine/clock.ts';
import { incidentGradeWriteDownShare } from '../../../src/farmbench/engine/grazing.ts';
import {
  healthProgrammeCoverageForHerd,
  runHealthDiagnostic,
  scheduleHealthProgramme,
} from '../../../src/farmbench/engine/herd-health-programme.ts';
import { createLivestockSystem } from '../../../src/farmbench/engine/livestock.ts';
import { checkAnimalSaleAllowed } from '../../../src/farmbench/engine/livestock-cohorts.ts';
import {
  advanceDisposalCompounding,
  staleDisposalClock,
} from '../../../src/farmbench/engine/livestock-husbandry.ts';
import { reserveAlerts } from '../../../src/farmbench/engine/livestock-reserves.ts';
import { livestockSaleGate } from '../../../src/farmbench/engine/livestock-sale-gate.ts';
import { paddockPastureIntake } from '../../../src/farmbench/engine/livestock-tick-helpers.ts';
import {
  domainObservationAlerts,
  herdDecisionProjection,
} from '../../../src/farmbench/engine/observe-alerts.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  advanceHerdIncidentsNight,
  registerHerdIncident,
} from '../../../src/farmbench/engine/species-husbandry.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';
import { TOOL_REGISTRY } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#animals-beef-cow-calf]]
const catalog = await loadCatalogBundle();
const SEED = 'beef-cow-calf-consequences';

function clockOn(
  yearIndex: number,
  day: number,
  phase: (typeof PHASES)[number],
) {
  return clockAtTick((yearIndex * 365 + day - 1) * 4 + PHASES.indexOf(phase));
}

function invoke(name: string, state: FarmState, args: Record<string, unknown>) {
  const entry = TOOL_REGISTRY.find((candidate) => candidate.name === name);
  if (entry === undefined) throw new Error(`missing tool ${name}`);
  return entry.invoke(state, args, { catalog, seed: SEED });
}

function tickNight(state: FarmState, day = state.clock.day): FarmState {
  const system = createLivestockSystem(catalog.animals);
  return system.run(state, {
    completedClock: clockOn(state.clock.yearIndex, day, 'night'),
    seed: SEED,
  }) as FarmState;
}

function buyBeef(state: FarmState): { state: FarmState; herdId: string } {
  const bought = invoke('buy_livestock', state, {
    speciesId: 'beef_cow_calf',
    head: 6,
  });
  expect(bought.code).toBe('OK');
  const herdId = (bought.data as { herdId: string }).herdId;
  return {
    state: {
      ...bought.state,
      livestock: bought.state.livestock.map((herd) =>
        herd.id === herdId
          ? {
              ...herd,
              feedReserveKg: 5_000,
              feedReserveValueCents: 150_000,
              waterReserveL: 5_000,
            }
          : herd,
      ),
    },
    herdId,
  };
}

function herdOf(state: FarmState, herdId: string): HerdState {
  const herd = state.livestock.find((candidate) => candidate.id === herdId);
  if (herd === undefined) throw new Error(`missing herd ${herdId}`);
  return herd;
}

function stateWithHerd(herd: HerdState): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    livestock: [...base.livestock.filter((h) => h.id !== herd.id), herd],
  };
}

describe('F-01 a healthy beef purchase is not scored as a weaned calf', () => {
  test('positive: bought beef cattle start mature, conditioned and not clinically sick', () => {
    const { state, herdId } = buyBeef(buildStartingState(catalog));
    const next = tickNight(state);
    const herd = herdOf(next, herdId);
    expect(herd.avgWeightKg ?? 0).toBeGreaterThanOrEqual(550);
    expect(herd.conditionScore ?? 0).toBeGreaterThanOrEqual(3);
    expect(herd.clinicalSick).not.toBe(true);
    const gate = livestockSaleGate(next, {
      herd,
      ordinal: next.clock.yearIndex * 365 + next.clock.day,
      currentTick: next.clock.ticks,
      allowImmatureLiveSale: true,
    });
    expect(gate.code).not.toBe('CLINICAL_SICK');
  });

  test('negative: a genuinely sick cow is still refused as CLINICAL_SICK', () => {
    // Body condition now follows health rather than growth progress, so a
    // clinically sick animal is modelled by low health rather than low weight.
    const thin: HerdState = {
      id: 'H-THIN',
      speciesId: 'beef_cow_calf',
      head: 6,
      valueCents: 900_000,
      healthPct: 20,
      avgWeightKg: 250,
      feedReserveKg: 5_000,
      waterReserveL: 5_000,
    };
    const state = stateWithHerd(thin);
    const next = tickNight(state);
    const herd = herdOf(next, 'H-THIN');
    expect(herd.conditionScore ?? 0).toBeLessThan(2);
    expect(herd.clinicalSick).toBe(true);
    const live = livestockSaleGate(next, {
      herd,
      ordinal: next.clock.yearIndex * 365 + next.clock.day,
      currentTick: next.clock.ticks,
      allowImmatureLiveSale: true,
    });
    expect(live.allowed).toBe(false);
    expect(live.code).toBe('CLINICAL_SICK');
    expect(live.state).toBe(next);
  });
});

describe('F-02 disposal clearance survives the care ring', () => {
  test('positive: a disposed death stays cleared after twenty later chores', () => {
    const base = buildStartingState(catalog);
    const dead: FarmState = {
      ...base,
      clock: clockOn(0, 1, 'night'),
      livestock: base.livestock.map((herd) =>
        herd.id === 'H-001'
          ? {
              ...herd,
              movements: [
                {
                  id: 'MV-D1',
                  kind: 'death' as const,
                  head: 1,
                  yearIndex: 0,
                  day: 1,
                },
              ],
            }
          : herd,
      ),
    };
    let state = recordCareTask(dead, 'H-001', 'dispose');
    for (let day = 2; day <= 22; day += 1) {
      state = recordCareTask(
        state,
        'H-001',
        'inspect',
        clockOn(0, day, 'morning'),
      );
    }
    const herd = herdOf(state, 'H-001');
    expect(herd.care?.recentTasks.some((task) => task.task === 'dispose')).toBe(
      false,
    );
    expect(staleDisposalClock(herd, 30)).toBeNull();
    const charged = advanceDisposalCompounding(
      { ...state, clock: clockOn(0, 30, 'night') },
      clockOn(0, 30, 'night'),
      SEED,
    );
    expect(charged.finance.cashCents).toBe(state.finance.cashCents);
  });

  test('negative: an undisposed death compounds once per night and replays cleanly', () => {
    const base = buildStartingState(catalog);
    const dead: FarmState = {
      ...base,
      clock: clockOn(0, 8, 'night'),
      livestock: base.livestock.map((herd) =>
        herd.id === 'H-001'
          ? {
              ...herd,
              movements: [
                {
                  id: 'MV-D3',
                  kind: 'death' as const,
                  head: 1,
                  yearIndex: 0,
                  day: 1,
                },
              ],
            }
          : herd,
      ),
    };
    const night = clockOn(0, 8, 'night');
    const charged = advanceDisposalCompounding(dead, night, SEED);
    expect(charged.finance.cashCents).toBeLessThan(dead.finance.cashCents);
    expect(staleDisposalClock(herdOf(charged, 'H-001'), 8)).not.toBeNull();
    const replayed = advanceDisposalCompounding(charged, night, SEED);
    expect(replayed).toBe(charged);
  });
});

describe('F-03 fire/spill severity decays with the consumed residual', () => {
  test('positive: a 40-point fire decays to 30, then 22.5, with a falling grade write-down', () => {
    const base = buildStartingState(catalog);
    const burning: FarmState = {
      ...base,
      livestock: base.livestock.map((herd) =>
        herd.id === 'H-001'
          ? {
              ...herd,
              incident: {
                kind: 'fire' as const,
                severityPoints: 40,
                history: [40],
              },
            }
          : herd,
      ),
    };
    const night1 = clockOn(0, 1, 'night');
    const after1 = advanceHerdIncidentsNight(burning, night1);
    expect(herdOf(after1, 'H-001').incident?.severityPoints).toBe(30);
    expect(incidentGradeWriteDownShare(herdOf(after1, 'H-001'))).toBeLessThan(
      incidentGradeWriteDownShare(herdOf(burning, 'H-001')),
    );
    const after2 = advanceHerdIncidentsNight(after1, clockOn(0, 2, 'night'));
    expect(herdOf(after2, 'H-001').incident?.severityPoints).toBe(22.5);
  });

  test('negative: decay clears the incident to zero and a caller cannot reset it upward', () => {
    let state: FarmState = {
      ...buildStartingState(catalog),
      livestock: buildStartingState(catalog).livestock.map((herd) =>
        herd.id === 'H-001'
          ? {
              ...herd,
              incident: {
                kind: 'spill' as const,
                severityPoints: 40,
                history: [40],
              },
            }
          : herd,
      ),
    };
    for (let day = 1; day <= 80; day += 1) {
      state = advanceHerdIncidentsNight(state, clockOn(0, day, 'night'));
    }
    expect(herdOf(state, 'H-001').incident).toBeUndefined();
    const capped = registerHerdIncident(state, 'H-001', 'fire', 200);
    expect(
      herdOf(capped, 'H-001').incident?.severityPoints ?? 0,
    ).toBeLessThanOrEqual(100);
    const live: FarmState = {
      ...state,
      livestock: state.livestock.map((herd) =>
        herd.id === 'H-001'
          ? {
              ...herd,
              incident: {
                kind: 'fire' as const,
                severityPoints: 10,
                history: [10],
              },
            }
          : herd,
      ),
    };
    const reset = registerHerdIncident(live, 'H-001', 'fire', 90);
    expect(herdOf(reset, 'H-001').incident?.severityPoints).toBe(10);
  });
});

describe('F-04 reserve alerts use the herd species need and weather', () => {
  test('positive: low feed, low water and frozen water all alert with tools and herd id', () => {
    const { state, herdId } = buyBeef(buildStartingState(catalog));
    const low: FarmState = {
      ...state,
      livestock: state.livestock.map((herd) =>
        herd.id === herdId
          ? { ...herd, feedReserveKg: 60, waterReserveL: 100 }
          : herd,
      ),
    };
    const alerts = reserveAlerts(low, {
      feedAlertDays: 3,
      tMinCPerHerd: () => -5,
      dailyFeedKgPerHerd: () => 12,
      dailyWaterLPerHerd: () => 50,
      heatedWaterPerHerd: () => false,
    });
    const ids = alerts.map((alert) => alert.id);
    expect(ids).toContain(`reserve:feed:${herdId}`);
    expect(ids).toContain(`reserve:water:${herdId}`);
    expect(ids).toContain(`reserve:water-frozen:${herdId}`);
    const waterAlert = alerts.find(
      (alert) => alert.id === `reserve:water:${herdId}`,
    );
    expect(waterAlert?.enablingTool).toBe('manage_water');
  });

  test('positive: observation fan-in reads the species water baseline, not the 30 L default', () => {
    const { state, herdId } = buyBeef(buildStartingState(catalog));
    const low: FarmState = {
      ...state,
      livestock: state.livestock.map((herd) =>
        herd.id === herdId ? { ...herd, waterReserveL: 100 } : herd,
      ),
    };
    const alerts = domainObservationAlerts(low, SEED);
    expect(alerts.some((alert) => alert.id === `reserve:water:${herdId}`)).toBe(
      true,
    );
  });

  test('negative: a well-stocked herd at 15 C raises no reserve alert', () => {
    const { state, herdId } = buyBeef(buildStartingState(catalog));
    const full: FarmState = {
      ...state,
      livestock: state.livestock.map((herd) =>
        herd.id === herdId
          ? { ...herd, feedReserveKg: 500, waterReserveL: 1_000 }
          : herd,
      ),
    };
    const alerts = reserveAlerts(full, {
      feedAlertDays: 3,
      tMinCPerHerd: () => 15,
      dailyFeedKgPerHerd: () => 12,
      dailyWaterLPerHerd: () => 50,
      heatedWaterPerHerd: () => true,
    });
    expect(alerts.filter((alert) => alert.id.includes(`:${herdId}`))).toEqual(
      [],
    );
  });
});

describe('F-05 herd health coverage is per-herd', () => {
  test('positive: a leased layer programme does not inflate the beef coverage', () => {
    const base = buildStartingState(catalog);
    const { state, herdId } = buyBeef(base);
    const onLayer = scheduleHealthProgramme(
      state,
      'H-001',
      'fec',
      state.clock,
    );
    const onBeef = scheduleHealthProgramme(
      onLayer.ok ? onLayer.state : state,
      herdId,
      'preg_check',
      state.clock,
    );
    if (!onBeef.ok) throw new Error('schedule failed');
    const layerDone = runHealthDiagnostic(
      onBeef.state,
      'H-001',
      'fec',
      1,
      onBeef.state.clock,
      SEED,
    );
    if (!layerDone.ok) throw new Error('diagnostic failed');
    expect(
      healthProgrammeCoverageForHerd(
        herdOf(layerDone.state, 'H-001'),
        state.clock,
      ),
    ).toBeGreaterThan(0);
    const beef = herdOf(layerDone.state, herdId);
    expect(healthProgrammeCoverageForHerd(beef, state.clock)).toBe(0);
    const status = invoke('get_herd_health_status', layerDone.state, {
      herdId,
    });
    expect((status.data as { coveragePct: number }).coveragePct).toBe(0);
  });

  test('negative: the beef coverage does not move when the layer programme changes', () => {
    const { state, herdId } = buyBeef(buildStartingState(catalog));
    const before = invoke('get_herd_health_status', state, { herdId });
    const layer = scheduleHealthProgramme(state, 'H-001', 'fec', state.clock);
    if (!layer.ok) throw new Error('schedule failed');
    const after = invoke('get_herd_health_status', layer.state, { herdId });
    expect((after.data as { coveragePct: number }).coveragePct).toBe(
      (before.data as { coveragePct: number }).coveragePct,
    );
  });
});

describe('F-06 daily pasture intake uses the herd paddock', () => {
  test('positive: a herd assigned to a bare paddock draws no forage from a full field', () => {
    const { state, herdId } = buyBeef(buildStartingState(catalog));
    const fields = state.fields.map((field) => ({
      ...field,
      pastureAcres: 10,
      forageKgHa: 3_000,
    }));
    const paddocks = [
      {
        id: 'P-BARE',
        acres: 10,
        forageKgHa: 0,
        forageCeilingKgHa: 0,
        forageCeilingMaxKgHa: 1_000,
        restDays: 0,
        residualCm: 10,
        parasiteLoad: 0,
        fenceOk: true,
        waterHeated: false,
      },
    ];
    const assigned: FarmState = {
      ...state,
      fields,
      paddocks,
      livestock: state.livestock.map((herd) =>
        herd.id === herdId
          ? { ...herd, paddockId: 'P-BARE', feedReserveKg: 1_000 }
          : herd,
      ),
    };
    const unassigned: FarmState = {
      ...state,
      fields,
      paddocks,
      livestock: state.livestock.map((herd) =>
        herd.id === herdId ? { ...herd, feedReserveKg: 1_000 } : herd,
      ),
    };
    const nextAssigned = tickNight(assigned);
    const nextUnassigned = tickNight(unassigned);
    expect(herdOf(nextAssigned, herdId).feedReserveKg ?? 0).toBeLessThan(
      herdOf(nextUnassigned, herdId).feedReserveKg ?? 0,
    );
  });

  test('negative: paddock intake is bounded by the assigned paddock forage', () => {
    const bare = paddockPastureIntake({
      paddock: { acres: 10, forageKgHa: 0 },
      speciesId: 'beef_cow_calf',
      headAfterFox: 6,
      dailyFeedKgPerHead: 12,
    });
    expect(bare.pastureFeedKgPerHead).toBe(0);
    const full = paddockPastureIntake({
      paddock: { acres: 10, forageKgHa: 3_000 },
      speciesId: 'beef_cow_calf',
      headAfterFox: 6,
      dailyFeedKgPerHead: 12,
    });
    expect(full.pastureFeedKgPerHead).toBeGreaterThan(0);
    expect(full.paddock.forageKgHa).toBeLessThan(3_000);
  });
});

describe('F-07 a never-bedded beef herd accrues bedding staleness', () => {
  test('positive: eight nights without bedding produce a bedding reason and health debit', () => {
    const { state, herdId } = buyBeef(buildStartingState(catalog));
    let current = state;
    for (let day = 2; day <= 9; day += 1) {
      current = {
        ...tickNight(current, day),
        clock: clockOn(0, day, 'night'),
      };
    }
    const herd = herdOf(current, herdId);
    const status = careStatus(herd, current.clock);
    expect(status.reasons).toContain('bedding');
    expect(status.healthPenaltyPerDay).toBeGreaterThan(0);
    expect(beddingStalenessPenaltyPerDay(herd, current.clock)).toBeGreaterThan(
      0,
    );
  });

  test('negative: fresh bedding stays inside the seven-day dry window', () => {
    const { state, herdId } = buyBeef(buildStartingState(catalog));
    const bedded = {
      ...state,
      clock: clockOn(0, 7, 'morning'),
      livestock: state.livestock.map((herd) =>
        herd.id === herdId
          ? {
              ...herd,
              care: {
                lastBeddingYearIndex: 0,
                lastBeddingDay: 7,
                recentTasks: [],
              },
            }
          : herd,
      ),
    };
    const herd = herdOf(bedded, herdId);
    expect(beddingStalenessPenaltyPerDay(herd, clockOn(0, 9, 'morning'))).toBe(
      0,
    );
    expect(careStatus(herd, clockOn(0, 9, 'morning')).reasons).not.toContain(
      'bedding',
    );
  });
});

describe('F-08 per-animal withdrawal expires on the exact tick', () => {
  test('positive: 48-tick withdrawal blocks at tick 47 and allows at tick 48', () => {
    const base = buildStartingState(catalog);
    const withAnimals: FarmState = {
      ...base,
      livestock: base.livestock.map((herd) =>
        herd.id === 'H-001'
          ? {
              ...herd,
              individuals: [
                { id: 'A-1', herdId: 'H-001', status: 'active' as const },
              ],
            }
          : herd,
      ),
    };
    const treated = invoke('manage_livestock', withAnimals, {
      herdId: 'H-001',
      action: 'treat',
      product: 'antibiotic',
      doseMlPerHead: 5,
      route: 'oral',
      animalIds: ['A-1'],
    });
    expect(treated.code).toBe('OK');
    const animal = herdOf(treated.state, 'H-001').individuals?.find(
      (candidate) => candidate.id === 'A-1',
    );
    if (animal === undefined) throw new Error('missing treated animal');
    expect(animal.withdrawalUntilTick).toBe(48);
    expect(checkAnimalSaleAllowed(animal, 47).allowed).toBe(false);
    expect(checkAnimalSaleAllowed(animal, 48).allowed).toBe(true);
  });

  test('negative: a completed group treatment adds no extra animal-level day', () => {
    const state = buildStartingState(catalog);
    const treated = invoke('manage_livestock', state, {
      herdId: 'H-001',
      action: 'treat',
      product: 'antibiotic',
      doseMlPerHead: 5,
      route: 'oral',
    });
    expect(treated.code).toBe('OK');
    const animal = {
      id: 'A-2',
      herdId: 'H-001',
      status: 'active' as const,
      withdrawalUntilYearIndex: 0,
      withdrawalUntilDay: 13,
      withdrawalUntilTick: 48,
    };
    expect(checkAnimalSaleAllowed(animal, 48).allowed).toBe(true);
  });
});

describe('F-09 newbornCare bedding age is an absolute ordinal', () => {
  test('positive: a day-350 stamp inspected on year-two day 5 is twenty days old', () => {
    const base = buildStartingState(catalog);
    const herd: HerdState = {
      id: 'H-NEWBORN',
      speciesId: 'beef_cow_calf',
      head: 6,
      valueCents: 900_000,
      healthPct: 100,
      care: {
        lastBeddingYearIndex: 0,
        lastBeddingDay: 350,
        recentTasks: [],
      },
    };
    const state: FarmState = {
      ...base,
      clock: clockOn(1, 5, 'morning'),
      livestock: [...base.livestock, herd],
    };
    const projection = herdDecisionProjection(herd, state);
    expect(projection.newbornCare?.beddingAgeDays).toBe(20);
    expect(projection.newbornCare?.beddingDry).toBe(false);
  });

  test('negative: a two-day-old stamp reads two days and dry', () => {
    const base = buildStartingState(catalog);
    const herd: HerdState = {
      id: 'H-NEWBORN2',
      speciesId: 'beef_cow_calf',
      head: 6,
      valueCents: 900_000,
      healthPct: 100,
      care: {
        lastBeddingYearIndex: 0,
        lastBeddingDay: 3,
        recentTasks: [],
      },
    };
    const state: FarmState = {
      ...base,
      clock: clockOn(0, 5, 'morning'),
      livestock: [...base.livestock, herd],
    };
    const projection = herdDecisionProjection(herd, state);
    expect(projection.newbornCare?.beddingAgeDays).toBe(2);
    expect(projection.newbornCare?.beddingDry).toBe(true);
  });
});
