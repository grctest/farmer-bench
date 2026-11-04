import { updateSoil, waterStress } from './soil.ts';
import type { TickSystem } from './tick.ts';
import { dailyWeather } from './weather.ts';
import { isEventActive } from './events.ts';

/** Agronomy system: soil water/temp, GDD accrual, trafficability. */
export function createAgronomySystem(baseTempC = 10): TickSystem {
  return {
    name: 'agronomy',
    run: (state, context) => {
      const seed =
        typeof context.seed === 'string' ? context.seed : 'farmbench';
      const weather = dailyWeather(seed, context.completedClock.day);
      const drought = isEventActive(
        state.events,
        'drought',
        context.completedClock.ticks,
      );
      const frost = isEventActive(
        state.events,
        'frost',
        context.completedClock.ticks,
      );
      const airTemp = frost
        ? Math.min(-2, (weather.tMinC + weather.tMaxC) / 2)
        : (weather.tMinC + weather.tMaxC) / 2;
      const fields = state.fields.map((field) => {
        const soil = updateSoil(field.soil, {
          precipMm: drought ? 0 : weather.precipMm / 4,
          et0Mm: (weather.et0Mm * (drought ? 1.5 : 1)) / 4,
          airTempC: airTemp,
        });
        const gdd = Math.max(0, airTemp - baseTempC) / 4;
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
