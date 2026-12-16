import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  CROP_PROTECTION_LABELS,
  CROP_STAGE_LADDER,
  checkApplicationLabel,
  cropLabeledForProduct,
  isRootWeightLot,
  labeledProtectionProductsForCrop,
  protectionProductLabel,
  regradedRootGrade,
  rootAwareSaleRedirect,
  stageWithinWindow,
} from '../../../src/farmbench/engine/application-constraints.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { fieldWorkToolEntries } from '../../../src/farmbench/tools/registry/field-work.ts';
import { observabilityToolEntries } from '../../../src/farmbench/tools/registry/observability.ts';
import { observeToolEntries } from '../../../src/farmbench/tools/registry/observe.ts';
import type { ToolDefinition } from '../../../src/farmbench/tools/registry-types.ts';
import { createPlantingWorkOrder } from '../../../src/farmbench/tools/registry-work-order-planting.ts';

// @lat: [[unit-tools#Tool unit tests#root-crop-disease-fixes]]
const catalog = await loadCatalogBundle();
const FIELD = 'F-001';

function base(): FarmState {
  return buildStartingState(catalog);
}

function entry(
  entries: readonly { readonly tool: ToolDefinition }[],
  name: string,
): ToolDefinition {
  const found = entries.find((candidate) => candidate.tool.name === name);
  if (found === undefined) throw new Error(`missing tool ${name}`);
  return found.tool;
}

describe('RC6 crop-indexed blight fungicide label', () => {
  test('the label is scoped to potato with a vegetative..flowering window', () => {
    const label = CROP_PROTECTION_LABELS['fungicide-blight'];
    expect(label).toBeDefined();
    expect(label?.crops).toEqual(['potato']);
    expect(label?.stageWindow).toEqual(['vegetative', 'flowering']);
    expect(label?.phiDays).toBe(7);
    expect(label?.bufferM).toBe(20);
    expect(labeledProtectionProductsForCrop('potato')).toContain(
      'fungicide-blight',
    );
    expect(labeledProtectionProductsForCrop('corn')).not.toContain(
      'fungicide-blight',
    );
  });

  test('label checks refuse unlabelled crops and out-of-window stages', () => {
    const label = CROP_PROTECTION_LABELS['fungicide-blight'];
    if (label === undefined) throw new Error('missing blight label');
    const product = protectionProductLabel('fungicide-blight', label);
    const baseConditions = {
      windMph: 2,
      hoursSinceRain: 24,
      temperatureF: 70,
      day: 100,
      rateLbPerAcre: 1,
      cropStage: 'vegetative',
      stageLadder: CROP_STAGE_LADDER,
      cropId: 'potato',
      plantBackElapsedDays: 0,
    };
    expect(checkApplicationLabel(product, baseConditions).allowed).toBe(true);
    expect(
      checkApplicationLabel(product, { ...baseConditions, cropId: 'corn' })
        .reason,
    ).toBe('CROP_UNLABELED');
    expect(
      checkApplicationLabel(product, {
        ...baseConditions,
        cropStage: 'planted',
      }).reason,
    ).toBe('STAGE_WINDOW');
    expect(
      checkApplicationLabel(product, {
        ...baseConditions,
        cropStage: 'grain_fill',
      }).reason,
    ).toBe('STAGE_CUTOFF');
    expect(cropLabeledForProduct(['potato'], 'sugar_beet')).toBe(false);
    expect(
      stageWithinWindow('planted', CROP_STAGE_LADDER, [
        'vegetative',
        'flowering',
      ]),
    ).toBe(false);
  });
});

describe('RC8 root settlement helpers', () => {
  test('storage loss regrades stored roots down the quality ladder', () => {
    expect(regradedRootGrade('US No. 1', 0.02)).toBe('US No. 1');
    expect(regradedRootGrade('US No. 1', 0.12)).toBe('US No. 2');
    expect(regradedRootGrade('US No. 1', 0.25)).toBe('US No. 3');
    expect(regradedRootGrade('US No. 2', 0.25)).toBe('sample');
    expect(regradedRootGrade('US No. 3', 0.25)).toBe('sample');
    expect(regradedRootGrade('sample', 0.5)).toBe('sample');
    expect(regradedRootGrade(null, 0.5)).toBeNull();
  });

  test('root weight lots redirect to spot sales', () => {
    expect(rootAwareSaleRedirect('potato', 'cwt')).toEqual(['sell_spot']);
    expect(rootAwareSaleRedirect('sugar_beet', 't')).toEqual(['sell_spot']);
    expect(rootAwareSaleRedirect('corn', 'bu')).toBeNull();
    expect(isRootWeightLot('potato', 'bu')).toBe(false);
  });
});

describe('RC5 field status surfaces rotation state', () => {
  test('blight pressure, history and the plough flag are observable', () => {
    const state = base();
    const field = state.fields.find((candidate) => candidate.id === FIELD);
    if (field === undefined) throw new Error('missing field');
    const patched: FarmState = {
      ...state,
      fields: state.fields.map((candidate) =>
        candidate.id === FIELD
          ? {
              ...candidate,
              cropQuality: { cropId: 'potato', blightPressure: 0.42 },
              fieldHistory: [
                { cropId: 'potato', yearIndex: state.clock.yearIndex - 1 },
                { cropId: 'corn', yearIndex: state.clock.yearIndex - 2 },
              ],
              plowRequiredNext: true,
            }
          : candidate,
      ),
    };
    const result = entry(observabilityToolEntries, 'get_field_status').invoke(
      patched,
      { fieldId: FIELD },
    );
    expect(result.code).toBe('OK');
    const row = (result.data as { fields: Record<string, unknown>[] })
      .fields[0];
    if (row === undefined) throw new Error('missing field row');
    expect(row['blightPressure']).toBe(0.42);
    expect(row['plowRequiredNext']).toBe(true);
    expect((row['cropQuality'] as { cropId: string }).cropId).toBe('potato');
    expect((row['fieldHistory'] as unknown[]).length).toBe(2);
  });
});

describe('RC7 soil status alias', () => {
  test('get_soil_status delegates to get_soil_report', () => {
    const state = base();
    const aliased = entry(observabilityToolEntries, 'get_soil_status').invoke(
      state,
      { fieldId: FIELD },
    );
    const canonical = entry(observeToolEntries, 'get_soil_report').invoke(
      state,
      {
        fieldId: FIELD,
      },
    );
    expect(aliased.code).toBe(canonical.code);
    expect(aliased.data).toEqual(canonical.data);
  });
});

describe('NEW-4 scouting publishes the cure-driving blight signal', () => {
  test('blightPressure is a noisy read of field.cropQuality', () => {
    const state = base();
    const stand = createCropStand({
      cropId: 'potato',
      baseTempC: 8,
      gddTarget: 1400,
      plantingDay: 1,
      plantingYear: state.clock.yearIndex,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 300,
      yieldUnit: 'cwt',
      valuation: {
        kind: 'annual',
        referencePriceCentsPerUnit: 1000,
        harvestCostCentsPerUnit: 50,
        expectedCutsPerYear: 1,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 0,
      },
    });
    const patched: FarmState = {
      ...state,
      fields: state.fields.map((candidate) =>
        candidate.id === FIELD
          ? {
              ...candidate,
              cropStand: stand,
              cropQuality: { cropId: 'potato', blightPressure: 0.7 },
            }
          : candidate,
      ),
    };
    const result = entry(fieldWorkToolEntries, 'scout_field').invoke(
      patched,
      { fieldId: FIELD },
      { catalog, seed: 'new4-blight-scout' },
    );
    expect(result.code).toBe('OK');
    const data = result.data as {
      blightPressure: number | null;
      blightPressureSource: string | null;
      disease: number;
    };
    expect(data.blightPressure).not.toBeNull();
    expect(data.blightPressure).toBeGreaterThan(0.6);
    expect(data.blightPressure).toBeLessThan(0.8);
    expect(data.blightPressureSource).toBe('blight_cure_model');
    expect(typeof data.disease).toBe('number');
  });
});

describe('NEW-2 cold seedbed and RC5 rotation at planting', () => {
  test('a cold potato seedbed is rejected with a named code', () => {
    const state = base();
    const patched: FarmState = {
      ...state,
      fields: state.fields.map((candidate) =>
        candidate.id === FIELD
          ? { ...candidate, soil: { ...candidate.soil, temperatureC: 0 } }
          : candidate,
      ),
    };
    const rejected = createPlantingWorkOrder(
      patched,
      {
        fieldId: FIELD,
        cropId: 'potato',
        seedUnits: 2000,
        frostOverride: true,
      },
      { catalog, seed: 'new2-cold-seedbed' },
    );
    expect(rejected.code).toBe('COLD_SEEDBED_ZERO_YIELD');
    const data = rejected.data as {
      predictedSeedQuality: number;
      minGerminationTempC: number;
    };
    expect(data.predictedSeedQuality).toBe(0);
    expect(data.minGerminationTempC).toBeGreaterThan(0);
  });

  test('a short rotation interval is surfaced on an accepted planting', () => {
    const state = base();
    const field = state.fields.find((candidate) => candidate.id === FIELD);
    if (field === undefined) throw new Error('missing field');
    const patched: FarmState = {
      ...state,
      inventory: [
        ...state.inventory,
        {
          id: 'RC5-SEED',
          productId: 'seed-potato',
          quantity: 5000,
          unit: 'lb',
          valueCents: 50_000,
        },
      ],
      fields: state.fields.map((candidate) =>
        candidate.id === FIELD
          ? {
              ...candidate,
              soil: { ...candidate.soil, temperatureC: 20 },
              fieldHistory: [{ cropId: 'potato', yearIndex: 0 }],
            }
          : candidate,
      ),
      machinery: {
        ...state.machinery,
        machines: state.machinery.machines.map((machine) =>
          machine.machineId === 'row_crop_tractor_150'
            ? {
                ...machine,
                attachmentId: 'planter_8row',
                configure: {
                  ...machine.configure,
                  attachmentId: 'planter_8row',
                },
              }
            : machine,
        ),
      },
    };
    const accepted = createPlantingWorkOrder(
      patched,
      {
        fieldId: FIELD,
        cropId: 'potato',
        seedUnits: 2000,
        frostOverride: true,
        machineId: 'row_crop_tractor_150',
        operator: 'W-owner',
      },
      { catalog, seed: 'rc5-rotation' },
    );
    expect(['OK', 'QUEUED']).toContain(accepted.code);
    const data = accepted.data as {
      rotationInterval: {
        violated: boolean;
        intervalYears: number;
        yearsSince: number | null;
        inoculum: number;
      };
      warnings?: string[];
    };
    expect(data.rotationInterval.violated).toBe(true);
    expect(data.rotationInterval.intervalYears).toBe(3);
    expect(data.rotationInterval.yearsSince).toBe(0);
    expect(data.rotationInterval.inoculum).toBeGreaterThan(0);
    expect(
      data.warnings?.some((warning) =>
        warning.startsWith('rotation_interval_short'),
      ),
    ).toBe(true);
  });
});
