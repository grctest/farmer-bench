/** Entity-readiness regressions for field history / rotation memory (FH-01..FH-12). */
import { beforeAll, describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { effectivePlantingSeedRate } from '../../../src/farmbench/engine/crop-completion.ts';
import { applyZoneDECommit } from '../../../src/farmbench/engine/crop-zone-commit.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  MAX_FIELD_HISTORY_SEASONS,
  mergeFieldZoneHistoriesToField,
  rotationAcceptance,
  withFieldHistory,
} from '../../../src/farmbench/engine/field-history.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { assertHistoryAndGradedLots } from '../../../src/farmbench/engine/state/invariants-extra.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  fieldWeatherProfileForField,
  weatherForField,
} from '../../../src/farmbench/engine/weather.ts';
import { exportToolSchemas, findTool } from '../../../src/farmbench/tools/registry.ts';

let catalog: Awaited<ReturnType<typeof loadCatalogBundle>> | undefined;
beforeAll(async () => {
  catalog = await loadCatalogBundle();
});
function requireCatalog() {
  if (catalog === undefined) throw new Error('catalog fixture not loaded');
  return catalog;
}

function openingField(): FarmState['fields'][number] {
  const state = buildStartingState(requireCatalog());
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing opening field');
  return field;
}

describe('FH-05/FH-06 get_field_status publishes rotation penalty and diversity', () => {
  test('empty ground reports neutral factor, yearsSince null and empty basis', () => {
    const state = buildStartingState(requireCatalog());
    const tool = findTool('get_field_status');
    if (tool === undefined) throw new Error('missing get_field_status');
    const result = tool.invoke(
      state,
      { fieldId: state.fields[0]?.id ?? 'F-001' },
      { catalog: requireCatalog() },
    );
    expect(result.code).toBe('OK');
    const row = (result.data as { fields: readonly Record<string, unknown>[] })
      .fields[0] as Record<string, unknown> | undefined;
    const rotation = row?.['rotation'] as
      | {
          cropId: string | null;
          penaltyFactor: number;
          yearsSince: number | null;
          rotationAcceptance: unknown;
          rotationDiversityIndex: number | null;
          rotationDiversityAdvisory: { basis: string; seasons: number };
        }
      | undefined;
    expect(rotation?.cropId).toBeNull();
    expect(rotation?.penaltyFactor).toBe(1);
    expect(rotation?.yearsSince).toBeNull();
    expect(rotation?.rotationAcceptance).toBeNull();
    expect(rotation?.rotationDiversityIndex).toBeNull();
    expect(rotation?.rotationDiversityAdvisory.basis).toBe('empty-history');
    expect(rotation?.rotationDiversityAdvisory.seasons).toBe(0);
  });

  test('a repeat crop publishes its penalty factor and diversity index', () => {
    const base = buildStartingState(requireCatalog());
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const history = [
      { cropId: 'corn', yearIndex: 0, yieldPerAcre: 180 },
      { cropId: 'corn', yearIndex: 1, yieldPerAcre: 170 },
    ];
    const state: FarmState = {
      ...base,
      fields: [{ ...field, fieldHistory: history }],
    };
    const tool = findTool('get_field_status');
    if (tool === undefined) throw new Error('missing get_field_status');
    const result = tool.invoke(
      state,
      { fieldId: field.id },
      { catalog: requireCatalog() },
    );
    expect(result.code).toBe('OK');
    const row = (result.data as { fields: readonly Record<string, unknown>[] })
      .fields[0] as Record<string, unknown> | undefined;
    const rotation = row?.['rotation'] as {
      penaltyFactor: number;
      rotationAcceptance: { penaltyFactor: number; consecutiveYears: number };
      rotationDiversityIndex: number;
    };
    const expected = rotationAcceptance({
      history,
      cropId: 'corn',
      currentYearIndex: state.clock.yearIndex,
    });
    expect(rotation.penaltyFactor).toBeCloseTo(expected.penaltyFactor, 6);
    expect(rotation.rotationAcceptance.penaltyFactor).toBeCloseTo(
      expected.penaltyFactor,
      6,
    );
    expect(rotation.rotationAcceptance.consecutiveYears).toBe(2);
    expect(rotation.penaltyFactor).toBeLessThan(1);
    expect(rotation.rotationDiversityIndex).toBe(0);
  });

  test('four distinct crops score full diversity, a monoculture zero', () => {
    const base = buildStartingState(requireCatalog());
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const tool = findTool('get_field_status');
    if (tool === undefined) throw new Error('missing get_field_status');
    const read = (history: { cropId: string; yearIndex: number }[]) => {
      const result = tool.invoke(
        { ...base, fields: [{ ...field, fieldHistory: history }] },
        { fieldId: field.id },
        { catalog: requireCatalog() },
      );
      const row = (
        result.data as { fields: readonly Record<string, unknown>[] }
      ).fields[0] as Record<string, unknown>;
      const rotation = row['rotation'] as {
        rotationDiversityIndex: number;
        rotationDiversityAdvisory: { distinctCrops: number; seasons: number };
      };
      return rotation;
    };
    const diverse = read([
      { cropId: 'corn', yearIndex: 0 },
      { cropId: 'soybean', yearIndex: 1 },
      { cropId: 'wheat', yearIndex: 2 },
      { cropId: 'canola', yearIndex: 3 },
    ]);
    expect(diverse.rotationDiversityIndex).toBe(1);
    expect(diverse.rotationDiversityAdvisory.distinctCrops).toBe(4);
    const mono = read([
      { cropId: 'corn', yearIndex: 0 },
      { cropId: 'corn', yearIndex: 1 },
      { cropId: 'corn', yearIndex: 2 },
    ]);
    expect(mono.rotationDiversityIndex).toBe(0);
    expect(mono.rotationDiversityAdvisory.distinctCrops).toBe(1);
  });
});

describe('FH-05 plant_field echoes the pre-commit rotation penalty', () => {
  test('zoned planting response carries rotationInterval.penaltyFactor', () => {
    const bundle = requireCatalog();
    const base = buildStartingState(bundle);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const corn = bundle.crops.crops.find(
      (candidate) => candidate.id === 'corn',
    );
    if (corn === undefined) throw new Error('missing corn');
    const rate = effectivePlantingSeedRate(corn);
    const history = [
      { cropId: 'corn', yearIndex: 0, yieldPerAcre: 180 },
      { cropId: 'corn', yearIndex: 1, yieldPerAcre: 170 },
    ];
    const state: FarmState = {
      ...base,
      clock: {
        ...base.clock,
        day: 140,
        ticks: (base.clock.yearIndex * 365 + 139) * 4,
      },
      inventory: [
        ...base.inventory,
        {
          id: 'L-SEED-CORN-FH',
          productId: 'seed-corn',
          quantity: 2_000_000,
          unit: 'seeds/ac',
          valueCents: 500_000,
          seedLot: {
            lotKey: 'FH-K1',
            purity: 1,
            traitLicensed: true,
            certified: true,
            productId: 'seed-corn',
          },
        } as never,
      ],
      machinery: {
        ...base.machinery,
        machines: base.machinery.machines.map((machine) =>
          machine.machineId === 'row_crop_tractor_150'
            ? { ...machine, attachmentId: 'planter_8row' }
            : machine,
        ),
      },
      fields: [
        {
          ...field,
          soil: { ...field.soil, temperatureC: 16 },
          fieldHistory: history,
        },
      ],
    };
    const tool = findTool('plant_field');
    if (tool === undefined) throw new Error('missing plant_field');
    const result = tool.invoke(
      state,
      {
        fieldId: field.id,
        cropId: 'corn',
        seedUnits: Math.ceil(rate.quantity * field.acres),
        rotationPolicy: 'advisory',
        frostOverride: true,
      },
      { seed: 'fh-rotation-probe', catalog: bundle },
    );
    expect(result.code).not.toBe('ROTATION_REJECTED');
    const data = result.data as {
      rotationInterval?: {
        cropId?: string;
        violated?: boolean;
        penaltyFactor?: number;
      };
    };
    expect(data.rotationInterval?.cropId).toBe('corn');
    expect(data.rotationInterval?.violated).toBe(true);
    expect(data.rotationInterval?.penaltyFactor).toBeCloseTo(
      rotationAcceptance({
        history,
        cropId: 'corn',
        currentYearIndex: state.clock.yearIndex,
      }).penaltyFactor,
      6,
    );
  });
});

describe('FH-08 zone-series/field-history cross-consistency invariant', () => {
  test('a mirrored zoned harvest passes and an edited field row fails', () => {
    const base = buildStartingState(requireCatalog());
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const zoneId = field.zones?.[0]?.id;
    if (zoneId === undefined) throw new Error('missing opening zone');
    const zoneHistories = {
      [zoneId]: [{ cropId: 'corn', yearIndex: 0, yieldPerAcre: 180 }],
    };
    const consistent: FarmState = {
      ...base,
      fields: [
        {
          ...field,
          zoneHistories,
          fieldHistory: mergeFieldZoneHistoriesToField(zoneHistories),
        },
      ],
    };
    expect(() => assertHistoryAndGradedLots(consistent)).not.toThrow();
    const edited: FarmState = {
      ...consistent,
      fields: [
        {
          ...consistent.fields[0]!,
          fieldHistory: [
            { cropId: 'soybean', yearIndex: 0, yieldPerAcre: 180 },
          ],
        },
      ],
    };
    expect(() => assertHistoryAndGradedLots(edited)).toThrow(
      /disagrees with its zone-history merge/,
    );
    const legacy: FarmState = {
      ...base,
      fields: [
        {
          ...field,
          zoneHistories: undefined,
          fieldHistory: [{ cropId: 'corn', yearIndex: 0, yieldPerAcre: 180 }],
        },
      ],
    };
    expect(() => assertHistoryAndGradedLots(legacy)).not.toThrow();
  });
});

describe('FH-07 planting frost gate reads the field frost-pocket profile', () => {
  test('a frost-pocket profile fails the gate where a neutral profile clears it', () => {
    const bundle = requireCatalog();
    const base = buildStartingState(bundle);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const corn = bundle.crops.crops.find(
      (candidate) => candidate.id === 'corn',
    );
    if (corn === undefined) throw new Error('missing corn');
    const rate = effectivePlantingSeedRate(corn);
    const neutralField: FarmState['fields'][number] = {
      ...field,
      microclimate: {
        relativeElevationM: 0,
        frostPocketOffsetC: 0,
        drydownRatePctPerDay: 0.6,
        hailRiskMultiplier: 1,
      },
    };
    const pocketField: FarmState['fields'][number] = {
      ...neutralField,
      microclimate: {
        ...neutralField.microclimate!,
        relativeElevationM: -12,
        frostPocketOffsetC: -3,
      },
    };
    const seed = 'fh-frost-pocket-probe';
    let day = -1;
    for (let candidateDay = 1; candidateDay <= 365; candidateDay += 1) {
      const neutralMin = weatherForField({
        seed,
        ...(base.climate === undefined ? {} : { climate: base.climate }),
        climateCatalog: bundle.climate,
        yearIndex: 0,
        day: candidateDay,
        fieldId: field.id,
        profile: fieldWeatherProfileForField(neutralField),
      }).tMinC;
      const pocketMin = weatherForField({
        seed,
        ...(base.climate === undefined ? {} : { climate: base.climate }),
        climateCatalog: bundle.climate,
        yearIndex: 0,
        day: candidateDay,
        fieldId: field.id,
        profile: fieldWeatherProfileForField(pocketField),
      }).tMinC;
      if (neutralMin > 2 && pocketMin <= 2) {
        day = candidateDay;
        break;
      }
    }
    if (day < 0) throw new Error('no cold pocket day in the probe window');
    const baseState: FarmState = {
      ...base,
      clock: {
        ...base.clock,
        day,
        ticks: (base.clock.yearIndex * 365 + day - 1) * 4,
      },
      inventory: [
        ...base.inventory,
        {
          id: 'L-SEED-CORN-FROST',
          productId: 'seed-corn',
          quantity: 2_000_000,
          unit: 'seeds/ac',
          valueCents: 500_000,
          seedLot: {
            lotKey: 'FH-FROST-K1',
            purity: 1,
            traitLicensed: true,
            certified: true,
            productId: 'seed-corn',
          },
        } as never,
      ],
      machinery: {
        ...base.machinery,
        machines: base.machinery.machines.map((machine) =>
          machine.machineId === 'row_crop_tractor_150'
            ? { ...machine, attachmentId: 'planter_8row' }
            : machine,
        ),
      },
    };
    const tool = findTool('plant_field');
    if (tool === undefined) throw new Error('missing plant_field');
    const invoke = (target: FarmState['fields'][number]) =>
      tool.invoke(
        {
          ...baseState,
          fields: [
            {
              ...target,
              soil: { ...target.soil, temperatureC: 16 },
            },
          ],
        },
        {
          fieldId: target.id,
          cropId: 'corn',
          seedUnits: Math.ceil(rate.quantity * target.acres),
          rotationPolicy: 'advisory',
        },
        { seed, catalog: bundle },
      );
    const neutral = invoke(neutralField);
    const pocket = invoke(pocketField);
    expect(neutral.code).not.toBe('FROST_RISK');
    expect(pocket.code).toBe('FROST_RISK');
  });
});

describe('FH-12 fixed-seed multi-season history persistence', () => {
  test('five fixed-seed seasons keep one row per crop-year and the four-season cap', async () => {
    const run = await createRun({ seed: 'field-rotation-audit-2026' });
    let state: FarmState = run.state;
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing opening field');
    const crop = requireCatalog().crops.crops.find(
      (candidate) => candidate.id === 'corn',
    );
    if (crop === undefined) throw new Error('missing corn');
    const sequence = ['corn', 'soybean', 'corn', 'corn', 'corn'] as const;
    for (let yearIndex = 0; yearIndex < sequence.length; yearIndex += 1) {
      const cropId = sequence[yearIndex] ?? 'corn';
      const current = state.fields[0];
      if (current === undefined) throw new Error('missing field');
      for (const zone of current.zones ?? []) {
        state = {
          ...state,
          fields: state.fields.map((candidate) =>
            candidate.id !== current.id
              ? candidate
              : {
                  ...candidate,
                  zones: (candidate.zones ?? []).map((item) =>
                    item.id !== zone.id
                      ? item
                      : {
                          ...item,
                          standStatus: 'active' as const,
                          cropStand: {
                            ...createCropStand({
                              cropId,
                              baseTempC: 10,
                              gddTarget: 1200,
                              plantingDay: 140,
                              plantingYear: yearIndex,
                              populationFactor: 1,
                              seedQuality: 1,
                              soilClassMultiplier: 1,
                              plantingFitness: 1,
                              yieldPotentialPerAcre:
                                cropId === 'corn' ? 180 : 60,
                              yieldUnit: 'bu',
                              valuation: {
                                kind: 'annual',
                                referencePriceCentsPerUnit: 1150,
                                harvestCostCentsPerUnit: 100,
                                expectedCutsPerYear: 1,
                                standLifeYears: 1,
                                establishmentCostCentsPerAcre: 0,
                              },
                            }),
                            stage: 'mature' as const,
                            gddAccrued: 1200,
                            cumulativeQuality: 0.9,
                            biologicalYieldPerAcre:
                              cropId === 'corn' ? 180 : 60,
                          },
                        },
                  ),
                },
          ),
        };
        const order = {
          id: `WO-FH12-${cropId}-${yearIndex}-${zone.id}`,
          operation: 'harvest',
          fieldId: current.id,
          acres: zone.acres,
          zones: [zone],
          effectData: { kind: 'harvest_crop', cropId },
          status: 'complete',
        } as unknown as WorkOrderState;
        state = applyZoneDECommit(
          state,
          order,
          zone.id,
          { ...state.clock, day: 250, yearIndex },
          requireCatalog().crops,
          'field-rotation-audit-2026',
        );
      }
      assertHistoryAndGradedLots(state);
      const history = state.fields[0]?.fieldHistory ?? [];
      expect(
        history.filter((entry) => entry.yearIndex === yearIndex).length,
      ).toBe(1);
      if (yearIndex >= 4) {
        expect(history.length).toBe(MAX_FIELD_HISTORY_SEASONS);
        expect(history.some((entry) => entry.yearIndex === 0)).toBe(false);
      }
    }
    // A persisted snapshot restores the bounded history unchanged.
    const snapshot = JSON.parse(JSON.stringify(state)) as FarmState;
    assertHistoryAndGradedLots(snapshot);
    expect(snapshot.fields[0]?.fieldHistory?.length).toBe(
      MAX_FIELD_HISTORY_SEASONS,
    );
    expect(snapshot.fields[0]?.fieldHistory).toEqual(
      state.fields[0]?.fieldHistory,
    );
  });
});

describe('FH-03/FH-04/FH-10 provider schemas expose the reachable arguments', () => {
  test('plant_field rotationPolicy, decide_rent_renegotiation args and get_field_status include_zones are exported', () => {
    const schemas = exportToolSchemas();
    const props = (name: string): readonly string[] => {
      const tool = schemas.find((candidate) => candidate.name === name);
      if (tool === undefined) throw new Error(`missing schema ${name}`);
      return Object.keys(tool.inputSchema.properties ?? {});
    };
    expect(props('plant_field')).toContain('rotationPolicy');
    const decision = props('decide_rent_renegotiation');
    expect(decision).toContain('requestId');
    expect(decision).toContain('decision');
    expect(decision).toContain('answer');
    expect(decision).toContain('managerId');
    expect(props('get_field_status')).toContain('include_zones');
  });
});

describe('FH-11 bounded history constants', () => {
  test('a fifth season drops the oldest row and the cap is named', () => {
    expect(MAX_FIELD_HISTORY_SEASONS).toBe(4);
    let field: { fieldHistory?: { cropId: string; yearIndex: number }[] } = {
      fieldHistory: [],
    };
    for (let yearIndex = 0; yearIndex < 5; yearIndex += 1) {
      field = withFieldHistory(field, 'corn', yearIndex, 100);
    }
    expect(field.fieldHistory?.length).toBe(MAX_FIELD_HISTORY_SEASONS);
    expect(field.fieldHistory?.[0]?.yearIndex).toBe(1);
  });

  test('invariant rejects five field-history rows', () => {
    const base = buildStartingState(requireCatalog());
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const state: FarmState = {
      ...base,
      fields: [
        {
          ...field,
          zoneHistories: undefined,
          fieldHistory: [0, 1, 2, 3, 4].map((yearIndex) => ({
            cropId: 'corn',
            yearIndex,
            yieldPerAcre: 100,
          })),
        },
      ],
    };
    expect(() => assertHistoryAndGradedLots(state)).toThrow(/exceeds its cap/);
  });
});
