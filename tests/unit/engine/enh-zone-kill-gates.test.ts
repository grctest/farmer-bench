/** Enhanced audit: zoned stands obey the shared whole-field kill gates. */
import { describe, expect, test } from 'bun:test';
import {
  CANONICAL_VERSION,
  canonicalHash,
} from '../../../src/farmbench/core/canonical.ts';
import {
  advanceAllZones,
  advanceZoneTick,
  harvestZone,
  isZoneMature,
  type ZoneWithCrop,
} from '../../../src/farmbench/engine/crop-zones.ts';
import {
  type CropStand,
  createCropStand,
  type DailyQualityRecord,
} from '../../../src/farmbench/engine/phenology.ts';

/** Hashes a test payload under the legacy kind-tagged test envelope. */
function hashCanonical(kind: string, payload: unknown): string {
  return canonicalHash({ version: CANONICAL_VERSION, kind, payload });
}

// @lat: [[unit-engine#Engine unit tests#enh-zone-kill-gates]]
function standFor(
  cropId: string,
  overrides: Partial<CropStand> = {},
): CropStand {
  return {
    ...createCropStand({
      cropId,
      baseTempC: 10,
      gddTarget: 1_200,
      plantingDay: 100,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 180,
      yieldUnit: 'bu',
    }),
    ...overrides,
  };
}

function zoneWith(stand: CropStand): ZoneWithCrop {
  return { id: 'Z-01', acres: 40, cropStand: stand, standStatus: 'active' };
}

function advance(
  stand: CropStand,
  input: Partial<Parameters<typeof advanceZoneTick>[1]> = {},
): ZoneWithCrop {
  return advanceZoneTick(zoneWith(stand), {
    day: 101,
    yearIndex: 0,
    phase: 'night',
    tMinC: 18,
    tMaxC: 28,
    ...input,
  });
}

function qualityRecord(day: number, waterQuality: number): DailyQualityRecord {
  return {
    day,
    yearIndex: 0,
    tickCount: 4,
    waterQuality,
    nutrientQuality: 1,
    thermalQuality: 1,
    pestQuality: 1,
    physicalQuality: 1,
    managementQuality: 1,
    dailyQuality: waterQuality,
  };
}

describe('zoned kill gates', () => {
  test('a killing frost fails the zone stand with the whole-field stamp', () => {
    const zone = advance(standFor('corn', { stage: 'emergence' }), {
      frostMinC: -3,
      tMinC: -3,
      tMaxC: 5,
    });
    expect(zone.cropStand?.stage).toBe('failed');
    expect(zone.standStatus).toBe('failed');
    expect(zone.cropStand?.deathCause).toBe('frost');
    expect(zone.cropStand?.dailyQuality).toBe(0);
    expect(zone.cropStand?.cumulativeQuality ?? 1).toBeLessThanOrEqual(0.02);
    expect(isZoneMature(zone)).toBe(false);
    expect(() =>
      harvestZone([zone], {
        fieldId: 'F-KILL',
        zoneId: 'Z-01',
        day: 280,
        yearIndex: 0,
        referencePriceCentsPerUnit: 460,
      }),
    ).toThrow(/ZONE_FAILED/);
  });

  test('a graded frost injures but does not kill above the kill floor', () => {
    // Corn hardiness is 2 C: a 1 C night is a 1 C gap and injures without
    // reaching the kill floor.
    const zone = advance(standFor('corn', { stage: 'vegetative' }), {
      frostMinC: 1,
      tMinC: 1,
      tMaxC: 8,
    });
    expect(zone.cropStand?.stage).not.toBe('failed');
    // Tender tissue ramps to zero 2.2 C below hardiness.
    expect(zone.cropStand?.frostDamagePct ?? 0).toBeCloseTo((1 / 2.2) * 100, 5);
  });

  test('winter wheat uses its hardened slope and survives a mild freeze', () => {
    const mild = advance(standFor('winter_wheat', { stage: 'vegetative' }), {
      frostMinC: -6,
      tMinC: -6,
      tMaxC: 2,
    });
    expect(mild.cropStand?.stage).not.toBe('failed');
    // Hardened tissue ramps over 12 C below its -5 C hardiness.
    expect(mild.cropStand?.frostDamagePct ?? 0).toBeCloseTo((1 / 12) * 100, 5);
    const hard = advance(standFor('winter_wheat', { stage: 'vegetative' }), {
      frostMinC: -18,
      tMinC: -18,
      tMaxC: -5,
    });
    expect(hard.cropStand?.stage).toBe('failed');
    expect(hard.cropStand?.deathCause).toBe('frost');
  });

  test('shelter buffer and a guarded night suppress the frost kill', () => {
    const sheltered = advance(standFor('corn', { stage: 'emergence' }), {
      frostMinC: -3,
      tMinC: -3,
      tMaxC: 5,
      protectedBufferC: 3,
    });
    expect(sheltered.cropStand?.stage).not.toBe('failed');
    const guarded = advance(standFor('corn', { stage: 'emergence' }), {
      frostMinC: -3,
      tMinC: -3,
      tMaxC: 5,
      guardedLastNight: true,
      frostGuardSurvivalFactor: 1,
    });
    expect(guarded.cropStand?.stage).not.toBe('failed');
  });

  test('absent frost input skips the gate instead of assuming a temperature', () => {
    const zone = advance(standFor('corn', { stage: 'emergence' }), {
      tMinC: -10,
      tMaxC: 0,
    });
    expect(zone.cropStand?.stage).not.toBe('failed');
  });

  test('saturated, ponded or flooded young zones drown like the whole field', () => {
    for (const input of [
      { wfps: 0.8 },
      { pondDepthMm: 12 },
      { floodActive: true },
    ]) {
      const zone = advance(standFor('corn', { stage: 'vegetative' }), input);
      expect(zone.cropStand?.stage).toBe('failed');
      expect(zone.cropStand?.deathCause).toBe('drown');
      expect(zone.standStatus).toBe('failed');
    }
    // The drown gate is stage-gated: a flowering stand is not drowned out.
    const flowering = advance(standFor('corn', { stage: 'flowering' }), {
      wfps: 0.9,
    });
    expect(flowering.cropStand?.stage).not.toBe('failed');
    // Absent water channels skip the gate.
    const dry = advance(standFor('corn', { stage: 'vegetative' }));
    expect(dry.cropStand?.stage).not.toBe('failed');
  });

  test('hail shreds a young zone only above the kill threshold', () => {
    const shredded = advance(standFor('corn', { stage: 'emergence' }), {
      hailIntensity: 0.7,
    });
    expect(shredded.cropStand?.stage).toBe('failed');
    expect(shredded.cropStand?.deathCause).toBe('hail');
    const grazed = advance(standFor('corn', { stage: 'emergence' }), {
      hailIntensity: 0.59,
    });
    expect(grazed.cropStand?.stage).not.toBe('failed');
  });

  test('flowering heat kills on the crop rule after its minimum hot days', () => {
    const corn = advance(standFor('corn', { stage: 'flowering' }), {
      tMaxC: 39,
    });
    expect(corn.cropStand?.stage).toBe('failed');
    expect(corn.cropStand?.deathCause).toBe('heat');
    // Soybean needs four hot days; the count persists across nights.
    // Park the stand inside the flowering GDD window (0.5-0.7 of target) so
    // the stage ladder keeps it at `flowering` across the four nights.
    let soybean = zoneWith(
      standFor('soybean', {
        stage: 'flowering',
        gddAccrued: 650,
        floweringHotDays: 0,
      }),
    );
    for (let night = 1; night <= 3; night += 1) {
      soybean = advanceZoneTick(soybean, {
        day: 101 + night,
        yearIndex: 0,
        phase: 'night',
        tMinC: 20,
        tMaxC: 39,
      });
      expect(soybean.cropStand?.stage).not.toBe('failed');
      expect(soybean.cropStand?.floweringHotDays).toBe(night);
    }
    soybean = advanceZoneTick(soybean, {
      day: 105,
      yearIndex: 0,
      phase: 'night',
      tMinC: 20,
      tMaxC: 39,
    });
    expect(soybean.cropStand?.stage).toBe('failed');
    expect(soybean.cropStand?.deathCause).toBe('heat');
  });

  test('a drought kills an unestablished zone from its own quality history', () => {
    const history = Array.from({ length: 5 }, (_, index) =>
      qualityRecord(115 + index, 0.1),
    );
    const killed = advance(
      standFor('corn', {
        stage: 'emergence',
        plantingDay: 100,
        qualityHistory: history,
      }),
      { day: 120, droughtActive: true, tMinC: 25, tMaxC: 38 },
    );
    expect(killed.cropStand?.stage).toBe('failed');
    expect(killed.cropStand?.deathCause).toBe('drought');
  });

  test('remaining gap: neutral zone water quality cannot arm the drought kill', () => {
    // The agronomy tick passes no per-zone water-quality channel, so a zone's
    // recorded waterQuality stays 1 even in a declared drought. The drought
    // gate therefore cannot fire from the tick alone; this asserts the exact
    // documented gap in `advanceZoneTick` rather than pretending it is wired.
    const history = Array.from({ length: 5 }, (_, index) =>
      qualityRecord(115 + index, 1),
    );
    const zone = advance(
      standFor('corn', {
        stage: 'emergence',
        plantingDay: 100,
        qualityHistory: history,
      }),
      { day: 120, droughtActive: true, tMinC: 25, tMaxC: 38 },
    );
    expect(zone.cropStand?.stage).not.toBe('failed');
  });

  test('advanceAllZones forwards the kill inputs to every zone', () => {
    const zones = advanceAllZones(
      [zoneWith(standFor('corn', { stage: 'emergence' }))],
      {
        day: 101,
        yearIndex: 0,
        phase: 'night',
        tMinC: -3,
        tMaxC: 5,
        frostMinC: -3,
      },
    );
    expect(zones[0]?.cropStand?.stage).toBe('failed');
    expect(zones[0]?.standStatus).toBe('failed');
  });

  test('warm corn keeps its hash under neutral kill inputs', () => {
    // The absolute warm-corn stand/lot hashes are pinned by
    // enh-zone-vernalization.test.ts; here the same stand must hash
    // identically whether the kill channels are absent or present-but-neutral.
    const stand = standFor('corn', { stage: 'vegetative', gddAccrued: 400 });
    const bare = advance(stand);
    const neutral = advance(stand, {
      frostMinC: 25,
      wfps: 0.3,
      pondDepthMm: 0,
      hailIntensity: 0,
      droughtActive: false,
    });
    expect(bare.cropStand?.stage).not.toBe('failed');
    expect(hashCanonical('zone-kill-warm', neutral.cropStand)).toBe(
      hashCanonical('zone-kill-warm', bare.cropStand),
    );
  });
});
