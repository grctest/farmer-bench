/**
 * Engine-derived field conditions used to re-validate resume gates, from the
 * field, the seeded weather generator and the Night-cached work window; never
 * from tool arguments.
 */
import type { SimClock } from '../clock.ts';
import { WILDFIRE_SMOKE_INDEX } from '../events.ts';
import type { FarmState } from '../state/types.ts';
import { dailyWeather } from '../weather.ts';
import type { ObservedConditions } from './carry-over.ts';
import type { WorkOrderState } from './work-orders.ts';

export function observedConditionsForOrder(
  state: FarmState,
  order: WorkOrderState,
  clock: SimClock,
  seed = 'farmbench',
): ObservedConditions {
  const soil = state.fields.find((field) => field.id === order.fieldId)?.soil;
  const today = dailyWeather(seed, clock.day);
  let rainNextTicks = 0;
  for (let offset = 1; offset <= 7; offset += 1) {
    const day = ((clock.day + offset - 1) % 365) + 1;
    rainNextTicks += dailyWeather(seed, day).precipMm;
  }
  const observed: ObservedConditions = {
    soilTempC: Number.isFinite(soil?.temperatureC)
      ? (soil?.temperatureC as number)
      : 10,
    soilMoistureMm: Number.isFinite(soil?.waterMm)
      ? (soil?.waterMm as number)
      : 0,
    windMps: today.windMs,
    rainNextTicks,
  };
  // Read the same source as the dispatch gate: the Night-cached seam plus any
  // active wildfire-smoke event. A fresh per-day draw here disagreed with the
  // gate after an event bump, and omitting the fields left resume readers
  // weather-blind.
  const seam = state.extendedSystems?.workWindow?.today;
  if (seam === undefined) return observed;
  const smokeActive = state.events.some(
    (event) =>
      event.eventId === 'wildfire_smoke' &&
      event.startTick <= clock.ticks &&
      clock.ticks < event.expiresAtTick,
  );
  return {
    ...observed,
    smokeIndex: smokeActive
      ? Math.max(seam.smokeIndex, WILDFIRE_SMOKE_INDEX)
      : seam.smokeIndex,
    lightningWindow: seam.lightningWindow,
  };
}
