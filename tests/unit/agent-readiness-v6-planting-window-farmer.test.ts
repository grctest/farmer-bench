/** Regression tests for planting-window-farmer v6 findings (F28-A, L-01, L-02). */
// @lat: [[unit#Unit test suite#agent-readiness-v6-planting-window-farmer]]
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import type { CropStand } from '../../src/farmbench/engine/phenology.ts';
import { assertStateInvariants } from '../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { validateToolArgs } from '../../src/farmbench/runner/tool-validation.ts';
import {
  exportToolSchemas,
  findTool,
} from '../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const SEED = 'planting-window-v6';
const FIELD_ID = 'F-001';

async function baseState(): Promise<FarmState> {
  const run = await createRun({ seed: SEED });
  return run.state;
}

function withSoybeanStand(state: FarmState): FarmState {
  const stand = {
    cropId: 'soybean',
    baseTempC: 10,
    gddTarget: 1400,
    plantingDay: 80,
    plantingYear: state.clock.yearIndex,
    stage: 'vegetative',
    gddAccrued: 100,
    dailyQuality: 1,
    cumulativeQuality: 1,
    qualityAccumulator: null,
    qualityHistory: [],
    seedQuality: 1,
    soilClassMultiplier: 1,
    plantingFitness: 1,
    sensitivities: [1 / 6, 1 / 6, 1 / 6, 1 / 6, 1 / 6, 1 / 6],
    valuation: {
      kind: 'annual',
      referencePriceCentsPerUnit: 1000,
      harvestCostCentsPerUnit: 100,
      expectedCutsPerYear: 1,
      standLifeYears: 1,
      establishmentCostCentsPerAcre: 1000,
    },
    yieldPotentialPerAcre: 1,
    yieldUnit: 'bu',
    emergedPlantsPerAcre: 50_000,
    populationFactor: 1,
  } as unknown as CropStand;
  return {
    ...state,
    fields: state.fields.map((field) =>
      field.id === FIELD_ID ? { ...field, cropStand: stand } : field,
    ),
  };
}

function invokeTool(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
) {
  const tool = findTool(name);
  if (tool === undefined) throw new TypeError(`missing tool ${name}`);
  return tool.invoke(state, args, { seed: SEED, catalog });
}

describe('planting-window-farmer v6 regressions', () => {
  test('F28-A caller crop cannot override the persisted stand crop', async () => {
    const state = withSoybeanStand(await baseState());
    const withoutOverride = invokeTool('get_replant_advice', state, {
      fieldId: FIELD_ID,
    });
    const withOverride = invokeTool('get_replant_advice', state, {
      fieldId: FIELD_ID,
      crop_id: 'corn',
      cropId: 'corn',
      crop: 'corn',
    });
    const base = withoutOverride.data as {
      cropId: string | null;
      targetPlantsPerAcre: number | null;
      replantRecommended: boolean;
    };
    const over = withOverride.data as {
      cropId: string | null;
      targetPlantsPerAcre: number | null;
      replantRecommended: boolean;
      ignoredArgs?: readonly string[];
    };
    expect(base.cropId).toBe('soybean');
    expect(base.targetPlantsPerAcre).toBe(135_000);
    expect(base.replantRecommended).toBe(true);
    expect(over.cropId).toBe('soybean');
    expect(over.targetPlantsPerAcre).toBe(135_000);
    expect(over.replantRecommended).toBe(base.replantRecommended);
    expect(over.ignoredArgs).toContain('crop_id');
    expect(over.ignoredArgs).toContain('cropId');
    expect(over.ignoredArgs).toContain('crop');
  });

  test('F28-A caller plantingDay is echoed in ignoredArgs and never drives the trigger', async () => {
    const state = withSoybeanStand(await baseState());
    const result = invokeTool('get_replant_advice', state, {
      fieldId: FIELD_ID,
      plantingDay: 160,
    });
    const data = result.data as {
      plantingDay: number | null;
      replantRecommended: boolean;
      ignoredArgs?: readonly string[];
    };
    expect(data.plantingDay).toBe(80);
    expect(data.replantRecommended).toBe(true);
    expect(data.ignoredArgs).toContain('plantingDay');
  });

  test('L-01 replant advice schema admits crop, crop_id and rain override', () => {
    const schema = exportToolSchemas().find(
      (entry) => entry.name === 'get_replant_advice',
    );
    const properties = (schema?.inputSchema['properties'] ?? {}) as Record<
      string,
      unknown
    >;
    expect(Object.hasOwn(properties, 'crop')).toBe(true);
    expect(Object.hasOwn(properties, 'crop_id')).toBe(true);
    expect(Object.hasOwn(properties, 'rainMmLast48h')).toBe(true);
    expect(Object.hasOwn(properties, 'zone_id')).toBe(true);
    const tool = findTool('get_replant_advice');
    if (tool === undefined) throw new TypeError('missing tool');
    expect(validateToolArgs(tool, { fieldId: FIELD_ID, crop: 'corn' }).ok).toBe(
      true,
    );
    expect(
      validateToolArgs(tool, { field_id: FIELD_ID, crop_id: 'corn' }).ok,
    ).toBe(true);
    expect(
      validateToolArgs(tool, { fieldId: FIELD_ID, rainMmLast48h: 40 }).ok,
    ).toBe(true);
    expect(
      validateToolArgs(tool, { fieldId: FIELD_ID, notAKey: true }).ok,
    ).toBe(false);
  });

  test('L-02 persisted plant effect data rejects finalPlantingOverride', async () => {
    const state = await baseState();
    const base = state.fields[0];
    if (base === undefined) throw new TypeError('missing field');
    const polluted = {
      ...state,
      workOrders: [
        {
          id: 'WO-V6-PLANT-OVERRIDE',
          operation: 'plant',
          fieldId: base.id,
          acres: base.acres,
          machineId: null,
          operatorId: null,
          priority: 0,
          createdTick: 0,
          dueDay: null,
          status: 'complete',
          progressPct: 100,
          totalDistanceKm: 0,
          remainingDistanceKm: 0,
          areaRateAcH: 0,
          startedTick: 0,
          lastProgressTick: 0,
          pausedReason: null,
          pausedDay: null,
          pausedYearIndex: null,
          effectData: {
            kind: 'plant_crop',
            cropId: 'corn',
            seedUnits: 100,
            seedUnit: 'seeds/ac',
            populationFactor: 1,
            finalPlantingOverride: true,
          },
        },
      ],
    } as unknown as FarmState;
    const valid = {
      ...state,
      workOrders: [
        {
          ...polluted.workOrders[0],
          effectData: {
            kind: 'plant_crop',
            cropId: 'corn',
            seedUnits: 100,
            seedUnit: 'seeds/ac',
            populationFactor: 1,
          },
        },
      ],
    } as unknown as FarmState;
    expect(() => assertStateInvariants(valid)).not.toThrow();
    expect(() => assertStateInvariants(polluted)).toThrow(TypeError);
  });

  test('L-02 public plant_field still rejects finalPlantingOverride', async () => {
    const state = await baseState();
    const field = state.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    const result = invokeTool('plant_field', state, {
      fieldId: field.id,
      cropId: 'corn',
      seedUnits: 100,
      finalPlantingOverride: true,
    });
    expect(result.code).toBe('VALIDATION_ERROR');
  });
});
