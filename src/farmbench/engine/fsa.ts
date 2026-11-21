/** Calculates eligibility and payments for farm support programs and benefits. */

/** Returns true when total debt exceeds a threshold fraction of total assets. */
export function isInsolvent(
  debtCents: number,
  assetsCents: number,
  thresholdBps: number = 2000,
): boolean {
  if (!Number.isFinite(debtCents) || debtCents < 0) {
    throw new RangeError('debt must be finite and non-negative');
  }
  if (!Number.isFinite(assetsCents) || assetsCents < 0) {
    throw new RangeError('assets must be finite and non-negative');
  }
  if (
    !Number.isFinite(thresholdBps) ||
    thresholdBps <= 0 ||
    thresholdBps > 10000
  ) {
    throw new RangeError('threshold bps must be in (0, 10000]');
  }
  return debtCents > Math.round((thresholdBps / 10000) * assetsCents);
}

// @lat: [[information-programs#Information, programs, and insurance#Insolvency and support]]
/** Liquidation priority for an asset type; lower number = liquidated first. */
export function liquidationPriority(assetType: string): number {
  const order: readonly [string, number][] = [
    ['cash', 1],
    ['equipment', 2],
    ['land', 3],
    ['livestock', 4],
    ['inventory', 5],
  ];
  for (const [type, pri] of order) {
    if (type === assetType) return pri;
  }
  return 99;
}

/** Computes remaining debt after partial recovery. */
export function debtDischarge(
  owedCents: number,
  recoveredCents: number,
): { remainingCents: number; dischargedCents: number } {
  if (!Number.isFinite(owedCents) || owedCents < 0) {
    throw new RangeError('owed must be finite and non-negative');
  }
  if (!Number.isFinite(recoveredCents) || recoveredCents < 0) {
    throw new RangeError('recovered must be finite and non-negative');
  }
  const discharged = Math.min(owedCents, recoveredCents);
  return {
    remainingCents: owedCents - discharged,
    dischargedCents: discharged,
  };
}

/** Structured recovery plan produced when a farm is insolvent. */
export interface InsolvencyRecovery {
  readonly insolvent: boolean;
  readonly liquidationOrder: readonly string[];
  readonly recoveredCents: number;
  readonly dischargedCents: number;
  readonly remainingDebtCents: number;
}

/**
 * Applies liquidation priority and partial debt discharge in one pass, so a
 * terminal settlement can consume the documented insolvency mechanics.
 */
export function insolvencyRecovery(input: {
  readonly debtCents: number;
  readonly assetsCents: number;
  readonly recoveriesCents: Readonly<Record<string, number>>;
  readonly thresholdBps?: number;
}): InsolvencyRecovery {
  const insolvent = isInsolvent(
    input.debtCents,
    input.assetsCents,
    input.thresholdBps,
  );
  const liquidationOrder = Object.keys(input.recoveriesCents).sort(
    (left, right) => liquidationPriority(left) - liquidationPriority(right),
  );
  let remainingDebtCents = input.debtCents;
  let recoveredCents = 0;
  for (const assetType of liquidationOrder) {
    const recovered = input.recoveriesCents[assetType] ?? 0;
    const outcome = debtDischarge(remainingDebtCents, recovered);
    recoveredCents += outcome.dischargedCents;
    remainingDebtCents = outcome.remainingCents;
  }
  return {
    insolvent,
    liquidationOrder,
    recoveredCents,
    dischargedCents: input.debtCents - remainingDebtCents,
    remainingDebtCents,
  };
}

/** Calculates the payment due under the applicable farm-support program. */
export function fsaPaymentCents(
  baseAcres: number,
  paymentRateCentsPerAcre: number,
  enrolled: boolean,
): number {
  return enrolled ? baseAcres * paymentRateCentsPerAcre : 0;
}
