export function workOrderResumePriority(priorities: readonly number[]): number {
  return Math.max(...priorities, 0);
}

export function autoResumeAllowed(
  pausedKind: 'weather' | 'operator',
  windowOpen: boolean,
): boolean {
  return pausedKind === 'weather' && windowOpen;
}

export function transactionRoundTripLossCents(
  buyCents: number,
  sellCents: number,
  feesCents: number,
): number {
  return buyCents + feesCents - sellCents;
}

export function forceMajeureGranted(
  trafficabilityZeroTicks: number,
  windowTicks: number,
  filed: boolean,
): boolean {
  return filed && trafficabilityZeroTicks >= windowTicks;
}

export function forcedTreatmentCondemnsLot(supersOn: boolean): boolean {
  return supersOn;
}

export function wasteCollectionDue(
  day: number,
  collectionDay: number,
): boolean {
  return day === collectionDay;
}
