/** Efficacy of stored vaccine after fridge excursions. */
import type { FarmState } from './state/types.ts';

/** Bounded 0..1 efficacy of stored vaccine after fridge excursions. */
// @lat: [[livestock-systems#Herd-work days#Vaccine efficacy after fridge excursions]]
export function vaccineEfficacy(state: FarmState): number {
  const excursions = state.extendedSystems?.herdWork?.fridgeExcursions ?? 0;
  return Math.max(0, 1 - excursions * 0.1);
}
