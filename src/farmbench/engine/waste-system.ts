/** Applies scheduled waste collection and settlement to farm operations. */
/** Checks whether accumulated waste is due for collection. */
export function wasteCollectionDue(
  day: number,
  collectionDay: number,
): boolean {
  return day === collectionDay;
}

/** Calculates the penalty charged for a reportable spill. */
export function spillPenaltyCents(
  spillSize: number,
  basePenaltyCents: number,
): number {
  return Math.max(0, Math.round(spillSize * basePenaltyCents));
}
