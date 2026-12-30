/**
 * Fast fixed-seed probe for the storm-tile-blowout farmer lens (prompt 49):
 * pure engine anchors + per-seed storm-night calendar.
 * Run: bun prompt_results/agent-environmental-readiness-v2/storm-tile-blowout-farmer/probes/probe-storm-tile.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { weatherForRunDay, weatherForField, fieldWeatherProfileForField } from '../../../../src/farmbench/engine/weather.ts';
import { stormTileBlowoutProbability, tileBlowoutProbability, applyTileBlowout, repairTileBlowout, effectiveDrainageCoefficientMmPerDay } from '../../../../src/farmbench/engine/tile-drainage.ts';
import { slopePctForField } from '../../../../src/farmbench/engine/soil.ts';
import { uniform } from '../../../../src/farmbench/core/rng.ts';

const out: Record<string, unknown> = {};

const tiled = {
  acres: 40,
  tileInstalled: true,
  tile: { spacingM: 15, depthM: 1.1, drainageCoefficientMmPerDay: 12, installCostCentsPerAcre: 95_000 },
  wetSpotFraction: 0.12,
  waterwayFraction: 0.075,
  tileCondition: 1,
  waterwayCondition: 1,
};
const blown = applyTileBlowout(tiled);
out.pure = {
  baseDryCalm: tileBlowoutProbability({ rainMm: 0, slopePct: 3, tileCondition: 1 }),
  baseHeavyRain: tileBlowoutProbability({ rainMm: 30, slopePct: 3, tileCondition: 1 }),
  stormDryCalm: stormTileBlowoutProbability({ rainMm: 5, windMs: 5, slopePct: 3, tileCondition: 1 }),
  stormRain25: stormTileBlowoutProbability({ rainMm: 25, windMs: 2, slopePct: 3, tileCondition: 1 }),
  stormWind15: stormTileBlowoutProbability({ rainMm: 0, windMs: 15, slopePct: 3, tileCondition: 1 }),
  stormHeavy: stormTileBlowoutProbability({ rainMm: 40, windMs: 18, slopePct: 3, tileCondition: 1 }),
  capacityHealthy: effectiveDrainageCoefficientMmPerDay(tiled),
  capacityBlown: effectiveDrainageCoefficientMmPerDay(blown.field),
  capacityRepaired: effectiveDrainageCoefficientMmPerDay(repairTileBlowout(blown.field)),
};

const seeds: Record<string, unknown> = {};
for (const seed of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10']) {
  const run = await createRun({ seed });
  const field = run.state.fields[0];
  if (field === undefined) continue;
  const slope = slopePctForField(field);
  const profile = fieldWeatherProfileForField(field);
  let maxRain = 0;
  let maxWind = 0;
  let stormNights = 0;
  let totalRisk = 0;
  let firstHit: { day: number; p: number; roll: number } | null = null;
  for (let day = 1; day <= 365; day++) {
    const regional = weatherForRunDay({ seed, climate: run.state.climate, yearIndex: 0, day });
    const local = weatherForField({ seed, climate: run.state.climate, yearIndex: 0, day, fieldId: field.id, profile, regional });
    maxRain = Math.max(maxRain, local.precipMm);
    maxWind = Math.max(maxWind, local.windMs);
    const p = stormTileBlowoutProbability({ rainMm: local.precipMm, windMs: local.windMs, slopePct: slope, tileCondition: 1, outletBlocked: false });
    if (p > 0) stormNights += 1;
    totalRisk += p;
    const roll = uniform(seed, 'weather', day, `tile-blowout:${field.id}`, 0);
    if (p > 0 && roll < p && firstHit === null) {
      firstHit = { day, p: Math.round(p * 1000) / 1000, roll: Math.round(roll * 1000) / 1000 };
    }
  }
  seeds[seed] = { slopePct: slope, maxRain, maxWind, stormNights, expectedBlowouts: Math.round(totalRisk * 100) / 100, firstHit };
}
out.seeds = seeds;
console.log(JSON.stringify(out, null, 2));
