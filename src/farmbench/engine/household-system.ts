/** Tracks household needs and applies their recurring effects to farm operations. */
export interface HouseholdState {
  readonly drawCentsPerMonth: number;
  readonly healthPct: number;
  readonly offFarmIncomeCents: number;
}

/** Calculates the household cash draw charged to the farm each day. */
export function householdDrawCentsPerDay(drawCentsPerMonth: number): number {
  return Math.round(drawCentsPerMonth / 30);
}

/** Determines household health after applying the effects of an injury. */
export function householdHealthAfterInjury(healthPct: number): number {
  return Math.max(0, healthPct - 25);
}
