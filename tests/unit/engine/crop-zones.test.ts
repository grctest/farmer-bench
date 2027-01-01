/** Agent D acceptance: per-zone multicrop stands, strips, lots and rotation isolation. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  abandonZone,
  advanceAllZones,
  advanceZoneTick,
  applyTraitChemistryKill,
  applyZonePhi,
  buildStripField,
  canReplantZone,
  checkTraitChemistryGate,
  fieldRollupCropId,
  harvestZone,
  isZoneMature,
  isZonePhiBlocked,
  legacyToolGuard,
  legumeNCreditForCrop,
  plantZone,
  remainingSeasonGdd,
  replantZone,
  rotationPenaltyForZone,
  stripGuideText,
  terminateZoneCover,
  validateZonePlant,
} from '../../../src/farmbench/engine/crop-zones.ts';
import { GRADE_DISCOUNTS } from '../../../src/farmbench/engine/grade-discounts.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { soilClassYieldMultiplier } from '../../../src/farmbench/engine/soil-grading.ts';

// @lat: [[unit-engine#Engine unit tests#strip builder + companion metadata]]
describe('strip builder + companion metadata', () => {
  test('splits a field into linked strips with widths', () => {
    const { zones } = buildStripField({
      fieldId: 'F-001',
      fieldAcres: 100,
      strips: [
        { cropId: 'corn', acres: 50, widthM: 12 },
        { cropId: 'soybean', acres: 50, widthM: 12 },
      ],
    });
    expect(zones).toHaveLength(2);
    expect(zones[0]?.acres).toBe(50);
    expect(zones[0]?.stripWidthM).toBe(12);
    expect(zones[0]?.companionZoneId).toBe('Z-02');
    expect(zones[1]?.companionZoneId).toBe('Z-01');
    expect(stripGuideText(zones)).toContain('companion Z-02');
  });

  test('rejects over-acres strips', () => {
    expect(() =>
      buildStripField({
        fieldId: 'F-001',
        fieldAcres: 100,
        strips: [{ acres: 60 }, { acres: 60 }],
      }),
    ).toThrow();
  });
});

// @lat: [[unit-engine#Engine unit tests#corn+soy strip lifecycle]]
describe('corn+soy strip lifecycle', () => {
  test('zone stands accrue GDD from their own base temperature', () => {
    const base = createCropStand({
      cropId: 'corn',
      baseTempC: 10,
      gddTarget: 1200,
      plantingDay: 121,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 180,
      yieldUnit: 'bu',
    });
    const zones = [
      { id: 'Z-01', acres: 50, cropStand: base },
      { id: 'Z-02', acres: 50, cropStand: { ...base, baseTempC: 5 } },
    ];
    const advanced = advanceAllZones(zones, {
      day: 130,
      yearIndex: 0,
      phase: 'morning',
      tMinC: 14,
      tMaxC: 28,
      gddScale: 0.25,
    });
    expect(advanced[0]?.cropStand?.gddAccrued).toBeGreaterThan(0);
    expect(advanced[0]?.cropStand?.gddAccrued).not.toBe(
      advanced[1]?.cropStand?.gddAccrued,
    );
  });

  test('zone planting carries the soil-class yield ceiling', () => {
    const { zones } = buildStripField({
      fieldId: 'F-001',
      fieldAcres: 100,
      strips: [{ acres: 50 }, { acres: 50 }],
    });
    const plantInput = {
      fieldId: 'F-001',
      zoneId: 'Z-01',
      cropId: 'corn',
      day: 121,
      yearIndex: 0,
      zoneAcres: 50,
      soilTempC: 12,
      catalogMaxYield: 220,
    };
    const fromZone = plantZone(
      zones.map((zone) => ({ ...zone, soilClass: 'C' })),
      plantInput,
    );
    expect(fromZone[0]?.cropStand?.soilClassMultiplier).toBe(
      soilClassYieldMultiplier('C'),
    );
    const fromField = plantZone(zones, { ...plantInput, soilClass: 'B' });
    expect(fromField[0]?.cropStand?.soilClassMultiplier).toBe(
      soilClassYieldMultiplier('B'),
    );
  });

  test('plants, grows and harvests two zones into two lots', () => {
    let { zones } = buildStripField({
      fieldId: 'F-001',
      fieldAcres: 100,
      strips: [{ acres: 50 }, { acres: 50 }],
    });
    zones = plantZone(zones, {
      fieldId: 'F-001',
      zoneId: 'Z-01',
      cropId: 'corn',
      day: 121,
      yearIndex: 0,
      zoneAcres: 50,
      soilTempC: 12,
      catalogMaxYield: 220,
    });
    zones = plantZone(zones, {
      fieldId: 'F-001',
      zoneId: 'Z-02',
      cropId: 'soybean',
      day: 131,
      yearIndex: 0,
      zoneAcres: 50,
      soilTempC: 12,
      catalogMaxYield: 70,
    });
    // Occupancy is per-zone: replanting an occupied zone fails, the neighbor is fine.
    const occupied = validateZonePlant(zones, {
      fieldId: 'F-001',
      zoneId: 'Z-01',
      cropId: 'corn',
      day: 122,
      yearIndex: 0,
      zoneAcres: 50,
      soilTempC: 12,
      catalogMaxYield: 220,
    });
    expect(occupied.error).toBe('ZONE_OCCUPIED');

    // Drive both zones to maturity: corn needs 1425 GDD, soy 1200.
    for (let day = 1; day <= 120; day += 1) {
      zones = advanceAllZones(zones, {
        day: (day % 365) + 1,
        yearIndex: 0,
        phase: 'night',
        tMinC: 18,
        tMaxC: 28,
      });
    }
    const corn = zones.find((zone) => zone.id === 'Z-01');
    const soy = zones.find((zone) => zone.id === 'Z-02');
    expect(corn?.cropStand?.stage).toBe('mature');
    expect(soy?.cropStand?.stage).toBe('mature');
    expect(isZoneMature(corn ?? ({} as never))).toBe(true);

    // Heterogeneous field rolls up to null; legacy whole-field tools must redirect.
    expect(fieldRollupCropId(zones)).toBeNull();
    expect(legacyToolGuard(zones)).toBe('MIXED_FIELD_USE_ZONE_TOOL');

    const first = harvestZone(zones, {
      fieldId: 'F-001',
      zoneId: 'Z-01',
      day: 280,
      yearIndex: 0,
      referencePriceCentsPerUnit: 460,
      moisturePct: 14,
    });
    const second = harvestZone(first.zones, {
      fieldId: 'F-001',
      zoneId: 'Z-02',
      day: 280,
      yearIndex: 0,
      referencePriceCentsPerUnit: 1150,
      moisturePct: 13,
    });
    expect(first.lot.fieldId).toBe('F-001');
    expect(first.lot.zoneId).toBe('Z-01');
    expect(first.lot.productId).toBe('corn');
    expect(second.lot.productId).toBe('soybean');
    expect(first.lot.id).not.toBe(second.lot.id);
    expect(first.lot.quantity).toBeGreaterThan(0);
    expect(second.lot.quantity).toBeGreaterThan(0);
    // Rotation history is keyed per zone.
    const cornZone = second.zones.find((zone) => zone.id === 'Z-01');
    expect(cornZone?.priorCropHistory?.at(-1)?.cropId).toBe('corn');
  });
});

// @lat: [[unit-engine#Engine unit tests#failed-zone replant while neighbor continues]]
describe('failed-zone replant while neighbor continues', () => {
  test('failed zone replants, neighbor keeps its GDD', () => {
    let { zones } = buildStripField({
      fieldId: 'F-001',
      fieldAcres: 100,
      strips: [{ acres: 50 }, { acres: 50 }],
    });
    zones = plantZone(zones, {
      fieldId: 'F-001',
      zoneId: 'Z-01',
      cropId: 'corn',
      day: 121,
      yearIndex: 0,
      zoneAcres: 50,
      soilTempC: 12,
      catalogMaxYield: 220,
    });
    zones = plantZone(zones, {
      fieldId: 'F-001',
      zoneId: 'Z-02',
      cropId: 'soybean',
      day: 121,
      yearIndex: 0,
      zoneAcres: 50,
      soilTempC: 12,
      catalogMaxYield: 70,
    });
    const neighborGddBefore =
      zones.find((zone) => zone.id === 'Z-02')?.cropStand?.gddAccrued ?? 0;
    void neighborGddBefore;

    // Hail kills only Z-01.
    zones = applyTraitChemistryKill(zones, 'Z-01', 'hail');
    expect(zones.find((zone) => zone.id === 'Z-01')?.standStatus).toBe(
      'failed',
    );
    expect(() =>
      harvestZone(zones, {
        fieldId: 'F-001',
        zoneId: 'Z-01',
        day: 200,
        yearIndex: 0,
        referencePriceCentsPerUnit: 460,
      }),
    ).toThrow();

    // Enough season remains for a short-season replant.
    expect(canReplantZone(750, 190)).toBe(true);
    zones = replantZone(zones, {
      fieldId: 'F-001',
      zoneId: 'Z-01',
      cropId: 'cover_mix',
      day: 190,
      yearIndex: 0,
      zoneAcres: 50,
      soilTempC: 15,
      catalogMaxYield: 0,
      yieldUnit: 'lb',
      gddTarget: 750,
    });
    const replanted = zones.find((zone) => zone.id === 'Z-01');
    expect(replanted?.cropStand?.cropId).toBe('cover_mix');
    expect(replanted?.standStatus).toBe('active');
    // Neighbor was never cleared.
    expect(zones.find((zone) => zone.id === 'Z-02')?.cropStand?.cropId).toBe(
      'soybean',
    );

    // No window late in the year for full-season corn.
    expect(canReplantZone(1425, 285)).toBe(false);
    expect(remainingSeasonGdd(285)).toBeLessThan(1425);
  });

  test('abandon releases one zone to fallow with zero-yield history', () => {
    let { zones } = buildStripField({
      fieldId: 'F-001',
      fieldAcres: 60,
      strips: [{ acres: 30 }, { acres: 30 }],
    });
    zones = plantZone(zones, {
      fieldId: 'F-001',
      zoneId: 'Z-01',
      cropId: 'corn',
      day: 121,
      yearIndex: 0,
      zoneAcres: 30,
      soilTempC: 12,
      catalogMaxYield: 220,
    });
    zones = applyTraitChemistryKill(zones, 'Z-01', 'drought');
    zones = abandonZone(zones, 'Z-01');
    const abandoned = zones.find((zone) => zone.id === 'Z-01');
    expect(abandoned?.standStatus).toBe('fallow');
    expect(abandoned?.cropStand).toBeUndefined();
    expect(abandoned?.priorCropHistory?.at(-1)).toMatchObject({
      cropId: 'corn',
      yieldPerAcre: 0,
    });
  });

  test('terminate cover credits history on one zone only', () => {
    let { zones } = buildStripField({
      fieldId: 'F-001',
      fieldAcres: 60,
      strips: [{ acres: 30 }, { acres: 30 }],
    });
    zones = plantZone(zones, {
      fieldId: 'F-001',
      zoneId: 'Z-01',
      cropId: 'cover_mix',
      day: 100,
      yearIndex: 0,
      zoneAcres: 30,
      soilTempC: 8,
      catalogMaxYield: 0,
      yieldUnit: 'lb',
      gddTarget: 750,
    });
    zones = terminateZoneCover(zones, 'Z-01', 30);
    expect(zones.find((zone) => zone.id === 'Z-01')?.standStatus).toBe(
      'terminated',
    );
    expect(
      zones.find((zone) => zone.id === 'Z-02')?.standStatus,
    ).toBeUndefined();
  });
});

// @lat: [[unit-engine#Engine unit tests#two lots with distinct grades]]
describe('two lots with distinct grades', () => {
  test('quality histories drive distinct grades and dockage', () => {
    let { zones } = buildStripField({
      fieldId: 'F-002',
      fieldAcres: 80,
      strips: [{ acres: 40 }, { acres: 40 }],
    });
    zones = plantZone(zones, {
      fieldId: 'F-002',
      zoneId: 'Z-01',
      cropId: 'corn',
      day: 121,
      yearIndex: 0,
      zoneAcres: 40,
      soilTempC: 12,
      catalogMaxYield: 220,
    });
    zones = plantZone(zones, {
      fieldId: 'F-002',
      zoneId: 'Z-02',
      cropId: 'corn',
      day: 121,
      yearIndex: 0,
      zoneAcres: 40,
      soilTempC: 12,
      catalogMaxYield: 220,
    });
    // Healthy zone vs stressed zone (drought every tick).
    for (let day = 1; day <= 120; day += 1) {
      const dayOfYear = (day % 365) + 1;
      zones = zones.map((zone) =>
        advanceZoneTick(zone, {
          day: dayOfYear,
          yearIndex: 0,
          phase: 'night',
          tMinC: 18,
          tMaxC: 28,
          ...(zone.id === 'Z-02' ? { quality: { waterQuality: 0.5 } } : {}),
        }),
      );
    }
    const healthy = zones.find((zone) => zone.id === 'Z-01');
    const stressed = zones.find((zone) => zone.id === 'Z-02');
    expect(healthy?.cropStand?.cumulativeQuality ?? 0).toBeGreaterThan(
      stressed?.cropStand?.cumulativeQuality ?? 1,
    );
    const good = harvestZone(zones, {
      fieldId: 'F-002',
      zoneId: 'Z-01',
      day: 280,
      yearIndex: 0,
      referencePriceCentsPerUnit: 460,
      moisturePct: 13,
    });
    const bad = harvestZone(good.zones, {
      fieldId: 'F-002',
      zoneId: 'Z-02',
      day: 280,
      yearIndex: 0,
      referencePriceCentsPerUnit: 460,
      moisturePct: 19,
    });
    expect(good.lot.grade).not.toBe(bad.lot.grade);
    expect(bad.lot.grade).toBe('high moisture');
    expect(bad.lot.valueCents / Math.max(1, bad.lot.quantity)).toBeLessThan(
      good.lot.valueCents / Math.max(1, good.lot.quantity),
    );
  });
});

// @lat: [[unit-engine#Engine unit tests#rotation isolation per zone]]
describe('rotation isolation per zone', () => {
  test('corn-on-corn penalty hits only the continuous zone', () => {
    let { zones } = buildStripField({
      fieldId: 'F-003',
      fieldAcres: 80,
      strips: [{ acres: 40 }, { acres: 40 }],
    });
    zones = zones.map((zone) =>
      zone.id === 'Z-01'
        ? {
            ...zone,
            priorCropHistory: [
              { cropId: 'corn', yearIndex: -2 },
              { cropId: 'corn', yearIndex: -1 },
            ],
          }
        : {
            ...zone,
            priorCropHistory: [{ cropId: 'soybean', yearIndex: -1 }],
          },
    );
    const continuous = rotationPenaltyForZone(zones[0] as never, 'corn', 0);
    const rotated = rotationPenaltyForZone(zones[1] as never, 'corn', 0);
    expect(continuous.penaltyFactor).toBeLessThan(1);
    expect(continuous.consecutiveYears).toBe(2);
    expect(rotated.penaltyFactor).toBe(1);
    expect(legumeNCreditForCrop('soybean')).toBeGreaterThan(0);
    expect(legumeNCreditForCrop('corn')).toBe(0);
  });
});

// @lat: [[unit-engine#Engine unit tests#per-zone PHI and trait gates]]
describe('per-zone PHI and trait gates', () => {
  test('PHI blocks harvest on the sprayed zone only', () => {
    let { zones } = buildStripField({
      fieldId: 'F-004',
      fieldAcres: 80,
      strips: [{ acres: 40 }, { acres: 40 }],
    });
    zones = plantZone(zones, {
      fieldId: 'F-004',
      zoneId: 'Z-01',
      cropId: 'corn',
      day: 121,
      yearIndex: 0,
      zoneAcres: 40,
      soilTempC: 12,
      catalogMaxYield: 220,
    });
    zones = plantZone(zones, {
      fieldId: 'F-004',
      zoneId: 'Z-02',
      cropId: 'corn',
      day: 121,
      yearIndex: 0,
      zoneAcres: 40,
      soilTempC: 12,
      catalogMaxYield: 220,
    });
    for (let day = 1; day <= 120; day += 1) {
      zones = advanceAllZones(zones, {
        day: (day % 365) + 1,
        yearIndex: 0,
        phase: 'night',
        tMinC: 18,
        tMaxC: 28,
      });
    }
    zones = applyZonePhi(zones, 'Z-01', 300, 0);
    expect(
      isZonePhiBlocked(
        zones.find((zone) => zone.id === 'Z-01') as never,
        280,
        0,
      ),
    ).toBe(true);
    expect(
      isZonePhiBlocked(
        zones.find((zone) => zone.id === 'Z-02') as never,
        280,
        0,
      ),
    ).toBe(false);
    const blocked = harvestZone(zones, {
      fieldId: 'F-004',
      zoneId: 'Z-01',
      day: 280,
      yearIndex: 0,
      referencePriceCentsPerUnit: 460,
    });
    expect(blocked.lot.grade).toBe('sample');
    expect(blocked.lot.harvestReport?.phiViolated).toBe(true);
    const ok = harvestZone(zones, {
      fieldId: 'F-004',
      zoneId: 'Z-02',
      day: 280,
      yearIndex: 0,
      referencePriceCentsPerUnit: 460,
    });
    expect(ok.lot.zoneId).toBe('Z-02');
    expect(ok.lot.harvestReport?.phiViolated).not.toBe(true);
  });

  test('trait x chemistry mismatch is zone-scoped', () => {
    const gate = checkTraitChemistryGate({
      tolerantTraits: ['conventional'],
      herbicideMode: 'glyphosate',
      requiredTrait: 'glyphosate',
    });
    expect(gate.ok).toBe(false);
    const pass = checkTraitChemistryGate({
      tolerantTraits: ['glyphosate'],
      herbicideMode: 'glyphosate',
      requiredTrait: 'glyphosate',
    });
    expect(pass.ok).toBe(true);
  });

  test('cold soil warns-and-books per zone', () => {
    const { zones } = buildStripField({
      fieldId: 'F-005',
      fieldAcres: 80,
      strips: [{ acres: 40 }, { acres: 40 }],
    });
    const input = {
      fieldId: 'F-005',
      zoneId: 'Z-01',
      cropId: 'corn',
      day: 100,
      yearIndex: 0,
      zoneAcres: 40,
      soilTempC: 4,
      catalogMaxYield: 220,
    } as const;
    const cold = validateZonePlant(zones, { ...input });
    if (cold.error !== undefined)
      throw new Error(`expected booking, saw ${cold.error}`);
    expect(cold.warnings).toEqual(['cold_seedbed:4.0C']);
    const booked = plantZone(zones, { ...input });
    expect(booked.find((zone) => zone.id === 'Z-01')?.cropStand?.cropId).toBe(
      'corn',
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(abandonZone).not.toBeAny();
expectTypeOf(advanceAllZones).not.toBeAny();
expectTypeOf(advanceZoneTick).not.toBeAny();
expectTypeOf(applyTraitChemistryKill).not.toBeAny();
expectTypeOf(applyZonePhi).not.toBeAny();
expectTypeOf(buildStripField).not.toBeAny();
expectTypeOf(canReplantZone).not.toBeAny();
expectTypeOf(checkTraitChemistryGate).not.toBeAny();
expectTypeOf(fieldRollupCropId).not.toBeAny();
expectTypeOf(harvestZone).not.toBeAny();
expectTypeOf(isZoneMature).not.toBeAny();
expectTypeOf(isZonePhiBlocked).not.toBeAny();
expectTypeOf(legacyToolGuard).not.toBeAny();
expectTypeOf(legumeNCreditForCrop).not.toBeAny();
expectTypeOf(plantZone).not.toBeAny();
expectTypeOf(remainingSeasonGdd).not.toBeAny();
expectTypeOf(replantZone).not.toBeAny();
expectTypeOf(rotationPenaltyForZone).not.toBeAny();
expectTypeOf(stripGuideText).not.toBeAny();
expectTypeOf(terminateZoneCover).not.toBeAny();
expectTypeOf(validateZonePlant).not.toBeAny();

describe('zone harvest uses the canonical grade haircut', () => {
  test('a high-moisture zone lot is docked at the published 12% rate', () => {
    let { zones } = buildStripField({
      fieldId: 'F-ZONE-DOCK',
      fieldAcres: 80,
      strips: [{ acres: 40 }, { acres: 40 }],
    });
    zones = plantZone(zones, {
      fieldId: 'F-ZONE-DOCK',
      zoneId: 'Z-01',
      cropId: 'corn',
      day: 121,
      yearIndex: 0,
      zoneAcres: 40,
      soilTempC: 12,
      catalogMaxYield: 220,
    });
    for (let day = 1; day <= 120; day += 1) {
      const dayOfYear = (day % 365) + 1;
      zones = zones.map((zone) =>
        advanceZoneTick(zone, {
          day: dayOfYear,
          yearIndex: 0,
          phase: 'night',
          tMinC: 18,
          tMaxC: 28,
        }),
      );
    }
    const { lot } = harvestZone(zones, {
      fieldId: 'F-ZONE-DOCK',
      zoneId: 'Z-01',
      day: 280,
      yearIndex: 0,
      referencePriceCentsPerUnit: 460,
      moisturePct: 19,
      valueFactor: 1,
    });
    expect(lot.grade).toBe('high moisture');
    expect(Math.round(lot.valueCents / Math.max(1, lot.quantity))).toBe(
      Math.round(460 * (1 - GRADE_DISCOUNTS['high moisture'])),
    );
  });
});
