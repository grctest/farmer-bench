/** Enhanced audit slice 06: wet-traffic compaction, vernalization, zoned GDD/retention. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  DAYLIGHT_LATITUDE_DEG,
  dayLengthHours,
  WINTER_WHEAT_CHILLING_HOURS,
} from '../../../src/farmbench/engine/agronomy.ts';
import { AMES_ANCHOR } from '../../../src/farmbench/engine/calibrated-weather.ts';
import { compactionAfterPass } from '../../../src/farmbench/engine/crop-operations.ts';
import { applyZoneDECommit } from '../../../src/farmbench/engine/crop-zone-commit.ts';
import {
  advanceZoneTick,
  buildStripField,
  plantZone,
  type ZoneWithCrop,
} from '../../../src/farmbench/engine/crop-zones.ts';
import { createSoil } from '../../../src/farmbench/engine/soil.ts';
import {
  stageForStandGdd,
  VERNALIZATION_REQUIRED_CHILLING_HOURS,
} from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { createOperationWorkOrder } from '../../../src/farmbench/tools/registry-work-orders.ts';

// @lat: [[unit-engine#Engine unit tests#enh-slice-06]]
const catalog = await loadCatalogBundle();

function withField(
  state: FarmState,
  fieldId: string,
  patch: (field: FarmState['fields'][number]) => FarmState['fields'][number],
): FarmState {
  return {
    ...state,
    fields: state.fields.map((field) =>
      field.id === fieldId ? patch(field) : field,
    ),
  };
}

describe('wet-traffic compaction uses live WFPS at both writers', () => {
  // Loam at field capacity: stored water is clamped to fieldCapacityMm, so a
  // reachable wet state is waterMm === fieldCapacityMm, not a synthetic 540 mm.
  const loam = createSoil('loam');
  const atCapacity = {
    waterMm: loam.fieldCapacityMm,
    saturation: loam.saturation,
    fieldCapacityMm: loam.fieldCapacityMm,
    wiltingPointMm: loam.wiltingPointMm,
  };

  test('a field wet by stored water gains the wet base and the wet uplift', () => {
    const result = compactionAfterPass({
      soil: atCapacity,
      compaction: 0.1,
      physics: {},
    });
    expect(result.wetBase).toBeCloseTo(0.25, 10);
    expect(result.uplift).toBeGreaterThan(0);
  });

  test('a field dry by stored water keeps the dry base even at high static saturation', () => {
    const dry = {
      ...atCapacity,
      waterMm: loam.wiltingPointMm,
      saturation: 0.9,
    };
    const result = compactionAfterPass({ soil: dry, compaction: 0.1, physics: {} });
    expect(result.wetBase).toBeCloseTo(0.1, 10);
    expect(result.uplift).toBe(0);
  });

  test('a controlled-traffic lane still halves the wet uplift', () => {
    const open = compactionAfterPass({
      soil: atCapacity,
      compaction: 0,
      physics: {},
    });
    const lane = compactionAfterPass({
      soil: atCapacity,
      compaction: 0,
      physics: { trafficLaneId: 'CTF-1' },
    });
    expect(lane.uplift).toBeCloseTo(open.uplift / 2, 10);
  });

  test('a heavy forced pass on a field at field capacity adds a nonzero delta', () => {
    const before = compactionAfterPass({
      soil: atCapacity,
      compaction: 0,
      physics: {},
    });
    const heavy = compactionAfterPass({
      soil: atCapacity,
      compaction: 0,
      physics: { implementWeightKg: 6_000, tyrePressureKpa: 180 },
    });
    expect(heavy.uplift).toBeGreaterThan(before.uplift);
  });
});

describe('zoned planting carries the field soil-class ceiling', () => {
  test('plantZone folds soilClassYieldMultiplier into yieldPotentialPerAcre', () => {
    const zones = () =>
      buildStripField({
        fieldId: 'F-001',
        fieldAcres: 100,
        strips: [{ acres: 50 }, { acres: 50 }],
      }).zones;
    const base = {
      fieldId: 'F-001',
      zoneId: 'Z-01',
      cropId: 'corn',
      day: 130,
      yearIndex: 0,
      zoneAcres: 50,
      soilTempC: 20,
      catalogMaxYield: 200,
      referencePriceCentsPerUnit: 400,
      baseTempC: 10,
      gddTarget: 1_200,
    };
    const classB = plantZone(zones(), { ...base, soilClass: 'B' }).find(
      (zone) => zone.id === 'Z-01',
    );
    const classA = plantZone(zones(), { ...base, soilClass: 'A+' }).find(
      (zone) => zone.id === 'Z-01',
    );
    expect(classB?.cropStand?.soilClassMultiplier).toBeCloseTo(0.85, 10);
    expect(classB?.cropStand?.yieldPotentialPerAcre).toBeLessThan(
      classA?.cropStand?.yieldPotentialPerAcre ?? 0,
    );
  });
});

describe('work-order trafficability gate reads live soil', () => {
  const tillEffect = {
    kind: 'till_soil',
    depthCm: 10,
    passes: 1,
  } as const;

  function fieldWithWater(base: FarmState, fieldId: string, waterMm: number) {
    return withField(base, fieldId, (candidate) => ({
      ...candidate,
      trafficable: true,
      tillageSystem: 'conventional' as const,
      soil: { ...candidate.soil, temperatureC: 15, waterMm },
    }));
  }

  test('a stale trafficable flag does not admit an order on saturated soil', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('starting farm has no field');
    const result = createOperationWorkOrder(
      fieldWithWater(base, field.id, 1_000),
      'till',
      { fieldId: field.id, acres: field.acres },
      tillEffect,
    );
    expect(result.code).toBe('TRAFFICABILITY');
  });

  test('a dry trafficable field and the explicit override both pass the gate', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('starting farm has no field');
    const open = createOperationWorkOrder(
      fieldWithWater(base, field.id, 0),
      'till',
      { fieldId: field.id, acres: field.acres },
      tillEffect,
    );
    expect(open.code).not.toBe('TRAFFICABILITY');
    const overridden = createOperationWorkOrder(
      fieldWithWater(base, field.id, 1_000),
      'till',
      { fieldId: field.id, acres: field.acres, trafficOverride: true },
      tillEffect,
    );
    expect(overridden.code).not.toBe('TRAFFICABILITY');
  });
});

describe('day-length and vernalization single authorities', () => {
  test('daylight latitude is the calibrated Iowa anchor', () => {
    expect(DAYLIGHT_LATITUDE_DEG).toBe(AMES_ANCHOR.latitudeDeg);
    const hours = dayLengthHours(172, DAYLIGHT_LATITUDE_DEG);
    expect(hours).toBeGreaterThan(12);
    expect(hours).toBeLessThan(16);
  });

  test('winter-wheat chilling requirement is the phenology constant', () => {
    expect(WINTER_WHEAT_CHILLING_HOURS).toBe(
      VERNALIZATION_REQUIRED_CHILLING_HOURS,
    );
  });

  test('the vernalization gate holds one hour short and opens at the requirement', () => {
    const held = stageForStandGdd(
      {
        vernalizationIncluded: true,
        vernalizationHours: VERNALIZATION_REQUIRED_CHILLING_HOURS - 1,
      },
      1_000,
      1_000,
    );
    expect(held).toBe('vegetative');
    const satisfied = stageForStandGdd(
      {
        vernalizationIncluded: true,
        vernalizationHours: VERNALIZATION_REQUIRED_CHILLING_HOURS,
      },
      1_000,
      1_000,
    );
    expect(satisfied).toBe('mature');
  });
});

describe('zoned planting carries the crop upper temperature cutoff', () => {
  function stripZones(): readonly ZoneWithCrop[] {
    return buildStripField({
      fieldId: 'F-001',
      fieldAcres: 100,
      strips: [{ acres: 50 }, { acres: 50 }],
    }).zones;
  }

  test('the stand stores the cutoff and caps GDD on a hot day', () => {
    const planted = plantZone(stripZones(), {
      fieldId: 'F-001',
      zoneId: 'Z-01',
      cropId: 'corn',
      day: 130,
      yearIndex: 0,
      zoneAcres: 50,
      soilTempC: 20,
      catalogMaxYield: 200,
      referencePriceCentsPerUnit: 400,
      baseTempC: 10,
      gddTarget: 1_200,
      upperTempC: 30,
    });
    const zone = planted.find((candidate) => candidate.id === 'Z-01');
    if (zone === undefined || zone.cropStand === undefined) {
      throw new Error('zone stand missing');
    }
    expect(zone.cropStand.upperTempC).toBe(30);
    const hot = advanceZoneTick(zone, {
      day: 131,
      yearIndex: 0,
      phase: 'night',
      tMinC: 20,
      tMaxC: 40,
    });
    expect(hot.cropStand?.gddAccrued).toBeCloseTo(15, 10);
    expect(hot.cropStand?.gddAccrued).not.toBeCloseTo(20, 10);
  });

  test('a cool day below the cutoff is unchanged', () => {
    const planted = plantZone(stripZones(), {
      fieldId: 'F-001',
      zoneId: 'Z-01',
      cropId: 'corn',
      day: 130,
      yearIndex: 0,
      zoneAcres: 50,
      soilTempC: 20,
      catalogMaxYield: 200,
      referencePriceCentsPerUnit: 400,
      baseTempC: 10,
      gddTarget: 1_200,
      upperTempC: 30,
    });
    const zone = planted.find((candidate) => candidate.id === 'Z-01');
    if (zone === undefined) throw new Error('zone missing');
    const cool = advanceZoneTick(zone, {
      day: 131,
      yearIndex: 0,
      phase: 'night',
      tMinC: 10,
      tMaxC: 25,
    });
    expect(cool.cropStand?.gddAccrued).toBeCloseTo(7.5, 10);
  });

  test('the zone-commit planting path resolves the cutoff from the catalog', () => {
    const base = buildStartingState(catalog);
    const field = base.fields.find(
      (candidate) => (candidate.zones?.length ?? 0) > 0,
    );
    const zone = field?.zones?.[0];
    if (field === undefined || zone === undefined) {
      throw new Error('starting farm has no zoned field');
    }
    const fallow = withField(base, field.id, (candidate) => {
      const zones = candidate.zones?.map((row) => {
        if (row.id !== zone.id) return row;
        const { cropStand: _stand, ...rest } = row;
        void _stand;
        return { ...rest, standStatus: 'fallow' as const };
      });
      return { ...candidate, ...(zones === undefined ? {} : { zones }) };
    });
    const order = {
      id: 'WO-SLICE06-PLANT',
      operation: 'plant',
      fieldId: field.id,
      acres: zone.acres,
      status: 'active',
      zones: [{ id: zone.id, acres: zone.acres }],
      effectData: { kind: 'plant_crop', cropId: 'corn' },
    } as unknown as WorkOrderState;
    const next = applyZoneDECommit(
      fallow,
      order,
      zone.id,
      fallow.clock,
      catalog.crops,
    );
    const planted = next.fields
      .find((candidate) => candidate.id === field.id)
      ?.zones?.find((row) => row.id === zone.id);
    const corn = catalog.crops.crops.find((crop) => crop.id === 'corn');
    expect(planted?.cropStand?.upperTempC).toBe(corn?.gdd.upper_c);
  });
});

describe('zoned fertilize applies the order nitrogen retention', () => {
  function fertilizeOrder(
    fieldId: string,
    zoneId: string,
    acres: number,
    productId: string,
    retention?: number,
  ): WorkOrderState {
    return {
      id: `WO-SLICE06-FERT-${productId}-${retention ?? 'none'}`,
      operation: 'fertilize',
      fieldId,
      acres,
      status: 'complete',
      zones: [{ id: zoneId, acres }],
      effectData: {
        kind: 'fertilize_soil',
        productId,
        rateLbPerAcre: 100,
        ...(retention === undefined
          ? {}
          : { nitrogenRetentionFactor: retention }),
      },
    } as unknown as WorkOrderState;
  }

  function zoneNitrate(state: FarmState, fieldId: string, zoneId: string) {
    const field = state.fields.find((candidate) => candidate.id === fieldId);
    if (field === undefined) throw new Error('field missing');
    const soil = field.zoneSoils?.[zoneId] ?? field.soil;
    return soil.nitrateNitrogenKgHa;
  }

  test('half retention adds half the nitrate of a full-retention pass', () => {
    const base = buildStartingState(catalog);
    const field = base.fields.find(
      (candidate) => (candidate.zones?.length ?? 0) > 0,
    );
    const zone = field?.zones?.[0];
    if (field === undefined || zone === undefined) {
      throw new Error('starting farm has no zoned field');
    }
    const start = zoneNitrate(base, field.id, zone.id);
    const full = applyZoneDECommit(
      base,
      fertilizeOrder(field.id, zone.id, zone.acres, 'fertilizer-n'),
      zone.id,
      base.clock,
    );
    const half = applyZoneDECommit(
      base,
      fertilizeOrder(field.id, zone.id, zone.acres, 'fertilizer-n', 0.5),
      zone.id,
      base.clock,
    );
    const fullDelta = zoneNitrate(full, field.id, zone.id) - start;
    const halfDelta = zoneNitrate(half, field.id, zone.id) - start;
    expect(fullDelta).toBeGreaterThan(0);
    expect(halfDelta).toBeCloseTo(fullDelta * 0.5, 8);
  });

  test('a non-nitrogen product ignores the retention factor', () => {
    const base = buildStartingState(catalog);
    const field = base.fields.find(
      (candidate) => (candidate.zones?.length ?? 0) > 0,
    );
    const zone = field?.zones?.[0];
    if (field === undefined || zone === undefined) {
      throw new Error('starting farm has no zoned field');
    }
    const plain = applyZoneDECommit(
      base,
      fertilizeOrder(field.id, zone.id, zone.acres, 'fertilizer-p2o5'),
      zone.id,
      base.clock,
    );
    const withRetention = applyZoneDECommit(
      base,
      fertilizeOrder(field.id, zone.id, zone.acres, 'fertilizer-p2o5', 0.5),
      zone.id,
      base.clock,
    );
    const phosphorus = (state: FarmState) => {
      const row = state.fields.find((candidate) => candidate.id === field.id);
      if (row === undefined) throw new Error('field missing');
      return (row.zoneSoils?.[zone.id] ?? row.soil).phosphorusKgHa;
    };
    expect(phosphorus(withRetention)).toBeCloseTo(phosphorus(plain), 10);
  });
});
