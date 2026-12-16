/** Enhanced audit: zone harvest lot ids are year-scoped and replay-stable. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  buildStripField,
  harvestZone,
  plantZone,
  type ZoneHarvestInput,
  type ZoneWithCrop,
} from '../../../src/farmbench/engine/crop-zones.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

// @lat: [[unit-engine#Engine unit tests#enh-zone-lot-id]]
const catalog = await loadCatalogBundle();

function stripZones(): readonly ZoneWithCrop[] {
  return buildStripField({
    fieldId: 'F-001',
    fieldAcres: 100,
    strips: [{ acres: 50 }, { acres: 50 }],
  }).zones;
}

function matureZone(zones: readonly ZoneWithCrop[]): ZoneWithCrop[] {
  return zones.map((zone) =>
    zone.id !== 'Z-01' || zone.cropStand === undefined
      ? zone
      : {
          ...zone,
          cropStand: {
            ...zone.cropStand,
            stage: 'mature' as const,
            gddAccrued: zone.cropStand.gddTarget,
            biologicalYieldPerAcre: 45,
          },
        },
  );
}

function soybeanZones(
  yearIndex: number,
  zones: readonly ZoneWithCrop[] = stripZones(),
): ZoneWithCrop[] {
  return matureZone(
    plantZone(zones, {
      fieldId: 'F-001',
      zoneId: 'Z-01',
      cropId: 'soybean',
      day: 130,
      yearIndex,
      zoneAcres: 50,
      soilTempC: 18,
      catalogMaxYield: 70,
      referencePriceCentsPerUnit: 1150,
    }),
  );
}

function harvestInput(yearIndex: number): ZoneHarvestInput {
  return {
    fieldId: 'F-001',
    zoneId: 'Z-01',
    day: 280,
    yearIndex,
    referencePriceCentsPerUnit: 1150,
  };
}

describe('zone harvest lot identity', () => {
  test('a later season gets a new id while the prior lot is still held', () => {
    const year0 = harvestZone(soybeanZones(0), harvestInput(0));
    const year1 = harvestZone(soybeanZones(1, year0.zones), harvestInput(1));
    expect(year0.lot.id).not.toBe(year1.lot.id);
    expect(year0.lot.id.endsWith('-Y0')).toBe(true);
    expect(year1.lot.id.endsWith('-Y1')).toBe(true);
    const base = buildStartingState(catalog);
    const heldIds = new Set([year0.lot.id, year1.lot.id]);
    const carriedLots = [
      year0.lot,
      year1.lot,
    ] as unknown as FarmState['inventory'][number][];
    const state: FarmState = {
      ...base,
      inventory: [
        ...base.inventory.filter((lot) => !heldIds.has(lot.id)),
        ...carriedLots,
      ],
    };
    // Both lots coexisting in inventory is what assertUniqueIds validates.
    expect(() => assertStateInvariants(state)).not.toThrow();
  });

  test('replaying one completed harvest keeps a single lot identity', () => {
    const zones = soybeanZones(0);
    const first = harvestZone(zones, harvestInput(0));
    const replay = harvestZone(zones, harvestInput(0));
    expect(replay.lot.id).toBe(first.lot.id);
    const inventoryById = new Map(
      [first.lot, replay.lot].map((lot) => [lot.id, lot] as const),
    );
    expect(inventoryById.size).toBe(1);
    // Once the completion is applied the zone is fallow, so a replay against
    // the returned state cannot mint a second lot.
    expect(() => harvestZone(first.zones, harvestInput(0))).toThrow(
      /ZONE_NOT_MATURE/,
    );
  });

});
