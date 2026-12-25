/** Round-4 engine field projections: wildlife controls and per-species reads. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { buildSalesObservationSlices } from '../../src/farmbench/engine/observe-views.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  controlEfficacy,
  wildlifeFieldFactor,
} from '../../src/farmbench/engine/wildlife.ts';

// @lat: [[unit#Unit test suite#backlog-r4-engine-fields-a]]
const base = await createRun({ seed: 'r4-engine-fields-a' });
const catalog = await loadCatalogBundle();

function wildlifeState(patch: {
  readonly controls: readonly {
    readonly id: string;
    readonly controlId: string;
    readonly installedYearIndex: number;
    readonly installedDay: number;
  }[];
  readonly observations: readonly {
    readonly id: string;
    readonly yearIndex: number;
    readonly day: number;
    readonly values: Readonly<Record<string, number>>;
  }[];
}): FarmState {
  return {
    ...base.state,
    fields: [
      {
        ...base.state.fields[0],
        cropStand: {
          ...(base.state.fields[0]?.cropStand ?? {}),
          cropId: 'corn',
          stage: 'vegetative',
          qualityHistory: [],
          plantingYear: base.state.clock.yearIndex,
          plantingDay: Math.max(1, base.state.clock.day - 20),
        },
        wildlife: patch,
      } as unknown as FarmState['fields'][number],
    ],
    livestock: [],
    apiary: [],
  } as unknown as FarmState;
}

describe('round-4 engine field projections', () => {
  test('wildlife observation publishes per-species pressure and vulnerability', () => {
    const state = wildlifeState({
      controls: [],
      observations: [
        {
          id: 'WS-R4',
          yearIndex: base.state.clock.yearIndex,
          day: base.state.clock.day,
          values: { deer: 0.6, crow: 0.2 },
        },
      ],
    });
    const row = buildObservation(state, { navCents: 0 }).fields[0]!;
    const species = row.wildlifeObservation?.species;
    expect(species?.length).toBeGreaterThanOrEqual(5);
    const deer = species?.find((entry) => entry.id === 'deer');
    expect(deer?.pressure).toBe(0.6);
    expect(deer?.vulnerableToday).toBe(true);
    expect(deer?.damageRemaining).toBe(1);
    const crow = species?.find((entry) => entry.id === 'crow');
    expect(crow?.pressure).toBe(0.2);
  });

  test('wildlife observation publishes installed control decay and days left', () => {
    const state = wildlifeState({
      controls: [
        {
          id: 'WC-R4',
          controlId: 'bird_netting',
          installedYearIndex: base.state.clock.yearIndex,
          installedDay: base.state.clock.day,
        },
      ],
      observations: [],
    });
    const row = buildObservation(state, { navCents: 0 }).fields[0]!;
    const control = row.wildlifeObservation?.controls?.[0];
    expect(control?.controlId).toBe('bird_netting');
    expect(control?.name).toBe('Bird netting');
    expect(control?.efficacy).toBe(
      controlEfficacy(state.fields[0]!.wildlife!.controls[0]!, state.clock),
    );
    expect(control?.daysRemaining).toBe(120);
    expect(control?.habituationPerDay).toBe(0.0005);
    expect(control?.expired).toBe(false);
  });

  test('wildlife observation publishes the whole-field yield factor with a seed', () => {
    const state = wildlifeState({
      controls: [],
      observations: [
        {
          id: 'WS-R4B',
          yearIndex: base.state.clock.yearIndex,
          day: base.state.clock.day,
          values: { deer: 0.8 },
        },
      ],
    });
    const seed = 'r4-engine-fields-a-seed';
    const row = buildObservation(state, { navCents: 0, seed }).fields[0]!;
    expect(row.wildlifeObservation?.fieldFactor).toBe(
      wildlifeFieldFactor(state.fields[0]!, state.clock, seed),
    );
  });

  test('sunflower bird exposure publishes band, start day and loss-to-date', () => {
    const state = wildlifeState({
      controls: [],
      observations: [],
    }) as unknown as {
      fields: {
        cropStand: { cropId: string; stage: string; birdDamagePct?: number };
      }[];
    } & FarmState;
    state.fields[0]!.cropStand = {
      ...state.fields[0]!.cropStand,
      cropId: 'sunflower',
      stage: 'mature',
      birdDamagePct: 12,
    };
    const row = buildObservation(state, { navCents: 0 }).fields[0]!;
    const exposure = row.wildlifeObservation?.birdExposure;
    expect(exposure?.damagePct).toBeGreaterThanOrEqual(12);
    expect(exposure?.band).toBe('moderate');
    expect(exposure?.exposureStartDay).toBeGreaterThanOrEqual(1);
    expect(exposure?.enablingTool).toBe('install_wildlife_control');
  });

  test('cover-mix observation publishes gdd, seeded day, seed-set and frost risk', () => {
    const state = {
      ...base.state,
      fields: [
        {
          ...base.state.fields[0],
          cropStand: {
            ...(base.state.fields[0]!.cropStand ?? {}),
            cropId: 'cover_mix',
            stage: 'vegetative',
            qualityHistory: [],
            plantingYear: base.state.clock.yearIndex,
            plantingDay: 1,
            gddAccrued: 300,
            gddTarget: 750,
          },
        },
      ],
      livestock: [],
      apiary: [],
    } as unknown as FarmState;
    const row = buildObservation(state, { navCents: 0 }).fields[0]!;
    const mix = row.coverMix;
    expect(mix?.gddAccrued).toBe(300);
    expect(mix?.gddFraction).toBe(0.4);
    expect(mix?.seededDay).toBe(1);
    expect(mix?.seedSet).toBe(false);
    expect(typeof mix?.frostRisk).toBe('boolean');
  });

  test('herd observation publishes nutrition tiers and newborn care numbers', () => {
    const herd = base.state.livestock[0]!;
    const state = {
      ...base.state,
      livestock: [
        {
          ...herd,
          conditionScore: 3,
          conditionScoreHistory: [4, 3.5, 3],
          colostrum: { ...(herd.colostrum ?? {}), newborns: 2 },
          care: { ...(herd.care ?? {}), lastBeddingDay: 1 },
          feedReserveKg: 10,
          waterReserveL: 10,
        },
      ],
    } as unknown as FarmState;
    const row = buildObservation(state, { navCents: 0 }).herds[0]!;
    expect(typeof row.nutrition?.feedShare).toBe('number');
    expect(typeof row.nutrition?.thirstTier).toBe('string');
    expect(row.nutrition?.conditionTrendFalling).toBe(true);
    expect(row.nutrition?.basis).toBe('advisory-projection');
    expect(row.welfare?.basis).toBe('persisted-state');
    expect(row.newbornCare?.cohortHead).toBe(2);
    expect(row.newbornCare?.beddingAgeDays).not.toBeNull();
  });

  test('field observation publishes displayName, organic matter and zone crop', () => {
    const baseField = base.state.fields[0]!;
    const state = {
      ...base.state,
      fields: [
        {
          ...baseField,
          zones: [
            {
              id: 'Z1',
              name: 'North strip',
              acres: 10,
              cropStand: { cropId: 'corn', stage: 'vegetative' },
            },
          ],
        },
      ],
      livestock: [],
      apiary: [],
    } as unknown as FarmState;
    const row = buildObservation(state, { navCents: 0 }).fields[0]!;
    expect(row.displayName).toBe(baseField.parcelId);
    expect(row.organicMatterPct).toBe(baseField.soil.organicMatterPct);
    expect(row.zones?.[0]?.displayName).toBe('Z1');
    expect(row.zones?.[0]?.cropId).toBe('corn');
  });

  test('asset watch publishes flood exposure and the engine flood loss cap', () => {
    const observation = buildObservation(base.state, { navCents: 0 });
    const rows = observation.infrastructure?.assetWatch ?? [];
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) {
      expect(typeof row.floodExposed).toBe('boolean');
      expect(row.floodLossPerDayCents).toBeGreaterThan(0);
      expect(row.floodDeadlineDays).toBeGreaterThan(0);
    }
  });

  test('deadstock disposal publishes hours remaining and a warning band', () => {
    const herd = base.state.livestock[0]!;
    const state = {
      ...base.state,
      livestock: [
        {
          ...herd,
          healthPct: 20,
          movements: [
            {
              id: 'MV-R4',
              kind: 'death',
              yearIndex: base.state.clock.yearIndex,
              day: Math.max(1, base.state.clock.day - 1),
              head: 1,
            },
          ],
          care: { ...(herd.care ?? {}), recentTasks: [] },
        },
      ],
    } as unknown as FarmState;
    const row = buildSalesObservationSlices(state, false)?.disposal?.[0];
    expect(row?.hoursRemaining).toBe(
      Math.round((row!.deadlineHours - row!.daysSinceDeath * 24) * 10) / 10,
    );
    expect(row?.overdue).toBe(false);
    expect(['ok', 'due', 'overdue']).toContain(row?.warningBand as string);
  });

  test('apiary observation publishes the credited block and rental credit', () => {
    const state = {
      ...base.state,
      apiary: [
        {
          colony: {
            id: 'COL-R4',
            healthPct: 90,
            population: 20000,
            honeyKg: 10,
            miteLevel: 0.1,
          },
          valueCents: 1000,
        },
      ],
      apiarySeams: [{ colonyId: 'COL-R4', fieldId: base.state.fields[0]!.id }],
      apiaryContracts: [
        {
          id: 'AC-R4',
          yearIndex: base.state.clock.yearIndex,
          startDay: 1,
          endDay: 365,
          feeCentsPerHive: 1000,
          colonyIds: ['COL-R4'],
          acceptedYearIndex: base.state.clock.yearIndex,
          acceptedDay: 1,
          status: 'accepted',
        },
      ],
    } as unknown as FarmState;
    const row = buildObservation(state, { navCents: 0 }).apiary?.[0]!;
    expect(row.creditedBlockId ?? '').toBe(base.state.fields[0]!.id);
    expect(row.rentedForPollination).toBe(true);
    expect(row.hiveValueCents).toBe(1000);
    expect(typeof row.forageGates?.temperature).toBe('number');
    expect(row.forageGates?.grounded).toBe(false);
  });

  test('herd colostrum publishes hours left and a three-state reading', () => {
    const herd = base.state.livestock[0]!;
    const state = {
      ...base.state,
      livestock: [
        {
          ...herd,
          speciesId: 'dairy_cow',
          colostrum: {
            newborns: 2,
            calvesFed: 1,
            calvesMissed: 1,
            reserveL: 3,
            lastBirthYearIndex: base.state.clock.yearIndex,
            lastBirthDay: base.state.clock.day,
          },
        },
      ],
    } as unknown as FarmState;
    const row = buildObservation(state, { navCents: 0 }).herds[0]!;
    expect(row.colostrum?.reading).toBe('partial');
    expect(row.colostrum?.windowHoursLeft ?? 0).toBeGreaterThan(0);
  });

  test('herd observation publishes outbreak driver and recent predation rows', () => {
    const herd = base.state.livestock[0]!;
    const state = {
      ...base.state,
      livestock: [
        {
          ...herd,
          disease: {
            pathogen: 'high_path_ai',
            severity: 0.4,
            daysRemaining: 5,
            quarantined: true,
            withinHerdPrevalencePct: 12,
          },
          predation: {
            events: [
              {
                id: 'PR-R4',
                predatorId: 'coyote',
                yearIndex: base.state.clock.yearIndex,
                day: base.state.clock.day,
                kind: 'kill',
                head: 1,
              },
            ],
          },
        },
      ],
    } as unknown as FarmState;
    const row = buildObservation(state, { navCents: 0 }).herds[0]!;
    expect(row.outbreak?.pathogen).toBe('high_path_ai');
    expect(row.outbreak?.withinHerdPrevalencePct).toBe(12);
    expect(row.recentPredationEvents?.[0]?.predatorId).toBe('coyote');
  });

  test('field observation publishes trafficability bounds from soil', () => {
    const row = buildObservation(base.state, { navCents: 0 }).fields[0]!;
    expect(row.trafficabilityMaxWfps).toBe(0.75);
    expect(row.trafficabilityMaxWaterFraction).toBe(0.85);
  });

  test('field observation publishes the catalogue harvest window', () => {
    const state = {
      ...base.state,
      fields: [
        {
          ...base.state.fields[0],
          cropStand: {
            ...(base.state.fields[0]!.cropStand ?? {}),
            cropId: 'oats',
            stage: 'vegetative',
            qualityHistory: [],
            plantingYear: base.state.clock.yearIndex,
            plantingDay: 1,
          },
        },
      ],
      livestock: [],
      apiary: [],
    } as unknown as FarmState;
    const row = buildObservation(state, { navCents: 0, catalog }).fields[0]!;
    expect(row.harvestWindow?.startMonth).toBe(7);
    expect(row.harvestWindow?.startDay).toBe(5);
    expect(row.harvestWindow?.endDay).toBe(25);
  });
});
