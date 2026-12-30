/** Cold-wet newborn protection: unified bedding window, live creep/brooder windows and observation flags. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createLivestockSystem } from '../../../src/farmbench/engine/livestock.ts';
import {
  herdDiscipline,
  newbornAgeDaysFor,
} from '../../../src/farmbench/engine/livestock-husbandry.ts';
import { assessColdWetNewborn } from '../../../src/farmbench/engine/livestock-ration.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import {
  advanceHatcheryNight,
  placeChicks,
  registerPoultryCycle,
  setIncubatorEggs,
} from '../../../src/farmbench/engine/poultry.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { manageLivestock } from '../../../src/farmbench/tools/livestock/registry-livestock.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();

function herdBase(): {
  state: FarmState;
  herd: FarmState['livestock'][number];
} {
  const state = buildStartingState(catalog);
  const herd = state.livestock[0];
  if (herd === undefined) throw new TypeError('no starting herd');
  return { state, herd };
}

const input = {
  seed: 'cold-wet-fixes',
  day: 1,
  yearIndex: 0,
  phase: 'night',
  night: true,
  clockOrdinal: 1,
} as const;

// @lat: [[unit-engine#Cold-wet newborn protection]]
describe('cold-wet newborn protection fixes', () => {
  test('creep zone stays live through day 21 for a tracked litter', () => {
    const { herd } = herdBase();
    const cold = herdDiscipline(
      {
        ...herd,
        speciesId: 'swine',
        head: 10,
        newbornHead: 8,
        creepZoneWarmed: false,
      },
      { ...input, newbornAgeDays: 8 },
    );
    const warm = herdDiscipline(
      {
        ...herd,
        speciesId: 'swine',
        head: 10,
        newbornHead: 8,
        creepZoneWarmed: true,
      },
      { ...input, newbornAgeDays: 8 },
    );
    const pastWindow = herdDiscipline(
      {
        ...herd,
        speciesId: 'swine',
        head: 10,
        newbornHead: 8,
        creepZoneWarmed: false,
      },
      { ...input, newbornAgeDays: 22 },
    );
    expect(cold.headLost).toBeGreaterThan(0);
    expect(warm.headLost).toBe(0);
    expect(pastWindow.headLost).toBe(0);
  });

  test('brooder head loss lands on a tracked chick cohort', () => {
    const { herd } = herdBase();
    const cold = herdDiscipline(
      {
        ...herd,
        speciesId: 'layer',
        head: 500,
        newbornHead: 500,
        brooderTempC: 22,
        shelterKind: 'barn',
      },
      { ...input, newbornAgeDays: 2 },
    );
    const warm = herdDiscipline(
      {
        ...herd,
        speciesId: 'layer',
        head: 500,
        newbornHead: 500,
        brooderTempC: 34,
        shelterKind: 'barn',
      },
      { ...input, newbornAgeDays: 2 },
    );
    expect(cold.headLost).toBeGreaterThan(0);
    expect(warm.headLost).toBe(0);
  });

  test('bedding dryness and staleness use the absolute year ordinal', () => {
    const { state, herd } = herdBase();
    const yearBoundary: FarmState = {
      ...state,
      clock: { ...state.clock, yearIndex: 1, day: 5 },
      livestock: state.livestock.map((candidate) =>
        candidate.id === herd.id
          ? {
              ...candidate,
              care: {
                recentTasks: [],
                lastBeddingYearIndex: 0,
                lastBeddingDay: 360,
              },
            }
          : candidate,
      ),
    };
    const row = buildObservation(yearBoundary).herds.find(
      (candidate) => candidate.id === herd.id,
    );
    if (row === undefined) throw new TypeError('missing herd observation');
    expect(row.beddingDry).toBe(false);
    expect(row.beddingStale).toBe(true);
  });

  test('mature herds do not publish newborn cold-wet risk', () => {
    const { state, herd } = herdBase();
    const mature: FarmState = {
      ...state,
      clock: { ...state.clock, yearIndex: 0, day: 1 },
      livestock: state.livestock.map((candidate) =>
        candidate.id === herd.id
          ? { ...candidate, speciesId: 'layer', head: 100, daysSinceBirth: 126 }
          : candidate,
      ),
    };
    const row = buildObservation(mature).herds.find(
      (candidate) => candidate.id === herd.id,
    );
    if (row === undefined) throw new TypeError('missing herd observation');
    expect(row.newbornColdWetRisk).toBe(false);
  });

  test('wind tightens the cold-wet exposure band', () => {
    const calm = assessColdWetNewborn({
      shelterKind: 'open',
      beddingDry: true,
      tMinC: 2,
      precipMm: 1,
      newborn: true,
    });
    const windy = assessColdWetNewborn({
      shelterKind: 'open',
      beddingDry: true,
      tMinC: 2,
      precipMm: 1,
      windMs: 10,
      newborn: true,
    });
    expect(calm.code).toBe('SHELTER_OK');
    expect(windy.code).toBe('COLD_WET_RISK');
  });

  test('get_herd_status publishes creep state and scopes the risk flag', () => {
    const { state, herd } = herdBase();
    const tool = findTool('get_herd_status');
    if (tool === undefined) throw new Error('missing get_herd_status');
    const swine: FarmState = {
      ...state,
      livestock: state.livestock.map((candidate) =>
        candidate.id === herd.id
          ? { ...candidate, speciesId: 'swine', head: 10 }
          : candidate,
      ),
    };
    const result = tool.invoke(swine, {}, { catalog, seed: input.seed });
    const rows = (result.data as { herds: Record<string, unknown>[] }).herds;
    const row = rows.find((candidate) => candidate['herdId'] === herd.id);
    const newborn = row?.['newborn'] as {
      creepZoneWarmed: boolean | null;
      creepAdequate: boolean;
      coldWetExposure: boolean | null;
      newbornColdWetRisk: boolean | null;
    };
    expect(newborn.creepZoneWarmed).toBeNull();
    expect(newborn.creepAdequate).toBe(false);
    expect(newborn.newbornColdWetRisk).not.toBe(true);
  });

  test('brooder observation follows the microclimate tool write', () => {
    const { state, herd } = herdBase();
    const layerState: FarmState = {
      ...state,
      livestock: state.livestock.map((candidate) =>
        candidate.id === herd.id
          ? { ...candidate, speciesId: 'layer' as const, head: 100 }
          : candidate,
      ),
    };
    const result = manageLivestock(
      layerState,
      { action: 'microclimate', herdId: herd.id, brooderTempC: 26 },
      { catalog },
    );
    expect(result.code).toBe('OK');
    const row = buildObservation(result.state).herds.find(
      (candidate) => candidate.id === herd.id,
    );
    if (row === undefined) throw new TypeError('missing herd observation');
    expect(row.brooder?.tempC).toBe(26);
  });

  test('newborn age derives from persisted birth and placement stamps', () => {
    const birth = {
      colostrum: { lastBirthYearIndex: 0, lastBirthDay: 1 },
    } as unknown as FarmState['livestock'][number];
    expect(newbornAgeDaysFor(birth, 9)).toBe(8);
    const placed = {
      poultryCycle: {
        incubatorCapacityEggs: 100,
        moltCount: 0,
        batches: [{ birdCount: 5, placementYearIndex: 0, placementDay: 1 }],
      },
    } as unknown as FarmState['livestock'][number];
    expect(newbornAgeDaysFor(placed, 5)).toBe(4);
  });

  test('placeChicks persists the placed chick cohort for brooder losses', () => {
    const nightOn = (yearIndex: number, day: number) =>
      clockAtTick((yearIndex * 365 + day - 1) * 4 + 3);
    const { state, herd } = herdBase();
    const registered = registerPoultryCycle(state, herd.id);
    if (!registered.ok) throw new TypeError('register failed');
    const incubated = setIncubatorEggs(
      registered.state,
      herd.id,
      200,
      registered.state.clock,
    );
    if (!incubated.ok) throw new TypeError('incubation failed');
    const later = {
      ...incubated.state,
      clock: nightOn(incubated.state.clock.yearIndex, 22),
    };
    const hatched = advanceHatcheryNight(later, later.clock, 'cold-wet-seed');
    const batch = hatched.livestock[0]?.poultryCycle?.batches.find(
      (candidate) => !candidate.id.endsWith('-SEED'),
    );
    if (batch === undefined) throw new TypeError('no batch');
    const placed = placeChicks(hatched, herd.id, batch.id, hatched.clock);
    expect(placed.ok).toBe(true);
    expect(placed.state.livestock[0]?.newbornHead).toBe(batch.hatched);
  });

  test('night tick carries the persisted 8-day litter into creep discipline', () => {
    const { state, herd } = herdBase();
    const setup = (warmed: boolean): FarmState => ({
      ...state,
      clock: { ...state.clock, yearIndex: 0, day: 9, phase: 'night' as const },
      livestock: state.livestock.map((candidate) =>
        candidate.id === herd.id
          ? {
              ...candidate,
              speciesId: 'swine' as const,
              head: 10,
              newbornHead: 8,
              creepZoneWarmed: warmed,
              shelterKind: 'barn' as const,
              daysSinceBirth: 300,
              colostrum: {
                lastBirthYearIndex: 0,
                lastBirthDay: 1,
                newborns: 8,
                reserveL: 0,
                calvesFed: 0,
                calvesMissed: 0,
              },
              feedReserveKg: 500,
              waterReserveL: 2000,
            }
          : candidate,
      ),
    });
    const system = createLivestockSystem(catalog.animals);
    const runOne = (warmed: boolean) =>
      system.run(setup(warmed), {
        completedClock: {
          ...state.clock,
          yearIndex: 0,
          day: 9,
          phase: 'night',
        },
        seed: 'cold-wet-tick',
      }) as FarmState;
    const cold = runOne(false);
    const warm = runOne(true);
    const coldHerd = cold.livestock.find(
      (candidate) => candidate.id === herd.id,
    );
    const warmHerd = warm.livestock.find(
      (candidate) => candidate.id === herd.id,
    );
    expect(coldHerd?.head).toBeLessThan(warmHerd?.head ?? 0);
    expect(
      cold.notices.some(
        (notice) =>
          notice.code === 'HUSBANDRY_DISCIPLINE' &&
          /creep/i.test(notice.message),
      ),
    ).toBe(true);
  });
});
