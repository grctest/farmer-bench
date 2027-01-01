/** Regressions for the agent-readiness v6 seedbed-plant-population-farmer findings. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { effectivePlantingSeedRate } from '../../src/farmbench/engine/crop-completion.ts';
import { applyZoneDECommit } from '../../src/farmbench/engine/crop-zone-commit.ts';
import { cropWeatherStressForStand } from '../../src/farmbench/engine/crop-zones.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { fieldDecisionProjection } from '../../src/farmbench/engine/observe-alerts.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { validateToolArgs } from '../../src/farmbench/runner/tool-validation.ts';
import {
  exportToolSchemas,
  findTool,
} from '../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const SEED = 'seedbed-plant-population-v6';
const FIELD_ID = 'F-001';
const CORN_SEED_UNITS = 1_400_000;
const SEED_LOT = {
  id: 'L-SEED-CORN-T',
  productId: 'seed-corn',
  quantity: 2_000_000,
  unit: 'seeds/ac',
  valueCents: 500_000,
  seedLot: {
    lotKey: 'SEEDBED-K1',
    purity: 1,
    traitLicensed: true,
    certified: true,
    productId: 'seed-corn',
  },
};

function invoke(name: string, state: FarmState, args: Record<string, unknown>) {
  const tool = findTool(name);
  if (tool === undefined) throw new TypeError(`missing tool ${name}`);
  return tool.invoke(state, args, { seed: SEED, catalog });
}

async function baseState(day = 125): Promise<FarmState> {
  const run = await createRun({ seed: SEED });
  return {
    ...run.state,
    clock: {
      ...run.state.clock,
      day,
      ticks: (run.state.clock.yearIndex * 365 + (day - 1)) * 4,
    },
    inventory: [...run.state.inventory, SEED_LOT as never],
    machinery: {
      ...run.state.machinery,
      machines: run.state.machinery.machines.map((machine) =>
        machine.machineId === 'row_crop_tractor_150'
          ? { ...machine, attachmentId: 'planter_8row' }
          : machine,
      ),
    },
  };
}

function plantCorn(state: FarmState, extra: Record<string, unknown> = {}) {
  return invoke('plant_field', state, {
    fieldId: FIELD_ID,
    cropId: 'corn',
    seedUnits: CORN_SEED_UNITS,
    frostOverride: true,
    ...extra,
  });
}

function commitZones(state: FarmState, orderId: string): FarmState {
  const order = state.workOrders.find((candidate) => candidate.id === orderId);
  if (order === undefined) throw new TypeError(`missing order ${orderId}`);
  let next = state;
  for (const zone of next.fields[0]?.zones ?? []) {
    next = applyZoneDECommit(
      next,
      order,
      zone.id,
      next.clock,
      catalog.crops,
      SEED,
    );
  }
  return next;
}

describe('seedbed-plant-population-farmer v6 regressions', () => {
  test('F-SP-03 zoned plant refuses a mismatched seed plate and meter', async () => {
    const state = await baseState();
    const badPlate = plantCorn(state, {
      seedPlateId: 'soybean-plate-1200',
    });
    expect(badPlate.code).toBe('PLATE_MISMATCH');
    expect(badPlate.state.workOrders.length).toBe(0);

    const badMeter = plantCorn(state, { meterSetting: 'soybean-meter' });
    expect(badMeter.code).toBe('METER_MISMATCH');
    expect(badMeter.state.workOrders.length).toBe(0);

    const good = plantCorn(state, {
      seedPlateId: 'corn-plate-3600',
      meterSetting: 'corn-meter',
    });
    expect(good.code).toBe('OK');
  });

  test('F-SP-04 zoned plant applies seedbed, plate/meter and down-force tuning', async () => {
    const state = await baseState();
    const tuned = plantCorn(state, {
      planterDepthIn: 5,
      downForcePsi: 100,
      seedPlateId: 'corn-plate-3600',
      meterSetting: 'corn-meter',
      tenderCleanoutVerified: true,
    });
    expect(tuned.code).toBe('OK');
    const orderId = (tuned.data as { id: string }).id;
    expect(orderId).toBeDefined();
    const order = tuned.state.workOrders.find(
      (candidate) => candidate.id === orderId,
    );
    expect(order?.effectData).toMatchObject({
      planterDepthIn: 5,
      downForcePsi: 100,
      seedPlateId: 'corn-plate-3600',
      meterSetting: 'corn-meter',
      tenderCleanoutVerified: true,
    });
    const committed = commitZones(tuned.state, orderId);
    const baseline = plantCorn(state);
    const baselineCommitted = commitZones(
      baseline.state,
      (baseline.data as { id: string }).id,
    );
    for (const zone of committed.fields[0]?.zones ?? []) {
      expect(zone.cropStand?.planterDepthIn).toBe(5);
      expect(zone.cropStand?.downForcePsi).toBe(100);
    }
    const tunedYield =
      committed.fields[0]?.zones?.[0]?.cropStand?.yieldPotentialPerAcre ?? 0;
    const baselineYield =
      baselineCommitted.fields[0]?.zones?.[0]?.cropStand
        ?.yieldPotentialPerAcre ?? 0;
    expect(tunedYield).toBeGreaterThan(0);
    expect(tunedYield).not.toBe(baselineYield);
  });

  test('F-SP-07 zoned replant past the remaining-GDD window is refused at ticket time', async () => {
    const state = await baseState(300);
    const failedStand = {
      cropId: 'corn',
      stage: 'failed',
      plantingDay: 70,
      plantingYear: 0,
      populationFactor: 1,
      targetPlantsPerAcre: 32_000,
      gddTarget: 1200,
      gddAccrued: 100,
      baseTempC: 10,
      cumulativeQuality: 1,
      dailyQuality: 1,
      biologicalYieldPerAcre: 0,
      qualityAccumulator: null,
      qualityHistory: [],
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      sensitivities: [1 / 6, 1 / 6, 1 / 6, 1 / 6, 1 / 6, 1 / 6],
      valuation: {
        kind: 'annual',
        referencePriceCentsPerUnit: 100,
        harvestCostCentsPerUnit: 10,
        expectedCutsPerYear: 1,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 0,
      },
      yieldPotentialPerAcre: 0,
      yieldUnit: 'bu',
    };
    const withFailedZones: FarmState = {
      ...state,
      fields: state.fields.map((field) =>
        field.id === FIELD_ID
          ? {
              ...field,
              zones: field.zones?.map((zone) => ({
                ...zone,
                standStatus: 'failed' as const,
                cropStand: failedStand as never,
              })),
            }
          : field,
      ),
    };
    const result = plantCorn(withFailedZones, { replant: true });
    expect(result.code).toBe('VALIDATION_ERROR');
    const data = result.data as { code?: string; enablingTool?: string };
    expect(data.code).toBe('NO_REPLANT_WINDOW');
    expect(data.enablingTool).toBe('get_replant_advice');
    expect(result.state.workOrders.length).toBe(0);
  });

  test('F-SP-01 caller seedSkuId cannot override the lot-derived SKU', async () => {
    const state = await baseState();
    const result = plantCorn(state, {
      seedSkuId: 'unapproved-sku',
    });
    expect(result.code).toBe('OK');
    const order = result.state.workOrders[0];
    const effectData = order?.effectData as { seedSkuId?: string } | undefined;
    expect(effectData?.seedSkuId).toBe('seed-corn');
    expect(
      (result.data as { ignoredArgs?: readonly string[] }).ignoredArgs,
    ).toContain('seedSkuId');
  });

  test('F-SP-08 all-occupied zoned field is refused rather than charging seed', async () => {
    const state = await baseState();
    const first = plantCorn(state);
    const committed = commitZones(
      first.state,
      (first.data as { id: string }).id,
    );
    const second = plantCorn(committed);
    expect(second.code).toBe('FIELD_OCCUPIED');
    expect(second.state.workOrders.length).toBe(1);
  });

  test('F-SP-05 field status and replant advice report zoned stand population', async () => {
    const state = await baseState();
    const planted = plantCorn(state);
    const committed = commitZones(
      planted.state,
      (planted.data as { id: string }).id,
    );
    const status = invoke('get_field_status', committed, {
      fieldId: FIELD_ID,
      include_zones: true,
    });
    expect(status.code).toBe('OK');
    const rows = status.data as {
      fields?: readonly {
        emergedPlantsPerAcre?: number | null;
        targetPlantsPerAcre?: number | null;
        zones?: readonly {
          zoneId: string;
          emergedPlantsPerAcre?: number | null;
        }[];
      }[];
    };
    const row = rows.fields?.[0];
    expect(row?.emergedPlantsPerAcre).not.toBeNull();
    expect(row?.targetPlantsPerAcre).not.toBeNull();
    expect(row?.zones?.length).toBe(2);
    for (const zone of row?.zones ?? []) {
      expect(zone.emergedPlantsPerAcre).not.toBeNull();
    }
    const advice = invoke('get_replant_advice', committed, {
      fieldId: FIELD_ID,
    });
    expect(advice.code).toBe('OK');
    const adviceData = advice.data as { emergedPlantsPerAcre?: number | null };
    expect(adviceData.emergedPlantsPerAcre).not.toBeNull();
  });

  test('F-SP-09 zoned response seedCostCents equals the ledger debit', async () => {
    const state = await baseState();
    const result = plantCorn(state);
    expect(result.code).toBe('OK');
    const responseCost = (result.data as { seedCostCents?: number })
      .seedCostCents;
    const seedDebit = result.state.ledger.postings
      .flatMap((posting) => posting.entries)
      .filter((entry) => entry.accountId === 'seed')
      .reduce(
        (total, entry) =>
          total + (entry.direction === 'debit' ? entry.amountCents : 0),
        0,
      );
    expect(responseCost).toBe(seedDebit);
  });

  test('F-SP-10 plant_field schema admits the documented operator alias', () => {
    const schema = exportToolSchemas().find(
      (entry) => entry.name === 'plant_field',
    );
    const properties = (schema?.inputSchema['properties'] ?? {}) as Record<
      string,
      unknown
    >;
    expect(Object.hasOwn(properties, 'operator')).toBe(true);
    const tool = findTool('plant_field');
    if (tool === undefined) throw new TypeError('missing plant_field');
    expect(
      validateToolArgs(tool, {
        field_id: FIELD_ID,
        crop_id: 'corn',
        seed_units: CORN_SEED_UNITS,
        machine_id: 'row_crop_tractor_150',
        operator: 'W-owner',
      }).ok,
    ).toBe(true);
  });

  test('F-SP-11 trafficability refusal names the enabling read and the override', async () => {
    const state = await baseState();
    const blocked: FarmState = {
      ...state,
      fields: state.fields.map((field) =>
        field.id === FIELD_ID
          ? {
              ...field,
              trafficable: false,
              drainage: undefined,
              soil: { ...field.soil, temperatureC: 0 },
            }
          : field,
      ),
    };
    const result = plantCorn(blocked);
    expect(result.code).toBe('TRAFFICABILITY');
    const data = result.data as {
      trafficReadTool?: string;
      recovery?: string;
    };
    expect(data.trafficReadTool).toBe('get_field_status');
    expect(data.recovery).toBe('wait_or_trafficOverride');
    const field = blocked.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    const projection = fieldDecisionProjection(
      field,
      blocked,
      SEED,
      catalog as never,
    ) as { trafficabilityDecision?: { overrideArgument?: string } };
    expect(projection.trafficabilityDecision?.overrideArgument).toBe(
      'trafficOverride',
    );
  });

  test('F-SP-06 zone crusting stress reduces emergence on a crusting texture only', async () => {
    const state = await baseState();
    const field = state.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    const stand = {
      cropId: 'corn',
      stage: 'emergence',
      plantingDay: 120,
      plantingYear: 0,
      populationFactor: 1,
      targetPlantsPerAcre: 32_000,
      emergedPlantsPerAcre: 32_000,
    } as never;
    const weather = {
      day: state.clock.day,
      tMinC: 12,
      tMaxC: 26,
      precipMm: 0,
    } as never;
    const loam = cropWeatherStressForStand({
      field,
      stand,
      soilTexture: 'loam',
      rainMmLast24h: 60,
      weather: weather as never,
      drought: false,
      workOrders: [],
      ticks: 0,
    });
    expect(loam.crustLossFraction).toBeGreaterThan(0);
    expect(loam.crustEmergenceFactor).toBeLessThan(1);
    expect(loam.emergedPlants).toBeLessThan(32_000);
    const sand = cropWeatherStressForStand({
      field,
      stand,
      soilTexture: 'sand',
      rainMmLast24h: 60,
      weather: weather as never,
      drought: false,
      workOrders: [],
      ticks: 0,
    });
    expect(sand.crustLossFraction).toBe(0);
    expect(sand.crustEmergenceFactor).toBe(1);
  });

  test('F-SP-02 default planting sets a catalog target population that drives replant advice', async () => {
    const state = await baseState(60);
    const planted = plantCorn(state);
    const committed = commitZones(
      planted.state,
      (planted.data as { id: string }).id,
    );
    const targetZone = committed.fields[0]?.zones?.[0];
    expect(targetZone?.cropStand?.targetPlantsPerAcre).toBe(32_000);
    const thin = {
      ...committed,
      fields: committed.fields.map((field) =>
        field.id === FIELD_ID
          ? {
              ...field,
              zones: field.zones?.map((zone, index) =>
                index === 0
                  ? {
                      ...zone,
                      cropStand: {
                        ...zone.cropStand,
                        emergedPlantsPerAcre: 10_000,
                      },
                    }
                  : zone,
              ),
            }
          : field,
      ),
    };
    const advice = invoke('get_replant_advice', thin, {
      fieldId: FIELD_ID,
      zoneId: 'Z-01',
    });
    expect(advice.code).toBe('OK');
    const data = advice.data as {
      targetPlantsPerAcre?: number | null;
      replantRecommended?: boolean;
    };
    expect(data.targetPlantsPerAcre).toBe(32_000);
    expect(data.replantRecommended).toBe(true);
  });

  test('F-SP-12 zoned ticket warns on a sub-band seed rate', async () => {
    const state = await baseState();
    const result = plantCorn(state, { seedUnits: 800_000 });
    expect(result.code).toBe('OK');
    const warnings = (result.data as { warnings?: readonly string[] }).warnings;
    expect(
      warnings?.some((warning) => warning.startsWith('population_out_of_band')),
    ).toBe(true);
  });
});
