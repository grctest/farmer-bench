/**
 * Fixed-seed probe (seed 1): reachability of the sticky-card alert threshold.
 * Reproduces scoutGreenhouse's seeded count formula over a 365-day scan for
 * zero, heat-night and high-setpoint degreeHours.
 * Run: bun prompt_results/agent-environmental-readiness-v2/greenhouse-climate-ipm-farmer/probes/probe-sticky-distribution.seed1.ts
 */
import { uniform } from '../../../../src/farmbench/core/rng.ts';
import {
  DEGREE_HOUR_PRESSURE_SCALE,
  MAX_STICKY_COUNT,
  STICKY_PEST_ALERT_THRESHOLD,
} from '../../../../src/farmbench/engine/greenhouse-climate.ts';

const seed = '1';
const out: Record<string, unknown> = {
  seed,
  threshold: STICKY_PEST_ALERT_THRESHOLD,
  maxStickyCount: MAX_STICKY_COUNT,
  degreeHourPressureScale: DEGREE_HOUR_PRESSURE_SCALE,
};

for (const degreeHours of [0, 10, 30]) {
  const pressure = Math.min(1, degreeHours / DEGREE_HOUR_PRESSURE_SCALE);
  let alerts = 0;
  let max = 0;
  let sum = 0;
  for (let day = 1; day <= 365; day += 1) {
    const noise = uniform(seed, 'imagery', day, 'sticky:F-001', 0);
    const count = Math.min(
      MAX_STICKY_COUNT,
      Math.floor(noise * MAX_STICKY_COUNT * (0.5 + pressure)),
    );
    max = Math.max(max, count);
    sum += count;
    if (count >= STICKY_PEST_ALERT_THRESHOLD) alerts += 1;
  }
  out[`degreeHours_${degreeHours}`] = {
    pressure: Math.round(pressure * 10000) / 10000,
    minCount: 0,
    maxCount: max,
    meanCount: Math.round((sum / 365) * 100) / 100,
    daysAtOrAboveThreshold: alerts,
    shareAtOrAboveThreshold: Math.round((alerts / 365) * 10000) / 10000,
  };
}

console.log(JSON.stringify(out, null, 2));
