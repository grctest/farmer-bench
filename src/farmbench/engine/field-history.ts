/** Bounded field crop-history records used by rotation and carryover rules. */

export interface FieldHistoryRecord {
  readonly cropId: string;
  readonly yearIndex: number;
  readonly yieldPerAcre?: number;
}

/** Appends a record, keeping only the most recent four seasons. */
export function withFieldHistory<
  T extends { readonly fieldHistory?: readonly FieldHistoryRecord[] },
>(field: T, cropId: string, yearIndex: number, yieldPerAcre: number): T {
  const history = [
    ...(field.fieldHistory ?? []),
    { cropId, yearIndex, yieldPerAcre },
  ].slice(-4);
  return { ...field, fieldHistory: history };
}
