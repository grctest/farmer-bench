export interface ProgramApplication {
  readonly programId: string;
  readonly eligible: boolean;
  readonly fundsRemainingPct: number;
  readonly stackingConflict: boolean;
}

export function programApproved(application: ProgramApplication): boolean {
  return (
    application.eligible &&
    application.fundsRemainingPct > 0 &&
    !application.stackingConflict
  );
}

export function fundsExhausted(fundsRemainingPct: number): boolean {
  return fundsRemainingPct <= 0;
}
