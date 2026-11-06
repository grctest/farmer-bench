/** Implements shared rule calculations for work-order recovery and exceptional cases. */
/** Ranks paused work orders for automatic resumption. */
export function workOrderResumePriority(priorities: readonly number[]): number {
  return Math.max(...priorities, 0);
}

/** Checks whether a work order can resume without operator intervention. */
export function autoResumeAllowed(
  pausedKind: 'weather' | 'operator',
  windowOpen: boolean,
): boolean {
  return pausedKind === 'weather' && windowOpen;
}

/** Calculates value lost to fees and price movement in a round-trip transaction. */
export function transactionRoundTripLossCents(
  buyCents: number,
  sellCents: number,
  feesCents: number,
): number {
  return buyCents + feesCents - sellCents;
}

/** Checks whether the current disruption qualifies for force-majeure relief. */
export function forceMajeureGranted(
  trafficabilityZeroTicks: number,
  windowTicks: number,
  filed: boolean,
): boolean {
  return filed && trafficabilityZeroTicks >= windowTicks;
}

/** Checks whether a mandatory treatment makes a stored lot unsaleable. */
export function forcedTreatmentCondemnsLot(supersOn: boolean): boolean {
  return supersOn;
}

/** Checks whether accumulated waste is due for collection. */
export function wasteCollectionDue(
  day: number,
  collectionDay: number,
): boolean {
  return day === collectionDay;
}
