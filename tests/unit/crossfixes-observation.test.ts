/** Acceptance tests for cross-wave observation disclosure wiring. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { activeBeneficialReleaseView } from '../../src/farmbench/engine/beneficials.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import {
  buildObservationContext,
  herdDetailView,
} from '../../src/farmbench/engine/observe-views.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { weatherForRunDay } from '../../src/farmbench/engine/weather.ts';

// @lat: [[unit#Unit test suite#crossfixes-observation]]
const catalog = await loadCatalogBundle();
const seed = 'crossfix-observation-seed';

/** Narrow structural probe for the cross-cutting observation slices. */
type LooseRecord = Readonly<Record<string, unknown>>;

interface ObservationProbe {
  readonly wildlife: {
    readonly controls: readonly LooseRecord[];
    readonly enablingTool: string;
  };
  readonly catalogues: {
    readonly beneficials: readonly LooseRecord[];
    readonly enablingTool: string;
  };
  readonly weather: { readonly solarMj: number };
  readonly fields: readonly {
    readonly waterBudget: {
      readonly droughtSeverity: number;
      readonly remainingLitres: number;
      readonly enablingTool: string;
      readonly sources: readonly {
        readonly id: string;
        readonly availabilityFactor: number;
        readonly reliableFlowLpm: number;
        readonly costCentsPerMl: number;
        readonly recommended: boolean;
      }[];
    };
    readonly beneficialReleases: readonly LooseRecord[];
  }[];
  readonly sales: {
    readonly credentials: {
      readonly certifications: readonly (LooseRecord & {
        readonly cropIds?: readonly string[];
      })[];
    };
    readonly programHints?: readonly LooseRecord[];
  };
  readonly postharvest: {
    readonly lines: readonly { readonly remainingKg: number }[];
    readonly gradedLots: readonly LooseRecord[];
  };
  readonly alerts: readonly {
    readonly id: string;
    readonly enablingTool?: string;
    readonly message?: string;
  }[];
}

function probe(state: FarmState): ObservationProbe {
  return buildObservation(state, { seed }) as unknown as ObservationProbe;
}

/** Builds a base state with a wet regime and richer clock day. */
function wetState(day = 100): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    clock: { ...base.clock, day },
    climate: {
      ...base.climate,
      regime: {
        id: 'R-WET',
        regimeId: 'wet',
        kind: 'wet',
        startedYearIndex: 0,
        startedDay: 1,
        endsYearIndex: 2,
        endsDay: 365,
        severity: 1,
      },
    },
  };
}

describe('crossfix static catalogues', () => {
  test('wildlife and beneficial catalogues are published at the top level', () => {
    const observation = probe(wetState());
    expect(observation.wildlife.controls.length).toBeGreaterThan(0);
    expect(observation.wildlife.controls[0]).toMatchObject({
      id: expect.any(String),
      targetIds: expect.any(Array),
      costCentsPerAcre: expect.any(Number),
      efficacy: expect.any(Number),
      persistenceDays: expect.any(Number),
      habituationPerDay: expect.any(Number),
    });
    expect(observation.wildlife.enablingTool).toBe('install_wildlife_control');
    expect(observation.catalogues.beneficials.length).toBeGreaterThan(0);
    expect(observation.catalogues.enablingTool).toBe('release_beneficials');
  });
});

describe('crossfix weather and water observation', () => {
  test('solarMjToday matches the regime-adjusted settlement signal', () => {
    const state = wetState();
    const expected = weatherForRunDay({
      seed,
      climate: state.climate,
      yearIndex: state.clock.yearIndex,
      day: state.clock.day,
    });
    const observation = probe(state);
    expect(observation.weather.solarMj).toBe(expected.solarMj);
    const plain = weatherForRunDay({
      seed,
      climate: undefined,
      yearIndex: 0,
      day: state.clock.day,
    });
    expect(observation.weather.solarMj).not.toBe(plain.solarMj);
  });

  test('field water budget publishes drought cut, tariff and remaining litres', () => {
    const base = wetState();
    const state: FarmState = {
      ...base,
      clock: { ...base.clock, ticks: 40 },
      events: [
        ...base.events,
        {
          id: 'EV-CROSSFIX-DROUGHT',
          eventId: 'drought',
          name: 'Drought',
          day: 1,
          yearIndex: base.clock.yearIndex,
          phase: 'morning',
          startTick: 1,
          expiresAtTick: 400,
          severity: 'medium',
          affectedSystems: ['agronomy'],
        } as FarmState['events'][number],
      ],
    };
    const observation = probe(state);
    const budget = observation.fields[0]!.waterBudget;
    expect(budget.droughtSeverity).toBeGreaterThan(0);
    expect(budget.sources.length).toBeGreaterThan(0);
    expect(budget.sources[0]).toMatchObject({
      id: expect.any(String),
      availabilityFactor: expect.any(Number),
      reliableFlowLpm: expect.any(Number),
      costCentsPerMl: expect.any(Number),
    });
    expect(budget.sources.some((source) => source.recommended)).toBe(true);
    expect(budget.remainingLitres).toBeGreaterThanOrEqual(0);
    expect(budget.enablingTool).toBe('buy_water_right');
  });

  test('active beneficial releases disclose the settlement factor', () => {
    const base = wetState(20);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const state: FarmState = {
      ...base,
      fields: base.fields.map((candidate, index) =>
        index === 0
          ? {
              ...candidate,
              beneficials: [
                {
                  id: 'BEN-0-20-1',
                  beneficialId: 'lady_beetle',
                  releasedYearIndex: 0,
                  releasedDay: 20,
                  untilDay: 50,
                },
              ],
            }
          : candidate,
      ),
    };
    const projected = activeBeneficialReleaseView(
      state.fields[0] ?? field,
      state.clock,
    );
    expect(projected).toHaveLength(1);
    const observation = probe(state);
    expect(observation.fields[0]!.beneficialReleases).toMatchObject([
      {
        id: 'BEN-0-20-1',
        beneficialId: 'lady_beetle',
        daysRemaining: 31,
        enablingTool: 'release_beneficials',
      },
    ]);
  });
});

describe('crossfix credential and postharvest hints', () => {
  test('certification hints join catalog definitions and name the next tool', () => {
    const base = wetState();
    const state: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        certifications: {
          applications: [
            {
              id: 'CERT-1',
              certificationId: 'organic',
              status: 'applying',
              startedAt: base.clock,
              acres: 20,
              feeCents: 60_000,
              recordCount: 0,
            },
          ],
        },
      },
      programsState: {
        applications: ['crp:signup'],
        funds: base.programsState?.funds ?? {},
      },
    };
    const observation = probe(state);
    const credentials = observation.sales.credentials;
    expect(credentials.certifications[0]!).toMatchObject({
      expectedRecords: 1,
      recordsComplete: false,
      enablingTool: 'log_certification_record',
    });
    expect(credentials.certifications[0]!.cropIds).toContain('corn');
    expect(observation.sales.programHints ?? []).toContainEqual({
      id: 'crp:signup',
      enablingTool: 'get_programs',
    });
  });

  test('postharvest observation exposes graded-lot age and line capacity', () => {
    const base = wetState(30);
    const state: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        postharvest: {
          lines: [
            {
              id: 'PH-1',
              kind: 'grader_sizer',
              installedYearIndex: 0,
              installedDay: 1,
              conditionPct: 100,
            },
          ],
          processedKg: { '0:30': { 'PH-1': 8000 } },
        },
      },
      inventory: [
        {
          id: 'L-1',
          productId: 'apple',
          quantity: 100,
          unit: 'kg',
          valueCents: 1000,
          grade: 'A',
          gradedAtYearIndex: 0,
          gradedAtDay: 15,
          gradedShelfLifeDays: 7,
        } as unknown as FarmState['inventory'][number],
      ],
    };
    const context = buildObservationContext(state, { seed });
    expect(context).toBeDefined();
    const observation = probe(state);
    const view = observation.postharvest;
    expect(view.lines[0]!.remainingKg).toBe(0);
    expect(view.gradedLots[0]!).toMatchObject({
      lotId: 'L-1',
      ageDays: 15,
      shelfLifeDays: 7,
      spoiled: false,
      enablingTool: 'sell_direct',
    });
    const alert = observation.alerts.find(
      (item) =>
        item.id === 'postharvest:L-1:shelf_life' ||
        String(item.message).includes('graded lot L-1'),
    );
    expect(alert?.enablingTool).toBe('sell_direct');
  });
});

describe('herd detail projection completeness', () => {
  test('publishes egg-lay, flock, standstill, mineral, nutrition and treatment clocks', () => {
    const detail = herdDetailView({
      id: 'H-1',
      speciesId: 'layer',
      head: 60,
      eggLay: {
        uncollectedEggs: 12,
        layingHead: 50,
        layMultiplier: 0.9,
        enablingTool: 'perform_species_chore action=collect_eggs',
        enablingId: 'collect_eggs',
        data: { choreId: 'collect_eggs', action: 'collect_eggs' },
      },
      flock: {
        registered: true,
        photoperiodHours: 14,
        daysToMolt: 5,
        moltRecoveryRemaining: 0,
        enablingTool: 'manage_poultry action=status',
      },
      standstill: { daysRemaining: 3, quarantined: false },
      mineral: { deficiencyFlags: ['copper'], copperBand: 'low' },
      nutrition: {
        conditionScore: 3,
        feedDaysRemaining: 4,
        waterDaysRemaining: 2,
        frozenWaterFraction: 0,
        readyForMarket: null,
      },
      withdrawalClocks: [
        {
          treatmentId: 'T-1',
          product: 'Penicillin',
          startedTick: 1,
          withdrawalUntilTick: 9,
          ticksRemaining: 8,
          daysRemaining: 2,
        },
      ],
      poultryBatches: [],
    });
    expect(detail.eggLay?.layingHead).toBe(50);
    expect(detail.flock?.photoperiodHours).toBe(14);
    expect(detail.standstill?.daysRemaining).toBe(3);
    expect(detail.mineral?.copperBand).toBe('low');
    expect(detail.nutrition?.feedDaysRemaining).toBe(4);
    expect(detail.withdrawalClocks?.[0]?.product).toBe('Penicillin');
  });

  test('absent source fields stay absent in the detail', () => {
    const detail = herdDetailView({ id: 'H-2', speciesId: 'sheep', head: 10 });
    expect(detail.eggLay).toBeUndefined();
    expect(detail.flock).toBeUndefined();
    expect(detail.withdrawalClocks).toBeUndefined();
  });
});
