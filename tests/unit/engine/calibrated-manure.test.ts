/** Calibrated manure/NMP rules from Plan 29 batch 2. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  calculateManureNutrients,
  MANURE_INCORPORATION_LOSS,
  MANURE_NUTRIENT_UNITS,
  MANURE_PROFILE_BANDS,
  MANURE_SETBACK_FT,
  MANURE_WINTER_RULES,
  manureSetbackCheck,
  manureSetbackMetres,
  manureVolatilizationLossFraction,
  manureWinterSpreadAssessment,
  validateManureApplicationRecordUnits,
  validateManureProfile,
} from '../../../src/farmbench/engine/manure-application.ts';
import {
  calendarMonthForCropYearDay,
  MMP_CALIBRATED_FRAMEWORK,
  mmpAnniversaryMonthDue,
  mmpConstructionPermitFeeCents,
  mmpPIndexUpdateDue,
  mmpSoilSamplesRequired,
  mmpSoilTestDue,
  syntheticNmpThresholdEnforcementStatus,
} from '../../../src/farmbench/engine/manure-management.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { withManureSpreader } from '../../helpers/manure-spreader.ts';

// @lat: [[unit-engine#Engine unit tests#calibrated manure and NMP rules (Plan 29 batch 2)]]
describe('calibrated manure and NMP rules (Plan 29 batch 2)', () => {
  test('manure profiles carry calibrated units, nutrients and first-year N bands', () => {
    expect(Object.keys(MANURE_PROFILE_BANDS)).toEqual([
      'swine_liquid_pit',
      'beef_solid_feedlot',
      'dairy_liquid_slurry',
      'poultry_dry_litter',
    ]);
    expect(MANURE_NUTRIENT_UNITS.thousand_gallons).toBe('lb/1,000 gal');
    expect(MANURE_NUTRIENT_UNITS.short_ton).toBe('lb/ton');
    expect(MANURE_PROFILE_BANDS.swine_liquid_pit.nitrogenLb.value).toBe(50);
    expect(
      MANURE_PROFILE_BANDS.swine_liquid_pit.yearOneNitrogenAvailabilityPct,
    ).toEqual({ min: 90, max: 100 });
    expect(MANURE_PROFILE_BANDS.beef_solid_feedlot.nitrogenLb.value).toBe(15);
    expect(
      MANURE_PROFILE_BANDS.beef_solid_feedlot.yearOneNitrogenAvailabilityPct,
    ).toEqual({ min: 30, max: 40 });
    expect(MANURE_PROFILE_BANDS.dairy_liquid_slurry.nitrogenLb.value).toBe(24);
    expect(
      MANURE_PROFILE_BANDS.dairy_liquid_slurry.yearOneNitrogenAvailabilityPct,
    ).toEqual({ min: 50, max: 60 });
    expect(MANURE_PROFILE_BANDS.poultry_dry_litter.nitrogenLb.value).toBe(60);
    expect(
      MANURE_PROFILE_BANDS.poultry_dry_litter.yearOneNitrogenAvailabilityPct,
    ).toEqual({ min: 70, max: 80 });
    for (const id of Object.keys(MANURE_PROFILE_BANDS)) {
      expect(validateManureProfile(id).valid).toBe(true);
    }
    expect(validateManureProfile('unknown').issues).toContain(
      'unknown_manure_profile:unknown',
    );
  });

  test('manure application records are validated for units and mass balance', () => {
    const calculation = calculateManureNutrients({
      speciesId: 'swine',
      manureKg: 3_785.411784,
      acres: 10,
      fieldAcres: 10,
      applicationMethod: 'surface_broadcast',
    });
    if (calculation === null) throw new Error('missing swine profile');
    const valid = validateManureApplicationRecordUnits({
      manureProfileId: calculation.profileId,
      totalNitrogenLb: calculation.totalNitrogenLb,
      yearOneAvailableNitrogenLb: calculation.yearOneAvailableNitrogenLb,
      volatilizedNitrogenLb: calculation.volatilizedNitrogenLb,
      appliedNitrogenLb: calculation.appliedNitrogenLb,
      acres: 10,
      appliedNitrogenLbPerAcre: calculation.appliedNitrogenLbPerAcre,
      phosphorusP2o5Lb: calculation.phosphorusP2o5Lb,
      phosphorusP2o5LbPerAcre: calculation.phosphorusP2o5LbPerAcre,
      potassiumK2oLb: calculation.potassiumK2oLb,
      potassiumK2oLbPerAcre: calculation.potassiumK2oLbPerAcre,
      efficacyFactor: 1,
    });
    expect(valid).toEqual([]);
    expect(
      validateManureApplicationRecordUnits({
        manureProfileId: calculation.profileId,
        totalNitrogenLb: calculation.totalNitrogenLb,
        yearOneAvailableNitrogenLb: calculation.yearOneAvailableNitrogenLb,
        volatilizedNitrogenLb: calculation.volatilizedNitrogenLb,
        appliedNitrogenLb: calculation.appliedNitrogenLb + 1,
        acres: 10,
        appliedNitrogenLbPerAcre: calculation.appliedNitrogenLbPerAcre,
        phosphorusP2o5Lb: calculation.phosphorusP2o5Lb,
        phosphorusP2o5LbPerAcre: calculation.phosphorusP2o5LbPerAcre,
        potassiumK2oLb: calculation.potassiumK2oLb,
        potassiumK2oLbPerAcre: calculation.potassiumK2oLbPerAcre,
      }),
    ).toContain('nitrogen_mass_balance');
  });

  test('incorporation timing selects calibrated volatilization loss bands', () => {
    expect(MANURE_INCORPORATION_LOSS.underFiveHours.defaultPct).toBe(2);
    expect(
      manureVolatilizationLossFraction('immediate_incorporation', 1),
    ).toBeCloseTo(0.02);
    expect(
      manureVolatilizationLossFraction('immediate_incorporation', 12),
    ).toBeCloseTo(0.1);
    expect(
      manureVolatilizationLossFraction('incorporated_within_1_to_4_days'),
    ).toBeCloseTo(0.225);
    expect(
      manureVolatilizationLossFraction('surface_broadcast', 200),
    ).toBeCloseTo(0.4);
    expect(
      manureVolatilizationLossFraction('surface_broadcast', 12),
    ).toBeCloseTo(0.1);
    const injected = calculateManureNutrients({
      speciesId: 'swine',
      manureKg: 3_785.411784,
      acres: 10,
      fieldAcres: 10,
      applicationMethod: 'immediate_incorporation',
      hoursToIncorporation: 1,
    });
    expect(injected?.volatilizedNitrogenLb).toBeCloseTo(50 * 0.95 * 0.02, 10);
    expect(() =>
      manureVolatilizationLossFraction('surface_broadcast', -1),
    ).toThrow(RangeError);
  });

  test('setbacks use 200/50/800 feet with water-class and mitigation rules', () => {
    expect(MANURE_SETBACK_FT.highQualityWaterFt).toBe(200);
    expect(MANURE_SETBACK_FT.outstandingIowaWaterFt).toBe(800);
    expect(MANURE_SETBACK_FT.mitigatedFt).toBe(50);
    expect(manureSetbackMetres({ waterClass: 'high_quality' })).toBeCloseTo(
      60.96,
      10,
    );
    expect(
      manureSetbackMetres({
        waterClass: 'high_quality',
        incorporatedWithin24hSameDate: true,
      }),
    ).toBeCloseTo(15.24, 10);
    expect(
      manureSetbackMetres({
        waterClass: 'high_quality',
        permanentVegetatedBufferFt: 50,
      }),
    ).toBeCloseTo(15.24, 10);
    expect(
      manureSetbackMetres({ waterClass: 'outstanding_iowa_water' }),
    ).toBeCloseTo(243.84, 10);
    expect(manureSetbackMetres({ waterClass: 'ordinary' })).toBe(30);
    expect(
      manureSetbackCheck({
        distanceToWaterM: 40,
        waterClass: 'high_quality',
      }).breach,
    ).toBe(true);
    expect(
      manureSetbackCheck({
        distanceToWaterM: 40,
        waterClass: 'high_quality',
        incorporatedWithin24hSameDate: true,
      }).breach,
    ).toBe(false);
  });

  test('winter rules split snow cover from frozen ground for liquid CFO manure', () => {
    expect(MANURE_WINTER_RULES.appliesTo.minimumCfoAnimalUnits).toBe(500);
    expect(
      manureWinterSpreadAssessment({
        cropYearDay: 300,
        nutrientBasis: 'thousand_gallons',
        animalUnitCapacity: 600,
        snowCoverCm: 12,
      }),
    ).toMatchObject({
      applicable: true,
      prohibited: true,
      reasons: ['snow_covered_ground'],
    });
    expect(
      manureWinterSpreadAssessment({
        cropYearDay: 300,
        nutrientBasis: 'thousand_gallons',
        animalUnitCapacity: 600,
        snowCoverCm: 4,
      }).prohibited,
    ).toBe(false);
    expect(
      manureWinterSpreadAssessment({
        cropYearDay: 340,
        nutrientBasis: 'thousand_gallons',
        animalUnitCapacity: 600,
        groundFrozen: true,
      }).reasons,
    ).toContain('frozen_ground');
    expect(
      manureWinterSpreadAssessment({
        cropYearDay: 300,
        nutrientBasis: 'short_ton',
        animalUnitCapacity: 600,
        snowCoverCm: 12,
      }).applicable,
    ).toBe(false);
    expect(
      manureWinterSpreadAssessment({
        cropYearDay: 300,
        nutrientBasis: 'thousand_gallons',
        animalUnitCapacity: 400,
        snowCoverCm: 12,
      }).prohibited,
    ).toBe(false);
    expect(
      manureWinterSpreadAssessment({
        cropYearDay: 300,
        nutrientBasis: 'thousand_gallons',
        animalUnitCapacity: 600,
        snowCoverCm: 12,
        emergencyDnrVariance: true,
      }).prohibited,
    ).toBe(false);
    expect(() =>
      manureWinterSpreadAssessment({
        cropYearDay: 0,
        nutrientBasis: 'thousand_gallons',
        animalUnitCapacity: 600,
      }),
    ).toThrow(RangeError);
  });

  test('MMP fee calendar, construction fee and retention match the framework', () => {
    expect(MMP_CALIBRATED_FRAMEWORK.cfoAnimalUnitThreshold).toBe(500);
    expect(MMP_CALIBRATED_FRAMEWORK.initialFilingFeeCents).toBe(25_000);
    expect(MMP_CALIBRATED_FRAMEWORK.annualFeeCentsPerAu).toBe(15);
    expect(mmpConstructionPermitFeeCents(999)).toBe(0);
    expect(mmpConstructionPermitFeeCents(1_000)).toBe(25_000);
    expect(mmpPIndexUpdateDue(0, 3)).toBe(false);
    expect(mmpPIndexUpdateDue(0, 4)).toBe(true);
    expect(mmpSoilTestDue(1, 4)).toBe(false);
    expect(mmpSoilTestDue(1, 5)).toBe(true);
    expect(mmpSoilSamplesRequired(0)).toBe(0);
    expect(mmpSoilSamplesRequired(25)).toBe(3);
    expect(MMP_CALIBRATED_FRAMEWORK.recordRetentionYears).toBe(5);
    expect(calendarMonthForCropYearDay(33)).toBe(4);
    expect(mmpAnniversaryMonthDue(33, 4)).toBe(true);
    expect(mmpAnniversaryMonthDue(33, 5)).toBe(false);
    expect(syntheticNmpThresholdEnforcementStatus()).toBe('enforced');
  });

  test('apply_manure exposes the calibrated winter assessment when inputs are supplied', async () => {
    const run = await createRun({ seed: 'calibrated-winter-manure-test' });
    const startingHerd = run.state.livestock[0];
    if (startingHerd === undefined) throw new Error('missing starting herd');
    const herd = {
      ...startingHerd,
      id: 'H-LIQUID-TEST',
      speciesId: 'swine' as typeof startingHerd.speciesId,
      manureKg: 5_000,
    };
    const session = createSession({
      ...run,
      state: withManureSpreader({
        ...run.state,
        clock: clockAtTick(0),
        livestock: [herd],
        extendedSystems: {
          ...run.state.extendedSystems,
          compliance: {
            filings: run.state.extendedSystems?.compliance?.filings ?? 0,
            ...run.state.extendedSystems?.compliance,
            manureFacilities: [
              {
                instanceId: 'MF-TEST-COMMERCIAL',
                facilityId: 'facility_swine_finisher_commercial',
              },
            ],
          },
        },
      }),
    });
    const applied = await invokeTool(session, 'apply_manure', {
      herd_id: herd.id,
      field_id: 'F-001',
      manure_kg: 3_785,
      acres: 5,
      application_method: 'immediate_incorporation',
      hours_to_incorporation: 1,
      animal_unit_capacity: 600,
      snow_cover_cm: 12,
    });
    expect(applied.code).toBe('OK');
    expect(applied.data).toMatchObject({
      winterRuleAssessment: {
        applicable: true,
        prohibited: true,
      },
    });
    expect(
      ((applied.data as { warnings: string[] }).warnings ?? []).some(
        (warning) =>
          warning.startsWith('winter_rule:') &&
          warning.includes('frozen_ground'),
      ),
    ).toBe(true);
  });

  test('apply_manure rejects invalid calibrated winter and setback inputs', async () => {
    const run = await createRun({ seed: 'calibrated-manure-invalid-test' });
    const startingHerd = run.state.livestock[0];
    if (startingHerd === undefined) throw new Error('missing starting herd');
    const herd = {
      ...startingHerd,
      id: 'H-LIQUID-INVALID',
      speciesId: 'swine' as typeof startingHerd.speciesId,
      manureKg: 5_000,
    };
    const session = createSession({
      ...run,
      state: withManureSpreader({
        ...run.state,
        clock: clockAtTick(300 * 4),
        livestock: [herd],
      }),
    });
    const base = {
      herd_id: herd.id,
      field_id: 'F-001',
      manure_kg: 100,
      acres: 5,
      application_method: 'immediate_incorporation',
    };
    expect(
      (
        await invokeTool(session, 'apply_manure', {
          ...base,
          snow_cover_cm: -1,
        })
      ).code,
    ).toBe('VALIDATION_ERROR');
    expect(
      (
        await invokeTool(session, 'apply_manure', {
          ...base,
          water_class: 'ocean',
        })
      ).code,
    ).toBe('VALIDATION_ERROR');
    expect(
      (
        await invokeTool(session, 'apply_manure', {
          ...base,
          ground_frozen: 'yes',
        })
      ).code,
    ).toBe('VALIDATION_ERROR');
  });
});

expectTypeOf(manureWinterSpreadAssessment).not.toBeAny();
expectTypeOf(manureSetbackMetres).not.toBeAny();
expectTypeOf(mmpConstructionPermitFeeCents).not.toBeAny();
