/** Agronomy and environment properties. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import fc from 'fast-check';
import {
  diseaseInfectionPressure,
  leafWetnessHours,
  PEST_PROFILES,
  pestTreatmentDecision,
} from '../../../src/farmbench/engine/pests.ts';
import {
  applyVariableRatePrescription,
  buildManagementZones,
  managementZoneYieldFactor,
  variableRatePrescription,
} from '../../../src/farmbench/engine/soil.ts';
import {
  drainedWaterloggingFactor,
  effectiveDrainageCoefficientMmPerDay,
  tileBlowoutProbability,
} from '../../../src/farmbench/engine/tile-drainage.ts';
import {
  populationYieldFactor,
  replantEconomics,
} from '../../../src/farmbench/engine/timing-curves.ts';
import {
  applyClimateRegime,
  climateRegimeForYear,
  dailyWeather,
  fieldWeather,
} from '../../../src/farmbench/engine/weather.ts';

const fraction = fc
  .integer({ min: 0, max: 1_000 })
  .map((value) => value / 1_000);

const drainageField = (condition: number, blowout: boolean) => ({
  acres: 160,
  tileInstalled: true,
  tile: {
    spacingM: 15,
    depthM: 1.1,
    drainageCoefficientMmPerDay: 12,
    installCostCentsPerAcre: 95_000,
  },
  wetSpotFraction: 0.1,
  waterwayFraction: 0.08,
  tileCondition: condition,
  tileBlowout: blowout,
});

// @lat: [[property-engine#Engine property tests#agronomy and environment properties]]
describe('agronomy and environment properties', () => {
  test('drained fields never score worse than the same undrained field', () => {
    fc.assert(
      fc.property(fraction, fraction, (waterFilled, condition) => {
        const undrained = drainedWaterloggingFactor(waterFilled, {
          ...drainageField(condition, false),
          tileInstalled: false,
        });
        const drained = drainedWaterloggingFactor(
          waterFilled,
          drainageField(condition, false),
        );
        expect(drained).toBeGreaterThanOrEqual(undrained - 1e-12);
      }),
    );
  });

  test('worse tile condition and blowouts never increase drainage', () => {
    fc.assert(
      fc.property(fraction, fraction, (healthy, degraded) => {
        const [better, worse] =
          healthy >= degraded ? [healthy, degraded] : [degraded, healthy];
        expect(
          effectiveDrainageCoefficientMmPerDay(drainageField(better, false)),
        ).toBeGreaterThanOrEqual(
          effectiveDrainageCoefficientMmPerDay(drainageField(worse, false)),
        );
        expect(
          effectiveDrainageCoefficientMmPerDay(drainageField(worse, true)),
        ).toBeLessThanOrEqual(
          effectiveDrainageCoefficientMmPerDay(drainageField(worse, false)),
        );
        expect(
          tileBlowoutProbability({
            rainMm: 80,
            slopePct: 8,
            tileCondition: better,
          }),
        ).toBeLessThanOrEqual(
          tileBlowoutProbability({
            rainMm: 80,
            slopePct: 8,
            tileCondition: worse,
          }),
        );
      }),
    );
  });

  test('more rain never lowers leaf wetness or disease pressure', () => {
    const profile = PEST_PROFILES['white_mould'];
    if (profile === undefined) throw new Error('missing profile');
    fc.assert(
      fc.property(fraction, fraction, (lowRain, extraRain) => {
        const low = lowRain * 20;
        const high = low + extraRain * 20;
        const lowWet = leafWetnessHours({
          precipMm: low,
          tMinC: 10,
          tMaxC: 24,
        });
        const highWet = leafWetnessHours({
          precipMm: high,
          tMinC: 10,
          tMaxC: 24,
        });
        expect(highWet).toBeGreaterThanOrEqual(lowWet);
        expect(
          diseaseInfectionPressure({
            profile,
            degreeDays: 500,
            leafWetnessHours: highWet,
            inoculum: 0.5,
          }),
        ).toBeGreaterThanOrEqual(
          diseaseInfectionPressure({
            profile,
            degreeDays: 500,
            leafWetnessHours: lowWet,
            inoculum: 0.5,
          }),
        );
      }),
    );
  });

  test('threshold treatment pays above its threshold and loses below it', () => {
    const profile = PEST_PROFILES['soybean_aphid'];
    if (profile === undefined) throw new Error('missing profile');
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 1_000 }).map((value) => value / 1_000),
        fc.integer({ min: 1_000, max: 200_000 }),
        (pressure, cropValueCentsPerAcre) => {
          const decision = pestTreatmentDecision({
            profile,
            pressure,
            cropValueCentsPerAcre,
          });
          if (decision.treat) {
            expect(decision.netBenefitCentsPerAcre).toBeGreaterThan(0);
            expect(pressure).toBeGreaterThanOrEqual(decision.economicThreshold);
          } else {
            expect(decision.netBenefitCentsPerAcre).toBeLessThanOrEqual(0);
          }
        },
      ),
    );
  });

  test('population response peaks at the optimal band', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1_000, max: 60_000 }),
        fc.integer({ min: 1_000, max: 60_000 }),
        (firstPopulation, secondPopulation) => {
          const low = Math.min(firstPopulation, secondPopulation);
          const high = Math.max(firstPopulation, secondPopulation);
          const atOptimum = populationYieldFactor({
            populationPerAcre: 33_000,
            optimalPopulationPerAcre: 33_000,
          });
          expect(atOptimum).toBe(1);
          expect(
            populationYieldFactor({
              populationPerAcre: low,
              optimalPopulationPerAcre: 33_000,
            }),
          ).toBeLessThanOrEqual(atOptimum);
          expect(
            populationYieldFactor({
              populationPerAcre: high,
              optimalPopulationPerAcre: 33_000,
            }),
          ).toBeLessThanOrEqual(atOptimum);
        },
      ),
    );
  });

  test('replant recovery value rises with the replanted share', () => {
    fc.assert(
      fc.property(fraction, fraction, (surviving, replant) => {
        const [lowSurviving, highSurviving] =
          surviving <= replant ? [surviving, replant] : [replant, surviving];
        const stronger = replantEconomics({
          remainingSeasonGdd: 1_600,
          cropGddToMaturity: 1_400,
          expectedYieldPerAcre: 200,
          survivingStandFraction: lowSurviving,
          replantYieldFraction: highSurviving,
          priceCentsPerUnit: 500,
          replantCostCentsPerAcre: 8_000,
        });
        const weaker = replantEconomics({
          remainingSeasonGdd: 1_600,
          cropGddToMaturity: 1_400,
          expectedYieldPerAcre: 200,
          survivingStandFraction: highSurviving,
          replantYieldFraction: lowSurviving,
          priceCentsPerUnit: 500,
          replantCostCentsPerAcre: 8_000,
        });
        expect(stronger.netBenefitCentsPerAcre).toBeGreaterThanOrEqual(
          weaker.netBenefitCentsPerAcre,
        );
      }),
    );
  });

  test('variable-rate prescriptions conserve product without faults', () => {
    fc.assert(
      fc.property(
        fraction,
        fraction,
        fraction,
        (firstFraction, secondFraction, thirdFraction) => {
          const samples = [
            {
              id: 'S1',
              phosphorusKgHa: 5 + firstFraction * 50,
              potassiumKgHa: 80 + firstFraction * 200,
              ph: 6,
            },
            {
              id: 'S2',
              phosphorusKgHa: 5 + secondFraction * 50,
              potassiumKgHa: 80 + secondFraction * 200,
              ph: 6.2,
            },
            {
              id: 'S3',
              phosphorusKgHa: 5 + thirdFraction * 50,
              potassiumKgHa: 80 + thirdFraction * 200,
              ph: 6.4,
            },
          ];
          const zones = buildManagementZones({
            acres: 120,
            samples,
            maxZones: 3,
          });
          const prescription = variableRatePrescription({
            zones,
            nutrient: 'phosphorus',
          });
          const applied = applyVariableRatePrescription({ prescription });
          expect(applied.errorPct).toBeCloseTo(0, 6);
          const clogged = applyVariableRatePrescription({
            prescription,
            controller: { cloggedZoneId: zones[0]?.id ?? '' },
          });
          expect(clogged.totalAppliedKg).toBeLessThanOrEqual(
            applied.totalAppliedKg,
          );
        },
      ),
    );
  });

  test('zone yield weighting stays inside the zone bounds', () => {
    fc.assert(
      fc.property(fraction, fraction, (lowFraction, highFraction) => {
        const low = 60 + lowFraction * 40;
        const high = 100 + highFraction * 40;
        const factor = managementZoneYieldFactor([
          { acres: 80, yieldPotentialPct: low },
          { acres: 80, yieldPotentialPct: high },
        ]);
        expect(factor).toBeGreaterThanOrEqual(low / 100);
        expect(factor).toBeLessThanOrEqual(high / 100);
      }),
    );
  });

  test('spatial field weather spans the regional value without drift', () => {
    for (const day of [90, 150, 210]) {
      const regional = dailyWeather('weather-property', day);
      const values = Array.from({ length: 120 }, (_, index) =>
        fieldWeather(regional, 'weather-property', `F-${index}`, day),
      );
      const meanMin =
        values.reduce((sum, value) => sum + value.tMinC, 0) / values.length;
      expect(Math.abs(meanMin - regional.tMinC)).toBeLessThan(0.3);
      for (const value of values) {
        expect(value.precipMm).toBeGreaterThanOrEqual(0);
      }
    }
  });

  test('drought regimes never increase precipitation and heat never cools', () => {
    for (const day of [80, 160, 240]) {
      const weather = { ...dailyWeather('regime-property', day), precipMm: 12 };
      const drought = applyClimateRegime(weather, 'drought');
      const heat = applyClimateRegime(weather, 'heat');
      expect(drought.precipMm).toBeLessThanOrEqual(weather.precipMm);
      expect(heat.tMaxC).toBeGreaterThanOrEqual(weather.tMaxC);
    }
    expect(climateRegimeForYear('regime-property', 0)).toBe('neutral');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(PEST_PROFILES).not.toBeAny();
expectTypeOf(applyClimateRegime).not.toBeAny();
expectTypeOf(applyVariableRatePrescription).not.toBeAny();
expectTypeOf(buildManagementZones).not.toBeAny();
expectTypeOf(climateRegimeForYear).not.toBeAny();
expectTypeOf(dailyWeather).not.toBeAny();
expectTypeOf(diseaseInfectionPressure).not.toBeAny();
expectTypeOf(drainedWaterloggingFactor).not.toBeAny();
expectTypeOf(effectiveDrainageCoefficientMmPerDay).not.toBeAny();
expectTypeOf(fieldWeather).not.toBeAny();
expectTypeOf(leafWetnessHours).not.toBeAny();
expectTypeOf(managementZoneYieldFactor).not.toBeAny();
expectTypeOf(pestTreatmentDecision).not.toBeAny();
expectTypeOf(populationYieldFactor).not.toBeAny();
expectTypeOf(replantEconomics).not.toBeAny();
expectTypeOf(tileBlowoutProbability).not.toBeAny();
expectTypeOf(variableRatePrescription).not.toBeAny();
