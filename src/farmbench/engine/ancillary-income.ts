/** Calculates recurring revenue from farm activities outside crop production. */
/** Calculates income from non-crop farm activities for the current period. */
export function ancillaryIncomeCents(
  offFarmHours: number,
  wageCentsPerHour: number,
  customWorkCents: number,
  capCents: number,
): number {
  return Math.min(capCents, offFarmHours * wageCentsPerHour + customWorkCents);
}
