/** Validates and computes farm-program applications, eligibility, and benefits. */
export interface ProgramApplication {
  readonly programId: string;
  readonly eligible: boolean;
  readonly fundsRemainingPct: number;
  readonly stackingConflict: boolean;
}

/** Checks whether the farm qualifies for the selected support program. */
export function programApproved(application: ProgramApplication): boolean {
  return (
    application.eligible &&
    application.fundsRemainingPct > 0 &&
    !application.stackingConflict
  );
}

/** Checks whether the program has used all available funding. */
export function fundsExhausted(fundsRemainingPct: number): boolean {
  return fundsRemainingPct <= 0;
}

/** Checks whether a zero-trafficability miss qualifies for force majeure. */
export function forceMajeureEligible(
  zeroTrafficabilityTicks: number,
  reportFiled: boolean,
): boolean {
  return zeroTrafficabilityTicks > 0 && reportFiled;
}

export const isForceMajeureEligible = forceMajeureEligible;

/** Reports whether two programme IDs are known to conflict. */
export function programStackingConflict(
  leftProgramId: string,
  rightProgramId: string,
): boolean {
  if (leftProgramId === rightProgramId) return true;
  const conflicts = new Set([
    'eqip:crp',
    'crp:eqip',
    'arc:plc',
    'plc:arc',
  ]);
  return conflicts.has(`${leftProgramId}:${rightProgramId}`);
}

/** Checks whether all requested programmes can be stacked. */
export function programStackingAllowed(
  programIds: readonly string[],
): boolean {
  return programIds.every((left, leftIndex) =>
    programIds.every((right, rightIndex) =>
      leftIndex === rightIndex ||
      !programStackingConflict(left, right),
    ),
  );
}

export const stackingConflict = programStackingConflict;
export const stackingAllowed = programStackingAllowed;
