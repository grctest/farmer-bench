/**
 * Fixed-seed probe (seed 1) for stage 3 (Night humidity integration and the
 * 78% mould threshold). Climatic recurrence is reproduced from the exact
 * advanceGreenhouseNight formula because the public dispatcher stalls at the
 * first Night with a climate-enabled seam (see probe-night-clock-stall).
 * Run: bun prompt_results/agent-environmental-readiness-v2/greenhouse-climate-ipm-farmer/probes/probe-night-integration.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  CLIMATE_ENERGY_CENTS,
  greenhouseDiseaseFactorForDay,
  greenhouseSettlementDiseaseFactor,
  MOLD_HUMIDITY_THRESHOLD,
} from '../../../../src/farmbench/engine/greenhouse-climate.ts';
import {
  climateRegimeForYear,
  dailyWeather,
  weatherForStateRead,
} from '../../../../src/farmbench/engine/weather.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };
const baseRun = await createRun({ seed });
const state = baseRun.state;

out.regimesByYear = [0, 1, 2, 3, 4].map((yearIndex) => ({
  yearIndex,
  regime: climateRegimeForYear(seed, yearIndex),
}));

function recurrenceFor(
  yearIndex: number,
  mode: 'vent' | 'closed' | 'heat',
  targetHumidityPct: number,
  setpointC = 20,
) {
  let humidity = 70;
  let max = 70;
  let above = 0;
  let firstAbove: number | null = null;
  let maxOutsideRh = 0;
  for (let day = 1; day <= 365; day += 1) {
    const weather =
      weatherForStateRead({
        seed,
        climate: state.climate,
        yearIndex,
        day,
      }) ?? dailyWeather(seed, day);
    const outside = (weather.tMinC + weather.tMaxC) / 2;
    const inside =
      mode === 'heat'
        ? Math.max(outside, setpointC)
        : mode === 'vent'
          ? Math.min(outside, setpointC)
          : outside + 3;
    const outsideHumidityPct = weather.relativeHumidityPct ?? 65;
    maxOutsideRh = Math.max(maxOutsideRh, outsideHumidityPct);
    const exchange = mode === 'vent' ? 0.35 : 0.12;
    humidity = Math.max(
      30,
      Math.min(
        98,
        humidity +
          (targetHumidityPct - humidity) * 0.25 +
          (outsideHumidityPct - humidity) * exchange,
      ),
    );
    void inside;
    if (humidity > max) max = humidity;
    if (humidity > MOLD_HUMIDITY_THRESHOLD) {
      above += 1;
      if (firstAbove === null) firstAbove = day;
    }
  }
  return {
    yearIndex,
    mode,
    targetHumidityPct,
    maxHumidityPct: Math.round(max * 100) / 100,
    maxOutsideRh: Math.round(maxOutsideRh * 10) / 10,
    daysAboveThreshold: above,
    firstAboveDay: firstAbove,
  };
}

out.year0Recurrence = [
  recurrenceFor(0, 'vent', 70),
  recurrenceFor(0, 'closed', 70),
  recurrenceFor(0, 'heat', 70),
];
out.year0VentTarget80 = recurrenceFor(0, 'vent', 80);
out.wetYearRecurrence = [0, 1, 2, 3, 4].flatMap((yearIndex) =>
  ['vent', 'closed'].map((mode) =>
    recurrenceFor(yearIndex, mode as 'vent' | 'closed', 70),
  ),
);
out.year0VentHeatCostIfEveryNight = 365 * CLIMATE_ENERGY_CENTS.vent;
out.year0HeatBillAtSetpoint20 = 'see probe-mode-night (4800 cents on day 1)';

// Weather-source mismatch: the night pass reads weatherForStateRead (regime +
// event aware) while disease/energy helpers read raw dailyWeather.
const mismatches: Array<Record<string, unknown>> = [];
for (let day = 1; day <= 365; day += 1) {
  const raw = dailyWeather(seed, day);
  const live = weatherForStateRead({
    seed,
    climate: state.climate,
    yearIndex: 0,
    day,
  });
  if (live === undefined) continue;
  if (
    Math.abs(raw.relativeHumidityPct - live.relativeHumidityPct) > 0.01 ||
    Math.abs(raw.tMaxC - live.tMaxC) > 0.01
  ) {
    mismatches.push({
      day,
      rawRh: raw.relativeHumidityPct,
      liveRh: live.relativeHumidityPct,
      rawTMax: raw.tMaxC,
      liveTMax: live.tMaxC,
    });
  }
}
out.weatherSourceMismatch = {
  differingDays: mismatches.length,
  first: mismatches.slice(0, 5),
};

out.diseaseFactorExample = {
  closedRh90: greenhouseDiseaseFactorForDay(seed, 200, {
    humidityPct: 90,
    mode: 'closed',
  }),
  ventRh90: greenhouseDiseaseFactorForDay(seed, 200, {
    humidityPct: 90,
    mode: 'vent',
  }),
  ventRh90WithFourReleases: greenhouseDiseaseFactorForDay(seed, 200, {
    humidityPct: 90,
    mode: 'vent',
    beneficialReleases: 4,
  }),
  settlementHeatWithDegreeHours: greenhouseSettlementDiseaseFactor(seed, 1, {
    humidityPct: 70,
    mode: 'heat',
    setpointC: 20,
    degreeHours: 10,
  }),
  settlementClosedCooldown: greenhouseSettlementDiseaseFactor(seed, 1, {
    humidityPct: 70,
    mode: 'closed',
    setpointC: 20,
    degreeHours: 10,
  }),
};

console.log(JSON.stringify(out, null, 2));

