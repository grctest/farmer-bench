/** Environmental-readiness regressions for the potato late-blight zoned chain. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { potatoBlightPressure } from '../../../src/farmbench/engine/crop-quality.ts';
import {
  settleZonedHarvest,
  type ZonedHarvestSettlement,
} from '../../../src/farmbench/engine/crop-zone-commit.ts';
import type { ZoneWithCrop } from '../../../src/farmbench/engine/crop-zones.ts';
import { channelSaleUnit } from '../../../src/farmbench/engine/direct-channels.ts';
import { contractSaleRefusal } from '../../../src/farmbench/engine/market-sale-paths.ts';
import { pestForecastAlerts } from '../../../src/farmbench/engine/observe-alerts.ts';
import { pestObservationAlerts } from '../../../src/farmbench/engine/pests.ts';
import {
  type CropStand,
  createCropStand,
} from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { varietiesForCrop } from '../../../src/farmbench/engine/varieties.ts';
import { isKnownToolCode } from '../../../src/farmbench/tools/tool-codes.ts';

const catalog = await loadCatalogBundle();
const CLOCK = { yearIndex: 0, day: 280, phase: 'afternoon', ticks: 0 } as const;

function catalogCrop(cropId: string) {
  const crop = catalog.crops.crops.find((candidate) => candidate.id === cropId);
  if (crop === undefined) throw new Error(`missing catalog crop ${cropId}`);
  return crop;
}

function potatoStand(overrides: Partial<CropStand> = {}): CropStand {
  const crop = catalogCrop('potato');
  return {
    ...createCropStand({
      cropId: 'potato',
      baseTempC: crop.gdd.base_c,
      gddTarget: crop.gdd.to_maturity_c_days,
      plantingDay: 100,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: crop.yield_ceiling?.quantity ?? 300,
      yieldUnit: 'cwt',
      valuation: {
        kind: 'annual',
        referencePriceCentsPerUnit: crop.base_price?.amount_cents ?? 1200,
        harvestCostCentsPerUnit: 0,
        expectedCutsPerYear: 1,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 0,
      },
    }),
    stage: 'mature',
    gddAccrued: crop.gdd.to_maturity_c_days,
    cumulativeQuality: 0.9,
    predictedFloweringDay: 178,
    ...overrides,
  };
}

function zonedPotatoState(
  stand: CropStand,
  options: { readonly spray?: boolean } = {},
): FarmState {
  const base = buildStartingState(catalog);
  const field = base.fields[0]!;
  const sprayOrder: WorkOrderState = {
    id: 'WO-POTATO-PROTECTANT',
    operation: 'spray',
    fieldId: field.id,
    acres: field.acres,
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
    startedTick: 708,
    lastProgressTick: 708,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
    effectData: {
      kind: 'spray_field',
      productId: 'fungicide-blight',
    },
  } as unknown as WorkOrderState;
  return {
    ...base,
    workOrders: options.spray === true ? [sprayOrder] : [],
    fields: [
      {
        ...field,
        stoneLoad: 0,
        compaction: 0,
        cropQuality: { cropId: 'potato', blightPressure: 0.8 },
        zones: [
          {
            id: 'Z-01',
            acres: field.acres,
            standStatus: 'active' as const,
            cropStand: stand,
          },
        ],
        zoneSoils: { 'Z-01': field.soil },
        zoneHistories: {},
        fieldHistory: [],
      },
    ],
    machinery: { ...base.machinery, machines: [] },
  };
}

function settlePotatoZone(
  state: FarmState,
  stand: CropStand,
): ZonedHarvestSettlement {
  const field = state.fields[0]!;
  const zone = field.zones?.[0] as ZoneWithCrop | undefined;
  if (zone?.cropStand === undefined) throw new Error('missing zone stand');
  return settleZonedHarvest({
    state,
    order: {
      id: 'WO-POTATO-HARVEST',
      operation: 'harvest',
      fieldId: field.id,
      acres: zone.acres,
      zones: [{ id: zone.id, acres: zone.acres }],
      machineId: null,
      effectData: { kind: 'harvest_crop', cropId: 'potato' },
      status: 'complete',
    } as unknown as WorkOrderState,
    field,
    zone,
    stand,
    crop: catalogCrop('potato'),
    acres: zone.acres,
    referencePriceCentsPerUnit: 1200,
    clock: CLOCK,
    seed: '1',
  });
}

describe('potato late-blight environmental readiness', () => {
  test('fungicide and resistant variety reduce potatoBlightPressure', () => {
    const base = {
      tMinC: 9.4,
      tMaxC: 21.3,
      precipMm: 24.6,
      stage: 'flowering' as const,
      priorPotatoSeasons: 0,
    };
    expect(potatoBlightPressure(base)).toBeCloseTo(0.75, 6);
    expect(
      potatoBlightPressure({ ...base, recentFungicide: true }),
    ).toBeCloseTo(0.225, 6);
    expect(
      potatoBlightPressure({ ...base, varietyResistance: 0.85 }),
    ).toBeCloseTo(0.5925, 6);
    expect(
      potatoBlightPressure({ ...base, varietyResistance: 0.5 }),
    ).toBeCloseTo(0.75, 6);
  });

  test('zoned potato harvest applies the protectant timing adjustment', () => {
    const stand = potatoStand();
    const withSpray = settlePotatoZone(
      zonedPotatoState(stand, { spray: true }),
      stand,
    );
    const withoutSpray = settlePotatoZone(zonedPotatoState(stand), stand);
    expect(withSpray.sprayedProtectant).toBe(true);
    expect(withoutSpray.sprayedProtectant).toBe(false);
    expect(withSpray.diseasePressure).toBeCloseTo(0.8, 6);
    expect(withoutSpray.diseasePressure).toBeCloseTo(0.8, 6);
    expect(withSpray.valueFactor).toBeGreaterThan(withoutSpray.valueFactor);
  });

  test('sale refusal codes are registered and direct channels label cwt', () => {
    expect(isKnownToolCode('NO_CONTRACT')).toBe(true);
    expect(isKnownToolCode('UNSELLABLE_CROP')).toBe(true);
    const channel = catalog.markets.channels.find(
      (candidate) => candidate.id === 'direct_local',
    );
    expect(channelSaleUnit(channel, 'potato')).toBe('cwt');
    expect(channelSaleUnit(channel, 'pumpkin')).toBe('lb');
    const refusal = contractSaleRefusal({ contracts: [], cropId: 'potato' });
    expect(refusal?.code).toBe('NO_CONTRACT');
    expect(refusal?.enablingTool).toBe('sign_marketing_contract');
  });

  test('a late-blight resistant potato variety is discoverable', () => {
    expect(
      varietiesForCrop('potato').some(
        (variety) => variety.id === 'potato_blight_resistant',
      ),
    ).toBe(true);
    expect(
      catalog.varieties.varieties.some(
        (variety) =>
          variety.id === 'potato_blight_resistant' &&
          variety.crop_id === 'potato' &&
          variety.disease_resistance_pct > 50,
      ),
    ).toBe(true);
  });

  test('zoned threshold alerts name their owning zone', () => {
    const stand = potatoStand({ stage: 'flowering' });
    const state = zonedPotatoState(stand);
    const field = state.fields[0]!;
    const zonedState: FarmState = {
      ...state,
      fields: [
        {
          ...field,
          scoutingHistory: [
            {
              yearIndex: 0,
              day: 64,
              pressure: 0.8,
              uncertainty: 0.1,
              focus: 'disease',
            },
          ] as never,
        },
      ],
    };
    const alerts = pestObservationAlerts(zonedState, { crops: catalog.crops });
    expect(alerts.some((alert) => alert.id.includes(':Z-01:'))).toBe(true);
    const forecastState: FarmState = {
      ...zonedState,
      clock: { ...zonedState.clock, day: 63 },
    };
    expect(
      pestForecastAlerts(forecastState, '1').some((alert) =>
        alert.id.includes(':Z-01:'),
      ),
    ).toBe(true);
  });
});
