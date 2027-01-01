/** Frost-chain readiness regressions (environmental report FR-01..FR-10). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createAgronomySystem } from '../../../src/farmbench/engine/agronomy.ts';
import { applyHarvestCompletion } from '../../../src/farmbench/engine/crop-completion-harvest.ts';
import { evaluateCropKillGates } from '../../../src/farmbench/engine/crop-kill-gates.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  advanceWaterOpsNight,
  armFrostProtection,
} from '../../../src/farmbench/engine/water-operations.ts';
import {
  FROST_CROP_HARDINESS_C,
  frostGuardActiveOn,
  frostPlantingGate,
  frostProtectionEligibility,
} from '../../../src/farmbench/engine/water-rights.ts';
import {
  dailyWeather,
  fieldWeatherProfileForField,
  frostHarvestGate,
  weatherForField,
} from '../../../src/farmbench/engine/weather.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const SEED = '1';

function standFor(
  cropId: string,
  stage: 'vegetative' | 'mature' = 'vegetative',
): NonNullable<FarmState['fields'][number]['cropStand']> {
  return {
    ...createCropStand({
      cropId,
      baseTempC: 10,
      gddTarget: 1_000,
      plantingDay: 1,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 200,
      yieldUnit: 'bu',
    }),
    stage,
  };
}

function harvestOrder(
  state: FarmState,
  fieldId: string,
  cropId: string,
): WorkOrderState {
  const field = state.fields.find((candidate) => candidate.id === fieldId);
  return {
    id: `WO-${cropId}-HARVEST`,
    operation: 'harvest',
    fieldId,
    acres: field?.acres ?? 0,
    machineId: null,
    operatorId: null,
    priority: 0,
    createdTick: state.clock.ticks,
    dueDay: null,
    status: 'complete',
    progressPct: 100,
    totalDistanceKm: 0,
    remainingDistanceKm: 0,
    areaRateAcH: 0,
    startedTick: state.clock.ticks,
    lastProgressTick: state.clock.ticks,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
    effectData: { kind: 'harvest_crop', cropId },
  };
}

describe('FR-01 frost kill resolves on the night tick only', () => {
  test('day phases skip the frost verdict; night kills an unguarded stand', () => {
    for (const phase of ['morning', 'afternoon', 'evening'] as const) {
      const verdict = evaluateCropKillGates({
        stage: 'vegetative',
        cropId: 'corn',
        phase,
        frostMinC: -3,
      });
      expect(verdict.killCause).toBeNull();
      expect(verdict.gradedFrostFactor).toBe(1);
    }
    const night = evaluateCropKillGates({
      stage: 'vegetative',
      cropId: 'corn',
      phase: 'night',
      frostMinC: -3,
    });
    expect(night.killCause).toBe('frost');
    const rescued = evaluateCropKillGates({
      stage: 'vegetative',
      cropId: 'corn',
      phase: 'night',
      frostMinC: -3,
      guardedLastNight: true,
      frostGuardSurvivalFactor: 0.85,
    });
    expect(rescued.killCause).toBeNull();
    expect(rescued.frostSurvivalFactor).toBe(0.85);
  });

  test('a same-night arm rescues the stand across all four phases of a cold day', async () => {
    const base = await buildStartingState(await loadCatalogBundle());
    const fieldId = base.fields[0]?.id ?? '';
    const day = 20;
    const stand = standFor('corn');
    const buildState = (guarded: boolean): FarmState => ({
      ...base,
      fields: base.fields.map((field) =>
        field.id === fieldId
          ? {
              ...field,
              cropStand: stand,
              ...(guarded
                ? { frostGuardOrdinal: day, frostGuardSurvivalFactor: 0.85 }
                : {}),
            }
          : field,
      ),
    });
    const agronomy = createAgronomySystem();
    const runPhase = (
      state: FarmState,
      phase: 'morning' | 'afternoon' | 'evening' | 'night',
    ) => {
      const clock = {
        ...state.clock,
        yearIndex: 0,
        day,
        phase,
        ticks: (day - 1) * 4,
      };
      return agronomy.run(
        { ...state, clock },
        { completedClock: clock, seed: SEED },
      );
    };
    for (const phase of ['morning', 'afternoon', 'evening'] as const) {
      const next = runPhase(buildState(false), phase);
      expect(
        next.fields.find((field) => field.id === fieldId)?.cropStand?.stage,
      ).not.toBe('failed');
    }
    const unguardedNight = runPhase(buildState(false), 'night');
    expect(
      unguardedNight.fields.find((field) => field.id === fieldId)?.cropStand
        ?.stage,
    ).toBe('failed');
    for (const phase of ['morning', 'afternoon', 'evening', 'night'] as const) {
      const guarded = runPhase(buildState(true), phase);
      expect(
        guarded.fields.find((field) => field.id === fieldId)?.cropStand?.stage,
      ).not.toBe('failed');
    }
  });
});

describe('FR-02 every catalog crop has a frost-hardiness row', () => {
  test('every catalog crop is listed and soybean is gated', async () => {
    const catalog = await loadCatalogBundle();
    for (const crop of catalog.crops.crops) {
      expect(Object.hasOwn(FROST_CROP_HARDINESS_C, crop.id)).toBe(true);
    }
    expect(FROST_CROP_HARDINESS_C['soybean']).toBeDefined();
    expect(
      frostPlantingGate({ cropId: 'soybean', forecastMinC: -3 }).gated,
    ).toBe(true);
    expect(
      frostHarvestGate({ cropId: 'soybean', forecastMinC: -3 }).gated,
    ).toBe(true);
    expect(
      frostProtectionEligibility({ cropId: 'soybean', forecastMinC: -3 })
        .eligible,
    ).toBe(true);
  });
});

describe('FR-03 guard predicate and observation decode agree with agronomy', () => {
  test('same-night predicate and guard readout decode', async () => {
    expect(frostGuardActiveOn(366, 1, 1)).toBe(true);
    expect(frostGuardActiveOn(365, 1, 1)).toBe(false);
    const run = await createRun({ seed: SEED });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const day = 20;
    const state: FarmState = {
      ...run.state,
      clock: { ...run.state.clock, day, ticks: (day - 1) * 4 },
      fields: run.state.fields.map((candidate) =>
        candidate.id === field.id
          ? {
              ...candidate,
              frostGuardOrdinal: day,
              frostGuardSurvivalFactor: 0.85,
            }
          : candidate,
      ),
    };
    const observation = findTool('get_observation')?.invoke(
      state,
      {},
      {
        catalog: run.catalog,
        seed: SEED,
      },
    );
    const fields =
      (
        observation?.data as
          | {
              fields?: readonly {
                id: string;
                frostGuard?: {
                  ordinal: number;
                  day: number;
                  yearIndex: number;
                  armed: boolean;
                };
              }[];
            }
          | undefined
      )?.fields ?? [];
    expect(fields.find((row) => row.id === field.id)?.frostGuard).toMatchObject(
      {
        ordinal: day,
        day,
        yearIndex: 0,
        armed: true,
      },
    );
  });
});

describe('FR-04 arming resolution reads the field microclimate', () => {
  test('a cold frost pocket lowers the field forecast below the regional reading', async () => {
    const base = await buildStartingState(await loadCatalogBundle());
    const fieldId = base.fields[0]?.id ?? '';
    let day = 2;
    while (day <= 60 && dailyWeather(SEED, day).tMinC <= 2) day += 1;
    expect(day).toBeLessThanOrEqual(60);
    const clock = { ...base.clock, day, ticks: (day - 1) * 4 };
    const state: FarmState = {
      ...base,
      clock,
      fields: base.fields.map((field) =>
        field.id === fieldId
          ? { ...field, microclimate: { frostPocketOffsetC: -8 } }
          : field,
      ),
    };
    const field = state.fields.find((candidate) => candidate.id === fieldId);
    if (field === undefined) throw new Error('missing field');
    const regional = dailyWeather(SEED, day);
    const local = weatherForField({
      seed: SEED,
      ...(state.climate === undefined ? {} : { climate: state.climate }),
      yearIndex: 0,
      day,
      fieldId,
      profile: fieldWeatherProfileForField(field),
    });
    expect(regional.tMinC).toBeGreaterThan(0);
    expect(local.tMinC).toBeLessThanOrEqual(0);
    const armed = armFrostProtection(state, fieldId, clock, 'pumpkin');
    if (!armed.ok) throw new Error('arm failed');
    const resolved = advanceWaterOpsNight(armed.state, clock, SEED);
    expect(
      resolved.fields.find((candidate) => candidate.id === fieldId)
        ?.frostGuardSurvivalFactor,
    ).toBe(0.85);
  });
});

describe('FR-05 harvest completion re-checks frost', () => {
  test('a completion-day freeze prices a booking made on a warm day', async () => {
    const run = await createRun({ seed: SEED });
    const catalog = run.catalog;
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const corn = catalog.crops.crops.find(
      (candidate) => candidate.id === 'corn',
    );
    if (corn === undefined) throw new Error('missing corn');
    const complete = (day: number, storedRisk?: number): number => {
      const state: FarmState = {
        ...run.state,
        fields: run.state.fields.map((candidate) =>
          candidate.id === field.id
            ? { ...candidate, cropStand: standFor('corn', 'mature') }
            : candidate,
        ),
      };
      const completedField = state.fields.find(
        (candidate) => candidate.id === field.id,
      );
      if (completedField === undefined)
        throw new Error('missing completed field');
      const clock = {
        ...state.clock,
        day,
        phase: 'afternoon' as const,
      };
      const completed = applyHarvestCompletion(
        state,
        harvestOrder(state, field.id, 'corn'),
        {
          kind: 'harvest_crop',
          cropId: 'corn',
          ...(storedRisk === undefined ? {} : { frostQualityRisk: storedRisk }),
        },
        completedField,
        0,
        corn,
        clock,
        catalog.grainHandling,
        SEED,
      );
      const lot = completed.inventory.at(-1) as
        | { valueCents?: number; quantity?: number }
        | undefined;
      return (lot?.valueCents ?? 0) / Math.max(1, lot?.quantity ?? 1);
    };
    const basePrice = corn.base_price?.amount_cents ?? 0;
    let warmDay = 90;
    while (warmDay <= 200) {
      const fieldForecast = weatherForField({
        seed: SEED,
        ...(run.state.climate === undefined
          ? {}
          : { climate: run.state.climate }),
        yearIndex: 0,
        day: warmDay,
        fieldId: field.id,
        profile: fieldWeatherProfileForField(field),
      });
      if (fieldForecast.tMinC > 4) break;
      warmDay += 1;
    }
    const warmValue = complete(warmDay);
    const coldValue = complete(20);
    const warmStoredValue = complete(warmDay, 0.4);
    expect(warmValue).toBeGreaterThan(basePrice * 0.8);
    expect(coldValue).toBeLessThan(basePrice * 0.7);
    expect(warmStoredValue).toBeLessThan(basePrice * 0.7);
  });
});

describe('FR-06..FR-08 orientation surfaces', () => {
  test('get_crop_guide exposes hardiness, tender flag and provisional flag', async () => {
    const run = await createRun({ seed: SEED });
    const guide = findTool('get_crop_guide')?.invoke(
      run.state,
      { crop: 'soybean' },
      { catalog: run.catalog, seed: SEED },
    );
    expect(guide?.code).toBe('OK');
    expect(guide?.data).toMatchObject({
      frostHardinessC: FROST_CROP_HARDINESS_C['soybean'],
      frostTender: true,
      hardinessProvisional: false,
    });
  });

  test('get_field_status publishes weatherOutlook and frost buffers', async () => {
    const run = await createRun({ seed: SEED });
    const result = findTool('get_field_status')?.invoke(
      run.state,
      {},
      { catalog: run.catalog, seed: SEED },
    );
    const rows =
      (
        result?.data as
          | { fields?: readonly Record<string, unknown>[] }
          | undefined
      )?.fields ?? [];
    const row = rows[0];
    expect(row?.['weatherOutlook']).toMatchObject({
      enablingTool: 'get_weather_forecast',
    });
    expect(typeof row?.['frostBufferC']).toBe('number');
    expect(typeof row?.['maxFrostBufferC']).toBe('number');
  });

  test('get_protected_structure_status publishes the structure ceiling', async () => {
    const run = await createRun({ seed: SEED });
    const result = findTool('get_protected_structure_status')?.invoke(
      run.state,
      {},
      { catalog: run.catalog, seed: SEED },
    );
    expect(result?.code).toBe('OK');
    expect(result?.data).toMatchObject({
      structureCapacity: { max: 20, oneStructurePerField: false },
    });
  });

  test('a tender crop under a cold forecast raises a pre-frost arming alert', async () => {
    const run = await createRun({ seed: SEED });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const state: FarmState = {
      ...run.state,
      fields: run.state.fields.map((candidate) =>
        candidate.id === field.id
          ? { ...candidate, cropStand: standFor('corn') }
          : candidate,
      ),
    };
    const observation = findTool('get_observation')?.invoke(
      state,
      {},
      {
        catalog: run.catalog,
        seed: SEED,
      },
    );
    const alerts =
      (
        observation?.data as
          | {
              alerts?: readonly {
                id: string;
                enablingTool?: string;
              }[];
            }
          | undefined
      )?.alerts ?? [];
    const alert = alerts.find(
      (candidate) => candidate.id === `field:frost_forecast:${field.id}`,
    );
    expect(alert?.enablingTool).toBe('manage_water_ops');
  });
});
