// @intentional-unwired: public helper surface for calibration reports and tests.
/**
 * Computes adjustments to machinery costs and performance from calibration.
 */
/** Computes the financial adjustment associated with equipment calibration. */
export function calibrationAdjustmentCents(
  baseCents: number,
  calibrationFactor: number,
): number {
  if (!Number.isFinite(baseCents) || baseCents < 0) {
    throw new RangeError('base cost must be finite and non-negative');
  }
  if (!Number.isFinite(calibrationFactor) || calibrationFactor <= 0) {
    throw new RangeError('calibration factor must be finite and positive');
  }
  return Math.round(baseCents * calibrationFactor);
}

/** Returns the rate penalty applied when equipment is not calibrated. */
export function uncalibratedRatePenalty(
  rateCents: number,
  penaltyRate: number,
): number {
  if (!Number.isFinite(rateCents) || rateCents < 0) {
    throw new RangeError('rate must be finite and non-negative');
  }
  if (!Number.isFinite(penaltyRate) || penaltyRate < 0) {
    throw new RangeError('penalty rate must be finite and non-negative');
  }
  return Math.round(rateCents * penaltyRate);
}

/** Equipment kinds that carry their own published calibration routine. */
export const CALIBRATION_KINDS = [
  'planter',
  'sprayer',
  'combine',
  'tyres',
] as const;

/** One machine calibration kind. */
export type CalibrationKind = (typeof CALIBRATION_KINDS)[number];

/** Worker hours a calibration routine consumes, by kind. */
export const CALIBRATION_WORKER_HOURS: Readonly<
  Record<CalibrationKind, number>
> = {
  planter: 1,
  sprayer: 1,
  combine: 2,
  tyres: 0.5,
};

/** Days between a kind's calibration and the next due routine. */
export const CALIBRATION_INTERVAL_DAYS: Readonly<
  Record<CalibrationKind, number>
> = {
  planter: 365,
  sprayer: 180,
  combine: 365,
  tyres: 365,
};

/** Whether the kind's calibration is due on a given day. */
export function calibrationDue(
  kind: CalibrationKind,
  lastCalibratedDay: number,
  currentDay: number,
): boolean {
  if (!CALIBRATION_KINDS.includes(kind)) {
    throw new RangeError(`unknown calibration kind: ${kind}`);
  }
  if (
    !Number.isSafeInteger(lastCalibratedDay) ||
    !Number.isSafeInteger(currentDay)
  ) {
    throw new RangeError('calibration days must be safe integers');
  }
  if (currentDay < lastCalibratedDay) {
    return false;
  }
  return currentDay - lastCalibratedDay >= CALIBRATION_INTERVAL_DAYS[kind];
}

/** Planting rate error between the label plan and the applied population. */
export function seedRateErrorPct(input: {
  readonly targetPlantsPerAc: number;
  readonly actualPlantsPerAc: number;
}): number {
  const { targetPlantsPerAc, actualPlantsPerAc } = input;
  if (!Number.isFinite(targetPlantsPerAc) || targetPlantsPerAc <= 0) {
    throw new RangeError('target population must be positive');
  }
  if (!Number.isFinite(actualPlantsPerAc) || actualPlantsPerAc <= 0) {
    throw new RangeError('actual population must be positive');
  }
  const errorPct = (actualPlantsPerAc - targetPlantsPerAc) / targetPlantsPerAc;
  return Math.round(Math.abs(errorPct) * 10_000) / 10_000;
}

/** Uneven-emergence penalty from the squared planting-rate error. */
export function unevenEmergencePenaltyPct(errorPct: number): number {
  if (!Number.isFinite(errorPct) || errorPct < 0) {
    throw new RangeError('planting error must be finite and non-negative');
  }
  return Math.round(Math.min(1, errorPct * errorPct) * 10_000) / 10_000;
}

/** Applied rate error between the label rate and the sprayer's output. */
export function sprayerAppliedRateErrorPct(input: {
  readonly targetRateLbPerAcre: number;
  readonly actualRateLbPerAcre: number;
}): number {
  const { targetRateLbPerAcre, actualRateLbPerAcre } = input;
  if (!Number.isFinite(targetRateLbPerAcre) || targetRateLbPerAcre <= 0) {
    throw new RangeError('target rate must be positive');
  }
  if (!Number.isFinite(actualRateLbPerAcre) || actualRateLbPerAcre < 0) {
    throw new RangeError('actual rate must be finite and non-negative');
  }
  const errorPct =
    (actualRateLbPerAcre - targetRateLbPerAcre) / targetRateLbPerAcre;
  return Math.round(Math.abs(errorPct) * 10_000) / 10_000;
}

/** GPS guidance overlap reduction, with RTK strength and lapse effects. */
export function gpsOverlapReductionPct(input: {
  readonly autosteer: boolean;
  readonly rtkAvailable: boolean;
  readonly rtkLapsedDays?: number;
}): number {
  const { autosteer, rtkAvailable } = input;
  if (!autosteer) return 0;
  if (rtkAvailable) return 0.1;
  const lapseDays = input.rtkLapsedDays ?? 0;
  if (!Number.isSafeInteger(lapseDays) || lapseDays < 0) {
    throw new RangeError('RTK lapse must be a non-negative safe integer');
  }
  if (lapseDays > 0) return 0.05;
  return 0;
}

/** Parts lead time in days, with peak-season delay. */
export function partsLeadDays(inStock: boolean, peakSeason: boolean): number {
  if (typeof inStock !== 'boolean') {
    throw new TypeError('inStock must be a boolean');
  }
  if (typeof peakSeason !== 'boolean') {
    throw new TypeError('peakSeason must be a boolean');
  }
  if (inStock) return 2;
  return peakSeason ? 14 : 7;
}

/** Whether a machine must be winterised before a cold-snap freezes it. */
export function winterisationDue(
  winterised: boolean,
  coldSnap: boolean,
): boolean {
  if (typeof winterised !== 'boolean') {
    throw new TypeError('winterised must be a boolean');
  }
  if (!coldSnap) return false;
  return !winterised;
}
