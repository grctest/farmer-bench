/** Pest pressure. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { CROP_PROTECTION_LABELS } from '../../../src/farmbench/engine/application-constraints.ts';
import {
  advancePestPressure,
  PEST_PROFILES,
  type PestProfile,
  pestLossBand,
  pestQuality,
  projectResistanceTrajectory,
} from '../../../src/farmbench/engine/pests.ts';

// @lat: [[unit-engine#Engine unit tests#pest pressure]]
describe('pest pressure', () => {
  test('untreated pressure grows', () => {
    const next = advancePestPressure(
      { weeds: 0.1, insects: 0.1, disease: 0.1 },
      {
        untreatedWeedGrowth: 0.1,
        untreatedInsectGrowth: 0.1,
        untreatedDiseaseGrowth: 0.1,
        herbicideEfficacy: 0,
        insecticideEfficacy: 0,
        fungicideEfficacy: 0,
      },
    );
    expect(next.weeds).toBeCloseTo(0.2);
    expect(pestQuality(next)).toBeLessThan(1);
  });

  test('effective treatment suppresses growth', () => {
    const next = advancePestPressure(
      { weeds: 0.1, insects: 0.1, disease: 0.1 },
      {
        untreatedWeedGrowth: 0.1,
        untreatedInsectGrowth: 0.1,
        untreatedDiseaseGrowth: 0.1,
        herbicideEfficacy: 1,
        insecticideEfficacy: 1,
        fungicideEfficacy: 1,
      },
    );
    expect(next.weeds).toBe(0.1);
  });
});

// @lat: [[unit-engine#Engine unit tests#untreated-vs-treated loss bands (M5-08)]]
describe('untreated-vs-treated loss bands (M5-08)', () => {
  /** Reference crop values (ceiling x packet gate price), cents/acre. */
  const CROP_VALUES: Readonly<Record<string, number>> = {
    corn: 220 * 460,
    soybean: 70 * 1150,
    winter_wheat: 80 * 600,
    potato: 550 * 1200,
  };

  /** Looks up a pest profile by id, failing loudly on typos. */
  function profile(id: string): PestProfile {
    const found = PEST_PROFILES[id];
    if (found === undefined) throw new Error(`unknown pest profile ${id}`);
    return found;
  }

  test('loss bands split untreated, treated and preventable loss', () => {
    const rootworm = pestLossBand({
      profile: profile('corn_rootworm'),
      cropValueCentsPerAcre: CROP_VALUES['corn'] as number,
    });
    expect(rootworm.untreatedLossPct).toBe(0.25);
    expect(rootworm.treatedLossPct).toBe(0.0625);
    expect(rootworm.preventableLossPct).toBe(0.1875);
    expect(rootworm.untreatedLossCentsPerAcre).toBe(25300);
    expect(rootworm.treatedLossCentsPerAcre).toBe(6325);
    expect(rootworm.netBenefitCentsPerAcre).toBe(16375);

    const blight = pestLossBand({
      profile: profile('potato_late_blight'),
      cropValueCentsPerAcre: CROP_VALUES['potato'] as number,
    });
    expect(blight.untreatedLossPct).toBe(0.5);
    expect(blight.treatedLossPct).toBe(0.15);
    expect(blight.netBenefitCentsPerAcre).toBe(226800);
  });

  test('every profile band is internally consistent', () => {
    for (const profile of Object.values(PEST_PROFILES)) {
      const value =
        profile.cropIds?.includes('soybean') === true
          ? (CROP_VALUES['soybean'] as number)
          : profile.cropIds?.includes('potato') === true
            ? (CROP_VALUES['potato'] as number)
            : profile.cropIds?.includes('winter_wheat') === true
              ? (CROP_VALUES['winter_wheat'] as number)
              : (CROP_VALUES['corn'] as number);
      const band = pestLossBand({ profile, cropValueCentsPerAcre: value });
      expect(band.preventableLossPct).toBeCloseTo(
        band.untreatedLossPct - band.treatedLossPct,
        10,
      );
      expect(band.netBenefitCentsPerAcre).toBe(
        band.untreatedLossCentsPerAcre -
          band.treatedLossCentsPerAcre -
          band.treatmentCostCentsPerAcre,
      );
      expect(band.treatedLossPct).toBeLessThanOrEqual(band.untreatedLossPct);
    }
  });

  test('partial pressure scales the whole band', () => {
    const full = pestLossBand({
      profile: profile('waterhemp'),
      cropValueCentsPerAcre: CROP_VALUES['corn'] as number,
    });
    const half = pestLossBand({
      profile: profile('waterhemp'),
      cropValueCentsPerAcre: CROP_VALUES['corn'] as number,
      pressure: 0.5,
    });
    expect(half.untreatedLossPct).toBeCloseTo(full.untreatedLossPct / 2, 10);
    expect(half.preventableLossPct).toBeCloseTo(
      full.preventableLossPct / 2,
      10,
    );
  });

  test('resistance compounds under repeated same-mode use', () => {
    // Three same-mode uses per season: season 1 adds 0.1 + 0.2, then caps at 1.
    expect(
      projectResistanceTrajectory({ seasons: 3, sameModeUsesPerSeason: 3 }),
    ).toEqual([0.3, 1, 1]);
    // Clean rotation never trips the penalty.
    expect(
      projectResistanceTrajectory({ seasons: 3, sameModeUsesPerSeason: 0 }),
    ).toEqual([0, 0, 0]);
    // Chronic under-dosing selects faster than full-rate use.
    const fullRate = projectResistanceTrajectory({
      seasons: 2,
      sameModeUsesPerSeason: 2,
    });
    const underDosed = projectResistanceTrajectory({
      seasons: 2,
      sameModeUsesPerSeason: 2,
      underDosed: true,
    });
    expect(underDosed[1]).toBeGreaterThan(fullRate[1] as number);
    expect(() => projectResistanceTrajectory({ seasons: -1 })).toThrow(
      RangeError,
    );
  });

  test('every catalog protection SKU carries a label (M5-17)', async () => {
    const catalog = await loadCatalogBundle();
    const protection = catalog.products.products.filter(
      (product) => product.category === 'crop_protection',
    );
    expect(protection.length).toBeGreaterThan(0);
    for (const product of protection) {
      expect(
        CROP_PROTECTION_LABELS[product.id],
        `${product.id} has a published label`,
      ).toBeDefined();
    }
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(CROP_PROTECTION_LABELS).not.toBeAny();
expectTypeOf(PEST_PROFILES).not.toBeAny();
expectTypeOf(advancePestPressure).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(pestLossBand).not.toBeAny();
expectTypeOf(pestQuality).not.toBeAny();
expectTypeOf(projectResistanceTrajectory).not.toBeAny();
