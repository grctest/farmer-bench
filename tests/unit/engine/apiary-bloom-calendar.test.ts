/** Bloom-calendar honey loop regressions: persistence, readouts, mowing and calibration. */
// @lat: [[unit-engine#Engine unit tests#calibrated forage weather in the apiary tick]]
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { CROP_IDS } from '../../../src/farmbench/catalog/schemas.ts';
import * as apiaryQualityModule from '../../../src/farmbench/engine/apiary-quality.ts';
import {
  apiaryObservationProjection,
  BLOOM_CROPS,
  FORAGE_CUT_NECTAR_WINDOW_DAYS,
} from '../../../src/farmbench/engine/apiary-quality.ts';
import {
  apiaryAlerts,
  CALIBRATED_APIARY,
  COLONY_WATER_L_PER_TICK,
  createApiarySystem,
} from '../../../src/farmbench/engine/bees.ts';
import { PHASES } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { fallbackArgKeysFor } from '../../../src/farmbench/tools/input-schema-fallbacks.ts';
import { manageBees } from '../../../src/farmbench/tools/livestock/registry-livestock-bees.ts';
import { fieldWorkToolEntries } from '../../../src/farmbench/tools/registry/field-work.ts';

const catalog = await loadCatalogBundle();

function canolaStand(stage: string) {
  return {
    ...createCropStand({
      cropId: 'canola',
      baseTempC: 10,
      gddTarget: 100,
      plantingDay: 60,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 200,
      yieldUnit: 'bu',
      valuation: {
        kind: 'annual',
        referencePriceCentsPerUnit: 500,
        harvestCostCentsPerUnit: 100,
        expectedCutsPerYear: 1,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 0,
      },
    }),
    stage,
  };
}

function bloomState(input: {
  readonly stage?: string;
  readonly day?: number;
  readonly seam?: boolean;
  readonly honeyKg?: number;
  readonly seeds?: boolean;
}): FarmState {
  const initial = buildStartingState(catalog);
  const fieldId = initial.fields[0]?.id ?? 'F-001';
  const stand =
    input.stage === undefined ? undefined : canolaStand(input.stage);
  return {
    ...initial,
    clock: {
      ...initial.clock,
      day: input.day ?? initial.clock.day,
      ticks: ((input.day ?? initial.clock.day) - 1) * 4,
      phase: 'morning',
    },
    fields: initial.fields.map((field) =>
      field.id === fieldId ? { ...field, cropStand: stand as never } : field,
    ),
    apiary: [
      {
        colony: {
          id: 'B-001',
          healthPct: 80,
          population: 20_000,
          honeyKg: input.honeyKg ?? 0,
          miteLevel: 0.1,
          waterL: 240,
        },
        valueCents: 25_000,
        placement: input.seam === true ? 'near_bloom' : 'yard',
        placementFactor: input.seam === true ? 1.15 : 1,
        placementConfigured: true,
      },
    ],
    apiarySeams: input.seam === true ? [{ colonyId: 'B-001', fieldId }] : [],
  };
}

describe('bloom-calendar honey loop', () => {
  test('F1: the apiary tick persists bloom-derived honey quality', () => {
    const state = bloomState({ stage: 'vegetative', day: 150, seam: true });
    const system = createApiarySystem(catalog.apiary);
    const next = system.run(state, {
      completedClock: { yearIndex: 0, day: 150, phase: 'night', ticks: 599 },
      seed: 'bloom-persist',
    });
    const entry = next.apiary[0];
    expect(entry?.honeyFloralPurityPct).toBe(88);
    expect(typeof entry?.honeyMoisturePct).toBe('number');
  });

  test('F1: harvest grades from persisted purity instead of the 92% default', () => {
    const state = bloomState({
      stage: 'vegetative',
      day: 150,
      seam: true,
      honeyKg: 10,
    });
    const entry = {
      ...state.apiary[0],
      honeyFloralPurityPct: 88,
      honeyMoisturePct: 17.5,
      honeyGrade: 'B' as const,
      storedGrade: 'B' as const,
    };
    const harvested = harvestHoney({ ...state, apiary: [entry] });
    expect(harvested.code).toBe('OK');
    const lot = harvested.state.inventory.find((item) =>
      item.id.startsWith('HNY-'),
    );
    expect(lot?.grade).toBe('B');
  });

  test('F2: manage_pasture mow_crop terminates a bloom stand and starts the blackout', () => {
    const tool = fieldWorkToolEntries.find(
      (entry) => entry.tool.name === 'manage_pasture',
    )?.tool;
    if (tool === undefined) throw new Error('missing manage_pasture');
    const state = bloomState({ stage: 'flowering', day: 120, seam: true });
    const fieldId = state.fields[0]?.id ?? 'F-001';
    const result = tool.invoke(
      state,
      { action: 'mow_crop', fieldId },
      { catalog },
    );
    expect(result.code).toBe('OK');
    const mown = result.state.fields[0];
    expect(mown?.cropStand).toBeUndefined();
    expect(mown?.lastForageCutDay).toBe(120);
    const observation = buildObservation(result.state, { navCents: 0 });
    const window = observation.fields[0]?.nectarWindow;
    expect(window?.bloomActive).toBe(false);
    expect(window?.basis).toContain('mown');
    expect(window?.enablingTool).toBe('manage_forage');
    expect(window?.cutBlackoutUntilDay).toBe(
      120 + FORAGE_CUT_NECTAR_WINDOW_DAYS,
    );
  });

  test('F3/F4: bloom state and nectar season agree across readouts', async () => {
    const session = createSession(await createRun({ seed: 'bloom-readouts' }));
    const state = bloomState({ stage: 'flowering', day: 85, seam: true });
    session.run = { ...session.run, state: state as never };

    const quality = await invokeTool(session, 'get_apiary_quality', {});
    const colony = (
      quality.data as {
        colonies: readonly {
          inBloom: boolean;
          nectarWindow: { bloomActive: boolean };
          nectarSeason: {
            startDay: number;
            endDay: number;
            active: boolean;
            dailyNectarFlowKg: number;
          };
        }[];
      }
    ).colonies[0];
    expect(colony?.inBloom).toBe(true);
    expect(colony?.nectarWindow.bloomActive).toBe(true);
    expect(colony?.nectarSeason).toEqual({
      startDay: 60,
      endDay: 240,
      active: true,
      dailyNectarFlowKg: catalog.apiary.colony.daily_nectar_flow_kg,
    });

    const observation = await invokeTool(session, 'get_observation', {});
    const apiaryRow = (
      observation.data as {
        apiary?: readonly {
          inBloom: boolean;
          nectarSeason: { startDay: number };
          forageGates: { bloom: number };
          bloomCalendar: readonly { forage?: string; startDay: number }[];
          nectarWindow: { bloomActive: boolean };
        }[];
      }
    ).apiary?.[0];
    expect(apiaryRow?.inBloom).toBe(true);
    expect(apiaryRow?.forageGates.bloom).toBe(1);
    expect(apiaryRow?.nectarSeason.startDay).toBe(60);
    expect(apiaryRow?.bloomCalendar[0]?.forage).toBe('dandelion');
    expect(apiaryRow?.nectarWindow.bloomActive).toBe(true);

    const inspection = await invokeTool(session, 'manage_bees', {
      action: 'inspect',
      colonyId: 'B-001',
    });
    const inspected = (
      inspection.data as readonly {
        projection: { bloomActive: boolean };
      }[]
    )[0];
    expect(inspected?.projection.bloomActive).toBe(true);

    const fieldStatus = await invokeTool(session, 'get_field_status', {
      fieldId: state.fields[0]?.id,
    });
    expect(
      (
        fieldStatus.data as {
          fields: readonly { nectarWindow?: { bloomActive: boolean } }[];
        }
      ).fields[0]?.nectarWindow?.bloomActive,
    ).toBe(true);
  });

  test('F5: inspect forage gates report the dearth bloom factor', () => {
    const state = bloomState({ stage: 'vegetative', day: 150, seam: true });
    const projection = apiaryObservationProjection({
      entry: state.apiary[0] as never,
      clock: state.clock,
      fields: state.fields,
      apiarySeams: state.apiarySeams ?? [],
    });
    expect(projection.bloomActive).toBe(false);
    expect(projection.forageGates.bloom).toBe(0.3);
  });

  test('F6: public tool schemas advertise site and colonyId', () => {
    const beesKeys = fallbackArgKeysFor('manage_bees');
    expect(beesKeys).toContain('site');
    expect(beesKeys).toContain('colonyId');
    const qualityKeys = fallbackArgKeysFor('get_apiary_quality');
    expect(qualityKeys).toContain('colonyId');
  });

  test('F8: BLOOM_CROPS only names reachable planted crops', () => {
    for (const cropId of BLOOM_CROPS) {
      expect(CROP_IDS as readonly string[]).toContain(cropId);
    }
    expect(BLOOM_CROPS).not.toContain('apple');
    expect(BLOOM_CROPS).not.toContain('almond');
  });

  test('F9: the engine exposes no duplicate forageReadoutFor', () => {
    expect(
      (apiaryQualityModule as unknown as Record<string, unknown>)
        .forageReadoutFor,
    ).toBeUndefined();
  });

  test('F10: blackout dates normalise across the crop-year boundary', () => {
    const state = bloomState({ stage: 'flowering', day: 360, seam: true });
    const fields = state.fields.map((field) =>
      field.id === state.fields[0]?.id
        ? { ...field, lastForageCutDay: 350, lastForageCutYearIndex: 0 }
        : field,
    );
    const projection = apiaryObservationProjection({
      entry: state.apiary[0] as never,
      clock: state.clock,
      fields,
      apiarySeams: state.apiarySeams ?? [],
    });
    expect(projection.nectarBlackout).toBe(true);
    expect(projection.cutBlackoutUntilYearIndex).toBe(1);
    expect(projection.cutBlackoutUntilDay).toBe(30);
    expect(projection.nectarWindow.enablingTool).toBe('manage_forage');
  });

  test('F11: forage_report ignores caller weather and bloom overrides', async () => {
    const session = createSession(await createRun({ seed: 'bloom-forage' }));
    const state = bloomState({ stage: 'flowering', day: 150, seam: true });
    session.run = { ...session.run, state: state as never };
    const plain = await invokeTool(session, 'manage_bees', {
      action: 'forage_report',
    });
    const forged = await invokeTool(session, 'manage_bees', {
      action: 'forage_report',
      tMaxC: 99,
      blooming: false,
    });
    expect(forged.code).toBe('OK');
    expect((forged.data as { blooming: boolean }).blooming).toBe(true);
    expect((forged.data as { forageIndex: number }).forageIndex).toBe(
      (plain.data as { forageIndex: number }).forageIndex,
    );
    expect((forged.data as { ignoredArgs?: string[] }).ignoredArgs).toEqual(
      expect.arrayContaining(['tMaxC', 'blooming']),
    );
  });

  test('F12: pre-winter honey harvest deadline and bloom alerts are actionable', () => {
    const state = bloomState({
      stage: 'flowering',
      day: 230,
      seam: true,
      honeyKg: 4,
    });
    const deadline = apiaryAlerts(state).find(
      (alert) => alert.id === 'apiary:harvest_deadline',
    );
    expect(deadline?.enablingTool).toBe('manage_bees action=harvest');

    const early = bloomState({ stage: undefined, day: 1, seam: false });
    const bloomAlert = apiaryAlerts(early).find(
      (alert) => alert.id === 'apiary:bloom',
    );
    expect(bloomAlert?.enablingTool).toBe('get_apiary_quality');
    expect(
      (bloomAlert?.data as { nextWindowStartDay?: number } | undefined)
        ?.nextWindowStartDay,
    ).toBeGreaterThan(1);
  });

  test('F4/01#4: observation apiary nectar window follows the colony seam field', () => {
    const state = bloomState({ stage: 'flowering', day: 150, seam: true });
    const secondField = state.fields[1];
    if (secondField === undefined) return;
    const withTwo = {
      ...state,
      fields: [
        ...state.fields,
        {
          ...secondField,
          id: 'F-SECOND',
          cropStand: undefined,
          lastForageCutDay: 149,
          lastForageCutYearIndex: 0,
        },
      ],
    };
    const observation = buildObservation(withTwo, { navCents: 0 });
    expect(observation.apiary?.[0]?.nectarWindow?.bloomActive).toBe(true);
    expect(
      observation.apiary?.[0]?.nectarWindow?.cutBlackoutUntilDay,
    ).toBeNull();
  });

  test('02#4: a second placement points at reposition', () => {
    const placed = manageBees(
      bloomState({ stage: 'flowering', day: 150, seam: true }),
      { action: 'place', colonyId: 'B-001', site: 'yard' },
      { catalog },
    );
    expect(placed.code).toBe('VALIDATION_ERROR');
    expect((placed.data as { enablingTool?: string }).enablingTool).toBe(
      'manage_bees action=reposition',
    );
  });

  test('F7: a healthy seeded season reaches the calibrated surplus-honey band', () => {
    const initial = buildStartingState(catalog);
    let state: FarmState = {
      ...initial,
      apiary: [
        {
          colony: {
            id: 'B-001',
            healthPct: 80,
            population: 20_000,
            honeyKg: 0,
            miteLevel: 0.1,
            waterL: 240 * PHASES.length * COLONY_WATER_L_PER_TICK,
          },
          valueCents: 25_000,
          syrupReserveKg: 80,
          syrupReserveValueCents: 8_000,
        },
      ],
    };
    const system = createApiarySystem({
      ...catalog.apiary,
      colony: {
        ...catalog.apiary.colony,
        annual_queen_failure_probability: 0,
      },
    });
    for (let day = 1; day <= 240; day += 1) {
      for (let index = 0; index < PHASES.length; index += 1) {
        const phase = PHASES[index] as (typeof PHASES)[number];
        state = system.run(state, {
          completedClock: {
            yearIndex: 0,
            day,
            phase,
            ticks: (day - 1) * PHASES.length + index,
          },
          seed: 'honey-season-baseline',
        });
      }
    }
    const pounds = (state.apiary[0]?.colony.honeyKg ?? 0) * 2.2046226218487757;
    expect(pounds).toBeGreaterThanOrEqual(
      CALIBRATED_APIARY.surplusHoneyLbPerHivePerYear.min,
    );
    expect(pounds).toBeLessThanOrEqual(
      CALIBRATED_APIARY.surplusHoneyLbPerHivePerYear.max,
    );
  });
});

function harvestHoney(state: FarmState) {
  return manageBees(
    { ...state, clock: { ...state.clock, phase: 'evening' } },
    { action: 'harvest' },
    { catalog, seed: 'bloom-harvest' },
  );
}
