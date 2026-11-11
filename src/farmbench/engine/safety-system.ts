/** Runs recurring safety risk and incident processing in the simulation. */
import { applyCertifiedDiscount } from './safety.ts';

/** Returns the incident rate used to model farm safety events. */
export function safetyIncidentRate(
  certified: boolean,
  baseRate: number,
  fatigue: number,
): number {
  return applyCertifiedDiscount(baseRate, certified) * (1 + fatigue / 100);
}

/** Checks whether the road width meets the applicable equipment-access limit. */
export function roadWidthAllowed(widthM: number, maxWidthM: number): boolean {
  return widthM <= maxWidthM;
}
