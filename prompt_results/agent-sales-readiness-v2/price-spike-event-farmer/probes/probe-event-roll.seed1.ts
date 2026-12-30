/**
 * Deterministic seeded-roll check for `price_spike` using the exact
 * `createEventSystem` draw: uniform(seed, 'events', day,
 * rngPhaseCoordinate(yearIndex, phase, 'event', 'price_spike')) < pTick,
 * where pTick = 1 - (1 - annualProbability)^(1/1460) and
 * annualProbability = 0.2 (catalog price_spike * standard shock multiplier 1).
 *
 * It also reports the first seed in 1..40 that does roll one naturally, to
 * show the mechanic is reachable on another fixed seed.
 */
import { TICKS_PER_CROP_YEAR } from '../../../../src/farmbench/core/calendar.ts';
import { rngPhaseCoordinate, uniform } from '../../../../src/farmbench/core/rng.ts';

const ANNUAL_PROBABILITY = 0.2;
const pTick = 1 - (1 - ANNUAL_PROBABILITY) ** (1 / TICKS_PER_CROP_YEAR);
const phases = ['morning', 'afternoon', 'evening', 'night'] as const;

const firstHit = (seed: string, years: number) => {
  for (let yearIndex = 0; yearIndex < years; yearIndex += 1) {
    for (let day = 1; day <= 365; day += 1) {
      for (const phase of phases) {
        const draw = uniform(
          seed,
          'events',
          day,
          rngPhaseCoordinate(yearIndex, phase, 'event', 'price_spike'),
          0,
        );
        if (draw < pTick) {
          return { seed, yearIndex, day, phase, draw, pTick };
        }
      }
    }
  }
  return null;
};

const seedsWithNaturalHit: unknown[] = [];
for (let seed = 1; seed <= 40; seed += 1) {
  const hit = firstHit(String(seed), 1);
  if (hit !== null) seedsWithNaturalHit.push(hit);
}

console.log(
  JSON.stringify(
    {
      annualProbability: ANNUAL_PROBABILITY,
      ticksPerYear: TICKS_PER_CROP_YEAR,
      pTick,
      seed1Years0to2FirstHit: firstHit('1', 3),
      seed1Year0FirstHit: firstHit('1', 1),
      firstHitsInSeeds1to40: seedsWithNaturalHit,
    },
    null,
    2,
  ),
);
