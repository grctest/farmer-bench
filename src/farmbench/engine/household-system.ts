export interface HouseholdState {
  readonly drawCentsPerMonth: number;
  readonly healthPct: number;
  readonly offFarmIncomeCents: number;
}

export function householdDrawCentsPerDay(drawCentsPerMonth: number): number {
  return Math.round(drawCentsPerMonth / 30);
}

export function householdHealthAfterInjury(healthPct: number): number {
  return Math.max(0, healthPct - 25);
}
