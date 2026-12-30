/**
 * Fixed-seed probe for the ambient-humidity aeration farmer lens (prompt 52):
 * daily RH variation, aeration equilibrium across a year, and observation
 * exposure of humidity/temperature on seed 1.
 * Run: bun prompt_results/agent-environmental-readiness-v2/ambient-humidity-aeration-farmer/probes/probe-weather-humidity.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import {
  dailyWeather,
  relativeHumidityForDay,
  weatherForRunDay,
} from '../../../../src/farmbench/engine/weather.ts';
import {
  aerationEquilibriumMoisturePct,
  aeratedMoisturePct,
} from '../../../../src/farmbench/engine/drying.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };

const rh: number[] = [];
const eq: number[] = [];
const eqAtWet: number[] = [];
const eqAtDry: number[] = [];
const temps: number[] = [];
let rhMin = { day: 0, value: 999 };
let rhMax = { day: 0, value: -1 };
let minEq = { day: 0, value: 999 };
let maxEq = { day: 0, value: -1 };
let rainyDays = 0;
let differedDays = 0;
const byMonth: Record<string, { rh: number[]; eq: number[] }> = {};

for (let day = 1; day <= 365; day++) {
  const w = weatherForRunDay({ seed, yearIndex: 0, day });
  const direct = dailyWeather(seed, day);
  const meanT = (w.tMinC + w.tMaxC) / 2;
  const rhFromParts = relativeHumidityForDay(seed, day, {
    tMinC: w.tMinC,
    tMaxC: w.tMaxC,
    precipMm: w.precipMm,
  });
  if (w.relativeHumidityPct !== rhFromParts) differedDays += 1;
  const equilibrium = aerationEquilibriumMoisturePct(meanT, w.relativeHumidityPct);
  rh.push(w.relativeHumidityPct);
  eq.push(equilibrium);
  temps.push(meanT);
  if (w.relativeHumidityPct < rhMin.value) rhMin = { day, value: w.relativeHumidityPct };
  if (w.relativeHumidityPct > rhMax.value) rhMax = { day, value: w.relativeHumidityPct };
  if (equilibrium < minEq.value) minEq = { day, value: equilibrium };
  if (equilibrium > maxEq.value) maxEq = { day, value: equilibrium };
  if (w.precipMm > 0) rainyDays += 1;
  const month = String(new Date(Date.UTC(2027, 0, day)).getUTCMonth() + 1);
  (byMonth[month] ??= { rh: [], eq: [] }).rh.push(w.relativeHumidityPct);
  (byMonth[month] ??= { rh: [], eq: [] }).eq.push(equilibrium);
  const wet = aeratedMoisturePct(20, equilibrium, 24, 0.1);
  const dry = aeratedMoisturePct(12, equilibrium, 24, 0.1);
  eqAtWet.push(wet);
  eqAtDry.push(dry);
  if (day === 1) {
    out.dailyWeatherDay1 = {
      tMinC: direct.tMinC,
      tMaxC: direct.tMaxC,
      precipMm: direct.precipMm,
      relativeHumidityPct: direct.relativeHumidityPct,
    };
  }
}
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
out.year = {
  rhMin,
  rhMax,
  rhMean: Math.round(mean(rh) * 10) / 10,
  rhDistinctValues: new Set(rh.map((v) => v.toFixed(1))).size,
  rainyDays,
  daysWhereRunDayRhDiffersFromDailyWeather: differedDays,
  meanTempC: Math.round(mean(temps) * 10) / 10,
  equilibriumMin: minEq,
  equilibriumMax: maxEq,
  equilibriumMean: Math.round(mean(eq) * 10) / 10,
  // Aeration outcome from a 20% wet lot after one 24h fan run at that day's air
  wetLotAfter24h: {
    min: Math.round(Math.min(...eqAtWet) * 10) / 10,
    max: Math.round(Math.max(...eqAtWet) * 10) / 10,
    spreadPoints: Math.round((Math.max(...eqAtWet) - Math.min(...eqAtWet)) * 10) / 10,
  },
  dryLotAfter24h: {
    min: Math.round(Math.min(...eqAtDry) * 10) / 10,
    max: Math.round(Math.max(...eqAtDry) * 10) / 10,
  },
};
out.monthly = Object.fromEntries(
  Object.entries(byMonth).map(([m, v]) => [
    m,
    { rhMean: Math.round(mean(v.rh) * 10) / 10, eqMean: Math.round(mean(v.eq) * 10) / 10 },
  ]),
);

// Dispatcher orientation: does get_observation surface weather humidity?
const run = await createRun({ seed });
const session = createSession(run);
const obs = await invokeTool(session, 'get_observation');
const obsData = obs.data as Record<string, any>;
out.observation = {
  code: obs.code,
  weather: obsData.weather
    ? {
        tMinC: obsData.weather.tMinC,
        tMaxC: obsData.weather.tMaxC,
        relativeHumidityPct: obsData.weather.relativeHumidityPct,
      }
    : null,
  topLevelKeys: Object.keys(obsData).slice(0, 60),
};
const status = await invokeTool(session, 'get_storage_status');
out.storageStatus = {
  code: status.code,
  airTemperatureC: (status.data as any)?.airTemperatureC,
  relativeHumidityPct: (status.data as any)?.relativeHumidityPct,
  equilibriumMoisturePct: (status.data as any)?.equilibriumMoisturePct,
  dataKeys: Object.keys(status.data as any).slice(0, 40),
};

console.log(JSON.stringify(out, null, 2));
