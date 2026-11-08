/** Tracks livestock treatments, withdrawal timelines, and sale eligibility. */

export interface TreatmentRecord {
  readonly id: string;
  readonly groupId: string;
  readonly product: string;
  readonly startedTick: number;
  readonly withdrawalTicks: number;
}

export interface SaleEligibility {
  readonly allowed: boolean;
  readonly code: 'OK' | 'WITHDRAWAL_BLOCKED';
  readonly withdrawalTicksRemaining: number;
  readonly blockingTreatmentId: string | null;
}

/** Records a treatment course with its label withdrawal period. */
export function recordTreatment(
  groupId: string,
  product: string,
  startedTick: number,
  withdrawalTicks: number,
): TreatmentRecord {
  if (groupId.length === 0 || product.length === 0) {
    throw new RangeError('treatment group and product must be non-empty');
  }
  if (!Number.isSafeInteger(startedTick) || startedTick < 0) {
    throw new RangeError('treatment start tick must be a non-negative integer');
  }
  if (!Number.isSafeInteger(withdrawalTicks) || withdrawalTicks < 0) {
    throw new RangeError('withdrawal ticks must be a non-negative integer');
  }
  return {
    id: `TRT-${groupId}-${startedTick}`,
    groupId,
    product,
    startedTick,
    withdrawalTicks,
  };
}

/** Ticks of withdrawal remaining for one treatment at the current tick. */
export function withdrawalTicksRemaining(
  record: TreatmentRecord,
  currentTick: number,
): number {
  if (!Number.isSafeInteger(currentTick) || currentTick < 0) {
    throw new RangeError('current tick must be a non-negative integer');
  }
  return Math.max(0, record.startedTick + record.withdrawalTicks - currentTick);
}

/** True once the treatment withdrawal period has fully elapsed. */
export function isWithdrawalComplete(
  record: TreatmentRecord,
  currentTick: number,
): boolean {
  return withdrawalTicksRemaining(record, currentTick) === 0;
}

/**
 * Sale eligibility for a group: blocked with WITHDRAWAL_BLOCKED while any
 * treatment withdrawal is outstanding, otherwise OK.
 */
export function checkLivestockSaleAllowed(
  groupId: string,
  records: readonly TreatmentRecord[],
  currentTick: number,
): SaleEligibility {
  if (groupId.length === 0) {
    throw new RangeError('group id must be non-empty');
  }
  let remaining = 0;
  let blocking: string | null = null;
  for (const record of records) {
    if (record.groupId !== groupId) continue;
    const left = withdrawalTicksRemaining(record, currentTick);
    if (left > remaining) {
      remaining = left;
      blocking = record.id;
    }
  }
  if (remaining > 0) {
    return {
      allowed: false,
      code: 'WITHDRAWAL_BLOCKED',
      withdrawalTicksRemaining: remaining,
      blockingTreatmentId: blocking,
    };
  }
  return {
    allowed: true,
    code: 'OK',
    withdrawalTicksRemaining: 0,
    blockingTreatmentId: null,
  };
}

/**
 * Hazard-lot downgrade: contaminated feed lots cut the effective health
 * contribution of the ration toward daily condition.
 */
export function feedHazardHealthFactor(
  hazardPpb: number,
  tolerancePpb: number,
): number {
  if (
    !Number.isFinite(hazardPpb) ||
    hazardPpb < 0 ||
    !Number.isFinite(tolerancePpb) ||
    tolerancePpb <= 0
  ) {
    throw new RangeError('feed hazard inputs are out of range');
  }
  if (hazardPpb <= tolerancePpb) return 1;
  return Math.max(0, 1 - (hazardPpb - tolerancePpb) / tolerancePpb);
}
