/** Records grain scale tickets and reconciles delivered quantities and grades. */
export interface ScaleTicket {
  readonly grossBu: number;
  readonly moisturePct: number;
  readonly testWeight: number;
  readonly discountCents: number;
}

export const PROVISIONAL_ELEVATOR_DRYING_CENTS_PER_BU = 8;

export interface ElevatorScaleShrink {
  readonly grossQuantityBu: number;
  readonly paidQuantityBu: number;
  readonly shrinkQuantityBu: number;
  readonly shrinkPct: number;
}

/** Charges the crop-specific per-point fee or provisional flat fee above the gate. */
export function elevatorDryingFeeCents(
  quantityBu: number,
  moisturePct: number,
  dryingGatePct: number,
  centsPerBuPerPoint?: number | null,
): number {
  if (!Number.isFinite(quantityBu) || quantityBu < 0) {
    throw new RangeError('elevator bushels must be finite and non-negative');
  }
  if (
    !Number.isFinite(moisturePct) ||
    moisturePct < 0 ||
    moisturePct > 100 ||
    !Number.isFinite(dryingGatePct) ||
    dryingGatePct < 0 ||
    dryingGatePct > 100
  ) {
    throw new RangeError('elevator moisture values must be between 0 and 100');
  }
  if (moisturePct <= dryingGatePct) return 0;
  if (
    centsPerBuPerPoint !== undefined &&
    centsPerBuPerPoint !== null &&
    (!Number.isFinite(centsPerBuPerPoint) || centsPerBuPerPoint < 0)
  ) {
    throw new RangeError('elevator fee rate must be non-negative');
  }
  const feeRate =
    centsPerBuPerPoint ?? PROVISIONAL_ELEVATOR_DRYING_CENTS_PER_BU;
  const feeCents = Math.round(
    quantityBu *
      (centsPerBuPerPoint === undefined || centsPerBuPerPoint === null
        ? feeRate
        : feeRate * (moisturePct - dryingGatePct)),
  );
  if (!Number.isSafeInteger(feeCents)) {
    throw new RangeError('elevator drying fee exceeds safe cents');
  }
  return feeCents;
}

/** Applies a catalog scale-shrink rate to delivered bushels above the elevator gate. */
export function elevatorScaleShrink(
  quantityBu: number,
  moisturePct: number,
  dryingGatePct: number,
  shrinkPctPerMoisturePoint?: number | null,
): ElevatorScaleShrink {
  if (!Number.isFinite(quantityBu) || quantityBu < 0) {
    throw new RangeError('elevator bushels must be finite and non-negative');
  }
  if (
    !Number.isFinite(moisturePct) ||
    moisturePct < 0 ||
    moisturePct > 100 ||
    !Number.isFinite(dryingGatePct) ||
    dryingGatePct < 0 ||
    dryingGatePct > 100
  ) {
    throw new RangeError('elevator moisture values must be between 0 and 100');
  }
  const shrinkRate = shrinkPctPerMoisturePoint ?? 0;
  if (!Number.isFinite(shrinkRate) || shrinkRate < 0) {
    throw new RangeError('elevator shrink rate must be non-negative');
  }
  const shrinkPct =
    moisturePct <= dryingGatePct
      ? 0
      : (moisturePct - dryingGatePct) * shrinkRate;
  if (shrinkPct >= 100) {
    throw new RangeError(
      'elevator scale shrink must be below delivered quantity',
    );
  }
  const shrinkQuantityBu = quantityBu * (shrinkPct / 100);
  return {
    grossQuantityBu: quantityBu,
    paidQuantityBu: quantityBu - shrinkQuantityBu,
    shrinkQuantityBu,
    shrinkPct,
  };
}

/** Calculates the net elevator payment after applying the delivery terms and deductions. */
export function elevatorSettlementCents(
  quantityBu: number,
  priceCentsPerBu: number,
  discountCents: number,
  dryingCents: number,
): number {
  return Math.max(
    0,
    quantityBu * priceCentsPerBu - discountCents - dryingCents,
  );
}

/** Calculates the price reduction associated with a grain grade. */
export function gradeDiscountCents(
  grade: string,
  discountTable: Readonly<Record<string, number>>,
): number {
  return discountTable[grade] ?? 0;
}

/** Classifies an elevator's disposition for a delivered grain lot. */
export function elevatorMoistureDisposition(
  moisturePct: number,
  dryingGatePct: number,
  severeGatePct: number,
): 'accept' | 'dry' | 'reject' {
  if (
    !Number.isFinite(moisturePct) ||
    moisturePct < 0 ||
    moisturePct > 100 ||
    !Number.isFinite(dryingGatePct) ||
    dryingGatePct < 0 ||
    dryingGatePct > 100 ||
    !Number.isFinite(severeGatePct) ||
    severeGatePct < 0 ||
    severeGatePct > 100
  ) {
    throw new RangeError('elevator moisture values must be between 0 and 100');
  }
  if (moisturePct > severeGatePct) return 'reject';
  if (moisturePct > dryingGatePct) return 'dry';
  return 'accept';
}

export const severeMoistureDisposition = elevatorMoistureDisposition;
export const buyerDispositionForMoisture = elevatorMoistureDisposition;
