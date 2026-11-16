/** C2 wiring properties. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import fc from 'fast-check';
import {
  markPrescriptionsApplied,
  plantingSeedbedFactor,
} from '../../../src/farmbench/engine/crop-interventions.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  stormTileBlowoutProbability,
  tileBlowoutProbability,
} from '../../../src/farmbench/engine/tile-drainage.ts';
import { advanceClimateState } from '../../../src/farmbench/engine/weather.ts';

const fraction = fc
  .integer({ min: 0, max: 1_000 })
  .map((value) => value / 1_000);

// @lat: [[property-engine#Engine property tests#C2 wiring properties]]
describe('C2 wiring properties', () => {
  test('storm blowout probabilities stay bounded and no lower than base risk', () => {
    fc.assert(
      fc.property(
        fc.double({ min: 0, max: 120, noNaN: true }),
        fc.double({ min: 0, max: 25, noNaN: true }),
        fraction,
        fc.double({ min: 0, max: 30, noNaN: true }),
        (rainMm, windMs, condition, slopePct) => {
          const storm = stormTileBlowoutProbability({
            rainMm,
            windMs,
            slopePct,
            tileCondition: condition,
          });
          expect(storm).toBeGreaterThanOrEqual(0);
          expect(storm).toBeLessThanOrEqual(0.95);
          if (rainMm >= 10) {
            expect(storm).toBeGreaterThanOrEqual(
              tileBlowoutProbability({
                rainMm,
                slopePct,
                tileCondition: condition,
              }) - 1e-12,
            );
          }
        },
      ),
    );
  });

  test('seedbed factor from depth and target population stays bounded', () => {
    fc.assert(
      fc.property(
        fraction,
        fc.double({ min: 0.25, max: 8, noNaN: true }),
        fc.double({ min: 1_000, max: 80_000, noNaN: true }),
        (seedFill, depthIn, target) => {
          const seedUnits = seedFill * target * 40;
          const factor = plantingSeedbedFactor({
            cropId: 'corn',
            acres: 40,
            effectData: {
              kind: 'plant_crop',
              cropId: 'corn',
              seedUnits,
              seedUnit: 'seeds/ac',
              populationFactor: seedFill,
              planterDepthIn: depthIn,
              targetPopulationPerAcre: target,
            },
          });
          expect(factor).toBeGreaterThanOrEqual(0);
          expect(factor).toBeLessThanOrEqual(1);
        },
      ),
    );
  });

  test('prescription marking only touches planned matching lines and is idempotent', () => {
    fc.assert(
      fc.property(fraction, fraction, (firstRate, secondRate) => {
        const field = {
          prescriptions: [
            {
              id: 'A',
              zoneId: 'Z1',
              productId: 'fertilizer-p5',
              ratePerAcre: firstRate,
              unit: 'lb/ac',
              status: 'planned' as const,
            },
            {
              id: 'B',
              zoneId: 'Z2',
              productId: 'fertilizer-p5',
              ratePerAcre: secondRate,
              unit: 'lb/ac',
              status: 'planned' as const,
            },
            {
              id: 'C',
              zoneId: 'Z3',
              productId: 'fertilizer-k',
              ratePerAcre: 10,
              unit: 'lb/ac',
              status: 'planned' as const,
            },
          ],
        } as unknown as FarmState['fields'][number];
        const clock = {
          yearIndex: 2,
          day: 70,
          phase: 'morning' as const,
          ticks: 1_000,
        };
        const applied = markPrescriptionsApplied(
          field,
          'fertilizer-p5',
          ['A'],
          clock,
        );
        expect(
          applied.prescriptions?.find((line) => line.id === 'A')?.status,
        ).toBe('applied');
        expect(
          applied.prescriptions?.find((line) => line.id === 'B')?.status,
        ).toBe('planned');
        expect(
          applied.prescriptions?.find((line) => line.id === 'C')?.status,
        ).toBe('planned');
        expect(
          markPrescriptionsApplied(applied, 'fertilizer-p5', ['A'], clock),
        ).toBe(applied);
      }),
    );
  });

  test('advanced climate regimes are active at the requested year', () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 20 }), (yearIndex) => {
        const climate = advanceClimateState(
          undefined,
          { yearIndex, day: 1, phase: 'morning', ticks: yearIndex * 1_460 },
          `climate-property-${yearIndex}`,
        );
        expect(climate?.regime).toBeDefined();
        expect(climate?.regime?.endsYearIndex ?? 0).toBeGreaterThanOrEqual(
          yearIndex,
        );
      }),
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(advanceClimateState).not.toBeAny();
expectTypeOf(markPrescriptionsApplied).not.toBeAny();
expectTypeOf(plantingSeedbedFactor).not.toBeAny();
expectTypeOf(stormTileBlowoutProbability).not.toBeAny();
expectTypeOf(tileBlowoutProbability).not.toBeAny();
