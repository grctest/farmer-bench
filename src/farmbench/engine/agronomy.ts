import { updateSoil, waterStress } from './soil.ts';
import type { TickSystem } from './tick.ts';
import { dailyWeather } from './weather.ts';

/** Agronomy system: soil water/temp, GDD accrual, trafficability. */
export function createAgronomySystem(baseTempC = 10): TickSystem {
  return {
    name: 'agronomy',
    run: (state, context) => {
      const seed =
        typeof context.seed === 'string' ? context.seed : 'farmbench';
      const weather = dailyWeather(seed, state.clock.day);
      const airTemp = (weather.tMinC + weather.tMaxC) / 2;
      const fields = state.fields.map((field) => {
        const soil = updateSoil(field.soil, {
          precipMm: weather.precipMm,
          et0Mm: weather.et0Mm,
          airTempC: airTemp,
        });
        const gdd = Math.max(0, airTemp - baseTempC);
        return {
          ...field,
          soil,
          trafficable: soil.temperatureC >= 2 && waterStress(soil) < 0.95,
          gddAccrued: field.gddAccrued + gdd,
        };
      });
      return { ...state, fields };
    },
  };
}
