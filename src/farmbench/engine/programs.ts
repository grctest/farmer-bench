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
