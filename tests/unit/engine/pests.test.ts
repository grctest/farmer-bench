/** Pest pressure. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { CROP_PROTECTION_LABELS } from '../../../src/farmbench/engine/application-constraints.ts';
import {
  advancePestPressure,
  advancePestPressureAccumulator,
  createPestPressureAccumulator,
  cropSprayWindowAlert,
  PEST_MAX_DAILY_ACCRUAL_BASIS_POINTS,
  PEST_PRESSURE_CAP_BASIS_POINTS,
  PEST_PROFILES,
  type PestProfile,
  type PestUpdate,
  pestAccumulatorPressure,
  pestGraduatedLossShare,
  pestLossBand,
  pestPressureIncidentView,
  pestQuality,
  pestScoutingAccumulatedPressure,
  pestSettledValueFactor,
  pestSettlementEconomics,
  projectResistanceTrajectory,
  sclerotiniaAffectsCrop,
  sclerotiniaHostCropIds,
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
    // Three same-mode uses per season, but the streak resets each season:
    // season 1 adds 0.1 + 0.2, season 2 adds 0.1 + 0.2, season 3 the same.
    expect(
      projectResistanceTrajectory({ seasons: 3, sameModeUsesPerSeason: 3 }),
    ).toEqual([0.3, 0.6, 0.9]);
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

// @lat: [[unit-engine#Engine unit tests#pest pressure]]
describe('bounded consecutive-day pest pressure', () => {
  function update(growth = 0.1): PestUpdate {
    return {
      untreatedWeedGrowth: growth,
      untreatedInsectGrowth: growth,
      untreatedDiseaseGrowth: growth,
      herbicideEfficacy: 0,
      insecticideEfficacy: 0,
      fungicideEfficacy: 0,
    };
  }

  test('per-day accrual is clamped to the published cap', () => {
    const next = advancePestPressureAccumulator(
      createPestPressureAccumulator(),
      update(10),
      { day: 1 },
    );
    expect(next.weedsBasisPoints).toBe(PEST_MAX_DAILY_ACCRUAL_BASIS_POINTS);
    expect(pestAccumulatorPressure(next).weeds).toBe(0.25);
  });

  test('pressure saturates at the published cap', () => {
    let accumulator = createPestPressureAccumulator();
    for (let day = 1; day <= 200; day += 1) {
      accumulator = advancePestPressureAccumulator(accumulator, update(1), {
        day,
      });
    }
    expect(accumulator.weedsBasisPoints).toBe(PEST_PRESSURE_CAP_BASIS_POINTS);
    expect(pestAccumulatorPressure(accumulator).weeds).toBe(1);
  });

  test('consecutive days accumulate then reset when treatment halts growth', () => {
    let accumulator = createPestPressureAccumulator();
    accumulator = advancePestPressureAccumulator(accumulator, update(), {
      day: 1,
    });
    accumulator = advancePestPressureAccumulator(accumulator, update(), {
      day: 2,
    });
    expect(accumulator.consecutiveDays).toBe(2);
    accumulator = advancePestPressureAccumulator(
      accumulator,
      {
        ...update(),
        herbicideEfficacy: 1,
        insecticideEfficacy: 1,
        fungicideEfficacy: 1,
      },
      { day: 3 },
    );
    expect(accumulator.consecutiveDays).toBe(0);
  });

  test('incident view posts bounded losses with their day', () => {
    let accumulator = createPestPressureAccumulator();
    expect(pestPressureIncidentView(accumulator).lossPosted).toBe(false);
    accumulator = advancePestPressureAccumulator(accumulator, update(1), {
      day: 10,
      yearIndex: 1,
    });
    const view = pestPressureIncidentView(accumulator);
    expect(view.lossPosted).toBe(true);
    expect(view.lastLossDay).toBe(10);
    expect(view.lastLossAbsoluteDay).toBe(375);
    expect(view.lossCount).toBe(1);
  });

  test('loss share is graduated across published bands', () => {
    expect(pestGraduatedLossShare(0)).toBe(0.25);
    expect(pestGraduatedLossShare(2)).toBe(0.5);
    expect(pestGraduatedLossShare(5)).toBe(0.75);
    expect(pestGraduatedLossShare(10)).toBe(1);
    expect(pestGraduatedLossShare(10)).toBeGreaterThan(
      pestGraduatedLossShare(0) as number,
    );
  });

  test('settled value factor delegates to the graduated economics authority', () => {
    const profile = PEST_PROFILES['corn_rootworm'];
    if (profile === undefined) throw new Error('missing profile');
    const factor = pestSettledValueFactor({ profile, pressure: 1 });
    expect(factor).toBe(
      pestSettlementEconomics({
        profile,
        pressure: 1,
        cropValueCentsPerAcre: 1,
      }).valueFactor,
    );
    expect(factor).toBe(0.75);
    expect(
      pestSettledValueFactor({ profile, pressure: 1, consecutiveDays: 0 }),
    ).toBeGreaterThan(factor);
    expect(() =>
      pestSettledValueFactor({ profile, pressure: Number.NaN }),
    ).toThrow(RangeError);
  });

  test('direct daily advance stays bounded', () => {
    const next = advancePestPressure(
      { weeds: 0, insects: 0, disease: 0 },
      update(10),
    );
    expect(next.weeds).toBe(PEST_MAX_DAILY_ACCRUAL_BASIS_POINTS / 10_000);
  });

  test('spray-window alert copy stays in player language', () => {
    const alert = cropSprayWindowAlert({
      cropId: 'potato',
      fieldId: 'F-001',
      floweringDay: 200,
      currentDay: 195,
      pressure: 0.5,
    });
    if (alert === null) throw new TypeError('expected a spray window alert');
    expect(alert.message).not.toContain('spray_field');
    expect(alert.message).toContain('treat before the window closes');
    expect(alert.enablingTool).toBe('spray_field');
  });

  test('the shared Sclerotinia profile reaches every host crop', () => {
    expect(sclerotiniaHostCropIds()).toEqual(['dry_bean', 'sunflower']);
    expect(sclerotiniaAffectsCrop('dry_bean')).toBe(true);
    expect(sclerotiniaAffectsCrop('sunflower')).toBe(true);
    expect(sclerotiniaAffectsCrop('corn')).toBe(false);
    expect(sclerotiniaAffectsCrop(undefined)).toBe(false);
  });

  test('scouting pressure is a bounded recent peak', () => {
    const history = [
      { yearIndex: 0, day: 1, pressure: 0.9 },
      { yearIndex: 0, day: 3, pressure: 0.4 },
      { yearIndex: 0, day: 20, pressure: 0.1 },
    ];
    expect(pestScoutingAccumulatedPressure(history)).toBe(0.1);
    expect(pestScoutingAccumulatedPressure(history.slice(0, 2))).toBe(0.9);
    expect(pestScoutingAccumulatedPressure([])).toBe(0);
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
