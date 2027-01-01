/** WW-C01: zoned winter wheat must vernalize before it can head or harvest. */
import { describe, expect, test } from 'bun:test';
import {
  CANONICAL_VERSION,
  canonicalHash,
} from '../../../src/farmbench/core/canonical.ts';
import {
  advanceAllZones,
  buildStripField,
  harvestZone,
  isZoneHarvestReady,
  isZoneMature,
  plantZone,
  type ZoneWithCrop,
} from '../../../src/farmbench/engine/crop-zones.ts';

/** Hashes a test payload under the legacy kind-tagged test envelope. */
function hashCanonical(kind: string, payload: unknown): string {
  return canonicalHash({ version: CANONICAL_VERSION, kind, payload });
}

// @lat: [[unit-engine#Engine unit tests#enh-zone-vernalization]]
function firstZone(zones: readonly ZoneWithCrop[]): ZoneWithCrop {
  const zone = zones[0];
  if (zone === undefined) throw new Error('expected a zone');
  return zone;
}

describe('zoned winter wheat vernalization', () => {
  test('warm winter keeps the stand vegetative and unharvestable, cold nights release it', () => {
    let { zones } = buildStripField({
      fieldId: 'F-WW1',
      fieldAcres: 80,
      strips: [{ acres: 40 }, { acres: 40 }],
    });
    zones = plantZone(zones, {
      fieldId: 'F-WW1',
      zoneId: 'Z-01',
      cropId: 'winter_wheat',
      day: 1,
      yearIndex: 0,
      zoneAcres: 40,
      soilTempC: 12,
      catalogMaxYield: 100,
      yieldUnit: 'bu',
    });
    let day = 1;
    // Warm soil (10 C) only earns the 5% chill share: 100 nights = 120 h.
    for (let i = 0; i < 100; i += 1) {
      day += 1;
      zones = advanceAllZones(zones, {
        day,
        yearIndex: 0,
        phase: 'night',
        tMinC: 8,
        tMaxC: 20,
        soilTempC: 10,
      });
    }
    const warm = firstZone(zones);
    expect(warm.cropStand?.vernalizationHours ?? 0).toBeLessThan(600);
    expect(['emergence', 'vegetative']).toContain(warm.cropStand?.stage);
    expect(isZoneMature(warm)).toBe(false);
    expect(isZoneHarvestReady(warm, day, 0)).toBe(false);
    expect(() =>
      harvestZone(zones, {
        fieldId: 'F-WW1',
        zoneId: 'Z-01',
        day,
        yearIndex: 0,
        referencePriceCentsPerUnit: 600,
      }),
    ).toThrow(/ZONE_NOT_MATURE/);

    // Twenty cold nights at -2 C soil earn full 24 h credit and satisfy 600 h.
    for (let i = 0; i < 20; i += 1) {
      day += 1;
      zones = advanceAllZones(zones, {
        day,
        yearIndex: 0,
        phase: 'night',
        tMinC: -5,
        tMaxC: 5,
        soilTempC: -2,
      });
    }
    expect(
      firstZone(zones).cropStand?.vernalizationHours ?? 0,
    ).toBeGreaterThanOrEqual(600);
    for (
      let guard = 0;
      guard < 400 && !isZoneHarvestReady(firstZone(zones), day, 0);
      guard += 1
    ) {
      day += 1;
      zones = advanceAllZones(zones, {
        day,
        yearIndex: 0,
        phase: 'night',
        tMinC: 10,
        tMaxC: 25,
        soilTempC: 15,
      });
    }
    const headed = firstZone(zones);
    expect(headed.cropStand?.stage).toBe('mature');
    expect(isZoneMature(headed)).toBe(true);
    const harvested = harvestZone(zones, {
      fieldId: 'F-WW1',
      zoneId: 'Z-01',
      day,
      yearIndex: 0,
      referencePriceCentsPerUnit: 600,
    });
    expect(harvested.lot.productId).toBe('winter_wheat');
    expect(harvested.lot.quantity).toBeGreaterThan(0);
  });

  test('an un-vernalized stand at 95% GDD is not harvest-ready', () => {
    let { zones } = buildStripField({
      fieldId: 'F-WW2',
      fieldAcres: 80,
      strips: [{ acres: 40 }, { acres: 40 }],
    });
    zones = plantZone(zones, {
      fieldId: 'F-WW2',
      zoneId: 'Z-01',
      cropId: 'winter_wheat',
      day: 1,
      yearIndex: 0,
      zoneAcres: 40,
      soilTempC: 12,
      catalogMaxYield: 100,
      yieldUnit: 'bu',
    });
    const zone = firstZone(zones);
    const stand = zone.cropStand;
    if (stand === undefined) throw new Error('expected a stand');
    const stalled: ZoneWithCrop = {
      ...zone,
      cropStand: {
        ...stand,
        stage: 'vegetative',
        gddAccrued: stand.gddTarget * 0.96,
      },
    };
    // The pre-fix gate accepted this on the 95% fallback alone.
    expect(isZoneMature(stalled)).toBe(false);
    expect(() =>
      harvestZone([stalled], {
        fieldId: 'F-WW2',
        zoneId: 'Z-01',
        day: 120,
        yearIndex: 0,
        referencePriceCentsPerUnit: 600,
      }),
    ).toThrow(/ZONE_NOT_MATURE/);
  });

  test('zoned corn at 95% GDD keeps its existing maturity and hash', () => {
    let { zones } = buildStripField({
      fieldId: 'F-CORN1',
      fieldAcres: 80,
      strips: [{ acres: 40 }, { acres: 40 }],
    });
    zones = plantZone(zones, {
      fieldId: 'F-CORN1',
      zoneId: 'Z-01',
      cropId: 'corn',
      day: 121,
      yearIndex: 0,
      zoneAcres: 40,
      soilTempC: 12,
      catalogMaxYield: 220,
    });
    let day = 121;
    while (
      (firstZone(zones).cropStand?.gddAccrued ?? 0) <
      (firstZone(zones).cropStand?.gddTarget ?? 0) * 0.95
    ) {
      day = (day % 365) + 1;
      zones = advanceAllZones(zones, {
        day,
        yearIndex: 0,
        phase: 'night',
        tMinC: 18,
        tMaxC: 28,
      });
    }
    const zone = firstZone(zones);
    expect(isZoneMature(zone)).toBe(true);
    expect(hashCanonical('test-zone-stand', zone.cropStand)).toBe(
      '44beabaf675cff52b6c48d3c62be8c48b44f772318111955e3dbcb21b9f71ba4',
    );
    const harvested = harvestZone(zones, {
      fieldId: 'F-CORN1',
      zoneId: 'Z-01',
      day: 280,
      yearIndex: 0,
      referencePriceCentsPerUnit: 460,
      moisturePct: 13,
    });
    expect(hashCanonical('test-zone-lot', harvested.lot)).toBe(
      '528124be450672ef0871c172828f8836b82eb81e304b18189ab158c51c244e5f',
    );
  });
});
