/** Acceptance regressions for the corn→soybean rotation seam (F-01..F-10). */
import { beforeAll, describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { effectivePlantingSeedRate } from '../../../src/farmbench/engine/crop-completion.ts';
import { applyZoneDECommit } from '../../../src/farmbench/engine/crop-zone-commit.ts';
import { zoneHarvestYieldPerAcre } from '../../../src/farmbench/engine/crop-zones.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { assertHistoryAndGradedLots } from '../../../src/farmbench/engine/state/invariants-extra.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { continuousCornFactorForHistory } from '../../../src/farmbench/engine/yield.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

let catalog: Awaited<ReturnType<typeof loadCatalogBundle>> | undefined;
beforeAll(async () => {
  catalog = await loadCatalogBundle();
});
function requireCatalog() {
  if (catalog === undefined) throw new Error('catalog fixture not loaded');
  return catalog;
}

function matureStand(
  cropId: string,
  yearIndex: number,
  fixedNitrogenKgHa?: number,
) {
  const stand = createCropStand({
    cropId,
    baseTempC: 10,
    gddTarget: 1200,
    plantingDay: 140,
    plantingYear: yearIndex,
    populationFactor: 1,
    seedQuality: 1,
    soilClassMultiplier: 1,
    plantingFitness: 1,
    yieldPotentialPerAcre: cropId === 'corn' ? 180 : 60,
    yieldUnit: 'bu',
    valuation: {
      kind: 'annual',
      referencePriceCentsPerUnit: 1150,
      harvestCostCentsPerUnit: 100,
      expectedCutsPerYear: 1,
      standLifeYears: 1,
      establishmentCostCentsPerAcre: 0,
    },
  });
  return {
    ...stand,
    stage: 'mature' as const,
    gddAccrued: 1200,
    cumulativeQuality: 0.9,
    biologicalYieldPerAcre: cropId === 'corn' ? 180 : 60,
    ...(fixedNitrogenKgHa === undefined ? {} : { fixedNitrogenKgHa }),
  };
}

function plantMatureZones(
  state: FarmState,
  cropId: string,
  yearIndex: number,
  fixedNitrogenKgHa?: number,
): FarmState {
  return {
    ...state,
    fields: state.fields.map((field) =>
      field.id !== 'F-001'
        ? field
        : {
            ...field,
            zones: (field.zones ?? []).map((zone) => ({
              ...zone,
              standStatus: 'active' as const,
              cropStand: matureStand(cropId, yearIndex, fixedNitrogenKgHa),
            })),
          },
    ),
  };
}

function harvestZones(
  state: FarmState,
  cropId: string,
  yearIndex: number,
): FarmState {
  let next = state;
  const field = next.fields[0];
  if (field === undefined) throw new Error('missing field');
  for (const zone of field.zones ?? []) {
    const order = {
      id: `WO-SEAM-${cropId}-${yearIndex}-${zone.id}`,
      operation: 'harvest',
      fieldId: field.id,
      acres: zone.acres,
      zones: [zone],
      effectData: { kind: 'harvest_crop', cropId },
      status: 'complete',
    } as unknown as WorkOrderState;
    next = applyZoneDECommit(
      next,
      order,
      zone.id,
      { ...next.clock, day: 250, yearIndex },
      requireCatalog().crops,
      'seam-seed',
    );
  }
  return next;
}

describe('F-01 zoned continuous-corn ceiling', () => {
  test('zoned harvest applies 5/10/15% and a soybean year resets it', () => {
    const crop = requireCatalog().crops.crops.find(
      (candidate) => candidate.id === 'corn',
    );
    if (crop === undefined) throw new Error('missing corn');
    const stand = matureStand('corn', 1);
    const baseline = zoneHarvestYieldPerAcre(stand, {
      fieldHistory: [],
      cropId: 'corn',
    }).harvestedYieldPerAcre;
    const second = zoneHarvestYieldPerAcre(stand, {
      fieldHistory: [{ cropId: 'corn', yearIndex: 0, yieldPerAcre: 180 }],
      cropId: 'corn',
    }).harvestedYieldPerAcre;
    const third = zoneHarvestYieldPerAcre(stand, {
      fieldHistory: [
        { cropId: 'corn', yearIndex: 0, yieldPerAcre: 180 },
        { cropId: 'corn', yearIndex: 1, yieldPerAcre: 170 },
      ],
      cropId: 'corn',
    }).harvestedYieldPerAcre;
    const fourth = zoneHarvestYieldPerAcre(stand, {
      fieldHistory: [
        { cropId: 'corn', yearIndex: 0, yieldPerAcre: 180 },
        { cropId: 'corn', yearIndex: 1, yieldPerAcre: 170 },
        { cropId: 'corn', yearIndex: 2, yieldPerAcre: 160 },
      ],
      cropId: 'corn',
    }).harvestedYieldPerAcre;
    expect(second / baseline).toBeCloseTo(0.95, 5);
    expect(third / baseline).toBeCloseTo(0.9, 5);
    expect(fourth / baseline).toBeCloseTo(0.85, 5);
    const afterSoybean = zoneHarvestYieldPerAcre(stand, {
      fieldHistory: [
        { cropId: 'corn', yearIndex: 0, yieldPerAcre: 180 },
        { cropId: 'soybean', yearIndex: 1, yieldPerAcre: 60 },
      ],
      cropId: 'corn',
    }).harvestedYieldPerAcre;
    expect(afterSoybean / baseline).toBeCloseTo(1, 5);
    expect(
      continuousCornFactorForHistory(
        [
          { cropId: 'corn', yearIndex: 0, yieldPerAcre: 180 },
          { cropId: 'soybean', yearIndex: 1, yieldPerAcre: 60 },
        ],
        'corn',
      ),
    ).toBe(1);
  });
});

describe('F-01/F-03/F-10 two corn→soybean cycles on the canonical opening', () => {
  test('each hand-off writes history, banks fixed N, and preserves invariants', () => {
    const opening = buildStartingState(requireCatalog());
    expect(opening.fields[0]?.zones).toHaveLength(2);
    const sequence = ['corn', 'corn', 'soybean', 'corn', 'soybean'] as const;
    let state = opening;
    for (let yearIndex = 0; yearIndex < sequence.length; yearIndex += 1) {
      const cropId = sequence[yearIndex] ?? 'corn';
      const fieldBefore = state.fields[0];
      if (fieldBefore === undefined) throw new Error('missing field');
      const priorZoneHistory = fieldBefore.zones?.[0]?.priorCropHistory;
      const expectedFactor = continuousCornFactorForHistory(
        priorZoneHistory,
        cropId,
      );
      if (cropId === 'corn' && yearIndex === 1) {
        expect(expectedFactor).toBeCloseTo(0.95, 5);
      }
      if (cropId === 'corn' && yearIndex > 1) {
        expect(expectedFactor).toBe(1);
      }
      const fixedNitrogenKgHa = cropId === 'soybean' ? 200 : undefined;
      const planted = plantMatureZones(
        state,
        cropId,
        yearIndex,
        fixedNitrogenKgHa,
      );
      const soilBefore =
        planted.fields[0]?.zoneSoils?.[planted.fields[0]?.zones?.[0]?.id ?? '']
          ?.nitrogenKgHa;
      const harvested = harvestZones(planted, cropId, yearIndex);
      assertHistoryAndGradedLots(harvested);
      const fieldAfter = harvested.fields[0];
      if (fieldAfter === undefined) throw new Error('missing field');
      const zone = fieldAfter.zones?.[0];
      if (zone === undefined) throw new Error('missing zone');
      expect(
        zone.priorCropHistory?.some(
          (entry) => entry.cropId === cropId && entry.yearIndex === yearIndex,
        ),
      ).toBe(true);
      expect(
        fieldAfter.fieldHistory?.some(
          (entry) => entry.cropId === cropId && entry.yearIndex === yearIndex,
        ),
      ).toBe(true);
      if (cropId === 'soybean') {
        const soilAfter = fieldAfter.zoneSoils?.[zone.id]?.nitrogenKgHa;
        expect(soilAfter ?? 0).toBeGreaterThan(soilBefore ?? 0);
        const lot = [...harvested.inventory]
          .reverse()
          .find((entry) => (entry as { zoneId?: string }).zoneId === zone.id);
        const report = lot?.harvestReport as
          | { nitrogenCreditKgHa?: number; nitrogenCreditSource?: string }
          | undefined;
        expect(report?.nitrogenCreditKgHa).toBeGreaterThan(0);
        expect(report?.nitrogenCreditSource).toBe('soybean');
      }
      state = harvested;
    }
  });
});

describe('F-04 zoned nutrient observability', () => {
  test('get_nutrient_status resolves the zone soil pools and falls back safely', () => {
    const base = buildStartingState(requireCatalog());
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const zone = field.zones?.[0];
    if (zone === undefined) throw new Error('missing zone');
    const withZone = {
      ...base,
      fields: [
        {
          ...field,
          zoneSoils: {
            ...(field.zoneSoils ?? {}),
            [zone.id]: { ...field.soil, nitrogenKgHa: 321 },
          },
        },
      ],
    };
    const tool = findTool('get_nutrient_status');
    if (tool === undefined) throw new Error('missing get_nutrient_status');
    const zoneRead = tool.invoke(
      withZone,
      { fieldId: field.id, zoneId: zone.id },
      { catalog: requireCatalog() },
    );
    expect(zoneRead.code).toBe('OK');
    const zoneData = zoneRead.data as {
      zoneId?: string;
      soil?: { nitrogenKgHa?: number };
    };
    expect(zoneData.zoneId).toBe(zone.id);
    expect(zoneData.soil?.nitrogenKgHa).toBe(321);
    const unknownZone = tool.invoke(
      withZone,
      { fieldId: field.id, zoneId: 'Z-NOPE' },
      { catalog: requireCatalog() },
    );
    expect(unknownZone.code).toBe('UNKNOWN_ID');
    const noSoilZone = {
      ...base,
      fields: [{ ...field, zoneSoils: undefined }],
    };
    const fallback = tool.invoke(
      noSoilZone,
      { fieldId: field.id, zoneId: zone.id },
      { catalog: requireCatalog() },
    );
    expect(fallback.code).toBe('OK');
    expect(
      (fallback.data as { soil?: { nitrogenKgHa?: number } }).soil
        ?.nitrogenKgHa,
    ).toBe(field.soil.nitrogenKgHa);
  });
});

describe('F-05 zoned planting publishes rotation telemetry and F-02 refuses strict', () => {
  test('plant_field zoned result carries rotationInterval and warnings', async () => {
    const bundle = requireCatalog();
    const run = await createRun({ seed: 'seam-rotation-telemetry' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const corn = bundle.crops.crops.find(
      (candidate) => candidate.id === 'corn',
    );
    if (corn === undefined) throw new Error('missing corn');
    const rate = effectivePlantingSeedRate(corn);
    const seedLot = {
      id: 'L-SEED-CORN-SEAM',
      productId: 'seed-corn',
      quantity: 2_000_000,
      unit: 'seeds/ac',
      valueCents: 500_000,
      seedLot: {
        lotKey: 'SEAM-K1',
        purity: 1,
        traitLicensed: true,
        certified: true,
        productId: 'seed-corn',
      },
    };
    const state: FarmState = {
      ...run.state,
      clock: {
        ...run.state.clock,
        day: 140,
        ticks: (run.state.clock.yearIndex * 365 + 139) * 4,
      },
      inventory: [...run.state.inventory, seedLot as never],
      machinery: {
        ...run.state.machinery,
        machines: run.state.machinery.machines.map((machine) =>
          machine.machineId === 'row_crop_tractor_150'
            ? { ...machine, attachmentId: 'planter_8row' }
            : machine,
        ),
      },
      fields: run.state.fields.map((candidate) =>
        candidate.id === field.id
          ? {
              ...candidate,
              soil: { ...candidate.soil, temperatureC: 16 },
              fieldHistory: [
                { cropId: 'corn', yearIndex: 0, yieldPerAcre: 180 },
                { cropId: 'corn', yearIndex: 1, yieldPerAcre: 170 },
              ],
            }
          : candidate,
      ),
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
      { seed: 'seam-rotation-telemetry', catalog: bundle },
    );
    expect(result.code).not.toBe('ROTATION_REJECTED');
    const data = result.data as {
      rotationInterval?: {
        cropId?: string;
        violated?: boolean;
        yearsSince?: number | null;
      };
      warnings?: string[];
    };
    expect(data.rotationInterval?.cropId).toBe('corn');
    expect(data.rotationInterval?.violated).toBe(true);
    expect(
      data.warnings?.some((warning) =>
        warning.startsWith('rotation_interval_short:corn:'),
      ),
    ).toBe(true);
    const strict = tool.invoke(
      state,
      {
        fieldId: field.id,
        cropId: 'corn',
        seedUnits: Math.ceil(rate.quantity * field.acres),
        rotationPolicy: 'strict',
        frostOverride: true,
      },
      { seed: 'seam-rotation-telemetry', catalog: bundle },
    );
    expect(strict.code).toBe('ROTATION_REJECTED');
  });
});

describe('F-07 double-crop field history rule', () => {
  test('a same-year cover row is replaced in field history while zone series keeps both', () => {
    const base = buildStartingState(requireCatalog());
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const withCover = {
      ...base,
      fields: [
        {
          ...field,
          fieldHistory: [
            { cropId: 'cover_mix', yearIndex: 0, yieldPerAcre: 30 },
          ],
          zones: (field.zones ?? []).map((zone) => ({
            ...zone,
            priorCropHistory: [
              { cropId: 'cover_mix', yearIndex: 0, yieldPerAcre: 30 },
            ],
          })),
          zoneHistories: {
            [field.zones?.[0]?.id ?? 'Z']: [
              { cropId: 'cover_mix', yearIndex: 0, yieldPerAcre: 30 },
            ],
          },
        },
      ],
    };
    const withZones = plantMatureZones(withCover, 'corn', 0);
    const harvested = harvestZones(withZones, 'corn', 0);
    assertHistoryAndGradedLots(harvested);
    const after = harvested.fields[0];
    if (after === undefined) throw new Error('missing field');
    expect(
      after.fieldHistory?.filter((entry) => entry.yearIndex === 0),
    ).toHaveLength(1);
    expect(after.fieldHistory?.at(-1)?.cropId).toBe('corn');
    const zoneSeries = after.zoneHistories?.[after.zones?.[0]?.id ?? 'Z'] ?? [];
    expect(
      zoneSeries.some(
        (entry) => entry.cropId === 'cover_mix' && entry.yearIndex === 0,
      ),
    ).toBe(true);
    expect(
      zoneSeries.some(
        (entry) => entry.cropId === 'corn' && entry.yearIndex === 0,
      ),
    ).toBe(true);
  });
});
