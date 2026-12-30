/**
 * Fixed-seed probe (seed 1) for stage 5 (heat carry into crop quality and
 * forged-argument rejection).
 * Run: bun prompt_results/agent-environmental-readiness-v2/greenhouse-climate-ipm-farmer/probes/probe-heat-carry.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { fieldPestQuality } from '../../../../src/farmbench/engine/agronomy.ts';
import {
  DEGREE_HOUR_PRESSURE_SCALE,
  greenhouseDiseaseFactorForDay,
  greenhouseSettlementDiseaseFactor,
} from '../../../../src/farmbench/engine/greenhouse-climate.ts';
import { dailyWeather } from '../../../../src/farmbench/engine/weather.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };
await createRun({ seed });

out.degreeHourPressureScale = DEGREE_HOUR_PRESSURE_SCALE;

const weatherDay1 = dailyWeather(seed, 1);
const weatherDay200 = dailyWeather(seed, 200);
out.weatherContext = {
  day1: { tMinC: weatherDay1.tMinC, tMaxC: weatherDay1.tMaxC },
  day200: { tMinC: weatherDay200.tMinC, tMaxC: weatherDay200.tMaxC },
};

const cases = [
  { label: 'heatColdNightDay1', day: 1, mode: 'heat' as const, setpointC: 20, humidityPct: 70, degreeHours: 10 },
  { label: 'closedColdNightDay1', day: 1, mode: 'closed' as const, setpointC: 20, humidityPct: 70, degreeHours: 10 },
  { label: 'heatWarmNightDay200', day: 200, mode: 'heat' as const, setpointC: 20, humidityPct: 70, degreeHours: 10 },
  { label: 'heatColdHighSetpoint', day: 1, mode: 'heat' as const, setpointC: 40, humidityPct: 70, degreeHours: 30 },
  { label: 'heatHumid', day: 1, mode: 'heat' as const, setpointC: 20, humidityPct: 90, degreeHours: 30 },
];
out.settlementFactors = cases.map((entry) => {
  const humidityOnly = greenhouseDiseaseFactorForDay(seed, entry.day, {
    humidityPct: entry.humidityPct,
    mode: entry.mode,
  });
  const settlement = greenhouseSettlementDiseaseFactor(seed, entry.day, entry);
  const qualityWith = fieldPestQuality(
    seed,
    entry.day,
    'F-001',
    'soybean',
    60,
    false,
    false,
    false,
    false,
    0,
    0,
    1,
    1,
    settlement,
  );
  const qualityBaseline = fieldPestQuality(
    seed,
    entry.day,
    'F-001',
    'soybean',
    60,
    false,
    false,
    false,
    false,
    0,
    0,
    1,
    1,
    1,
  );
  return {
    label: entry.label,
    humidityFactor: Math.round(humidityOnly * 100000) / 100000,
    settlementFactor: Math.round(settlement * 100000) / 100000,
    qualityWith,
    qualityBaseline,
    qualityDelta: qualityWith - qualityBaseline,
  };
});

out.maxTheoreticalDegreeBump = {
  degreePressure: 30 / DEGREE_HOUR_PRESSURE_SCALE,
  bump: (30 / DEGREE_HOUR_PRESSURE_SCALE) * 0.25,
};

console.log(JSON.stringify(out, null, 2));
