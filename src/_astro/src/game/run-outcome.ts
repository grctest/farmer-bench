/** Run outcome wording: an explicit unavailable state with its reason. */

export interface RunOutcomeSubject {
  readonly outcome?: string;
  readonly status?: string;
  readonly failureClass?: string;
}

export interface RunOutcomeReadout {
  readonly label: string;
  readonly reason?: string;
}

export function runOutcomeReadout(
  subject: RunOutcomeSubject,
): RunOutcomeReadout {
  if (typeof subject.outcome === 'string' && subject.outcome.length > 0) {
    return { label: subject.outcome };
  }
  const reason =
    typeof subject.failureClass === 'string' &&
    subject.failureClass.length > 0
      ? `failed as ${subject.failureClass}`
      : typeof subject.status === 'string' && subject.status.length > 0
        ? `run status is ${subject.status}`
        : 'the run has no outcome or status on file';
  return { label: 'unavailable', reason };
}
