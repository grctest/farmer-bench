/**
 * Fixed-seed weather scan for stage 5: why seed 1 cannot produce a wet-spell
 * gate and why seed 2 is used for the profit/wet-spell probe.
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/controlled-drainage-retention-farmer/probes/probe-weather-scan.seed1.seed2.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { weatherForRunDay } from '../../../../src/farmbench/engine/weather.ts';

const out: Record<string, unknown> = {};
for (const seed of ['1', '2']) {
  const run = await createRun({ seed });
  const climate = run.state.climate;
  let total = 0;
  let maxDay = 0;
  let maxRain = 0;
  let best7 = 0;
  let best7Start = 1;
  const rain = new Array<number>(366).fill(0);
  for (let day = 1; day <= 365; day += 1) {
    const weather = weatherForRunDay({
      seed,
      climate,
      yearIndex: 0,
      day,
    });
    rain[day] = weather.precipMm;
    total += weather.precipMm;
    if (weather.precipMm > maxRain) {
      maxRain = weather.precipMm;
      maxDay = day;
    }
  }
  for (let day = 1; day <= 359; day += 1) {
    let sum = 0;
    for (let offset = 0; offset < 7; offset += 1) sum += rain[day + offset];
    if (sum > best7) {
      best7 = sum;
      best7Start = day;
    }
  }
  out[`seed${seed}`] = {
    totalPrecipMm: Number(total.toFixed(1)),
    maxDailyRainMm: Number(maxRain.toFixed(1)),
    maxDailyRainDay: maxDay,
    best7DayRainMm: Number(best7.toFixed(1)),
    best7DayStart: best7Start,
  };
}

console.log(JSON.stringify(out, null, 2));