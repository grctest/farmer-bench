export function wasteCollectionDue(
  day: number,
  collectionDay: number,
): boolean {
  return day === collectionDay;
}

export function spillPenaltyCents(
  spillSize: number,
  basePenaltyCents: number,
): number {
  return Math.max(0, Math.round(spillSize * basePenaltyCents));
}
