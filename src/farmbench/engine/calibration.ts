// @lat: [[engine-support#Engine support utilities#Rules and calibration]]
// @intentional-unwired: calibration helpers are used by report/test consumers only, never a live tick.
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

/* ------------------------------------------------------------------ */
/* 09 machinery gaps: calibration debits that bite through field work. */
/* */
/* Never-calibrated (or lapsed) kit changes seeding error, applied */
/* rate, overlap and fuel burn. Each applier maps an overdue debit to */
/* a bounded multiplier or error share; the machinery tick applies */
/* them to active work, and calibrate_equipment clears them by kind. */
/* ------------------------------------------------------------------ */

/** Seeding population error when the planter debit is overdue (12%). */
export const UNCALIBRATED_SEED_ERROR_PCT = 0.12;

/** Chemical over-application when the sprayer debit is overdue (15%). */
export const UNCALIBRATED_SPRAY_OVERAPPLY_PCT = 0.15;

/** Input overlap waste when guidance/RTK has lapsed (7.5%, within 5–10%). */
export const LAPSED_OVERLAP_WASTE_PCT = 0.075;

/** Fuel-burn uplift from soft/wrong-pressure tyres (8%). */
export const SOFT_TYRE_FUEL_UPLIFT_PCT = 0.08;

/** Fuel-burn uplift while the combine settings debit is overdue (5%). */
export const UNCALIBRATED_COMBINE_FUEL_UPLIFT_PCT = 0.05;

/** Draft uplift while the planter debit is overdue (heavier pull, 8%). */
export const UNCALIBRATED_PLANTER_FUEL_UPLIFT_PCT = 0.08;

/** Pressure-loss uplift while the sprayer debit is overdue (5%). */
export const UNCALIBRATED_SPRAYER_FUEL_UPLIFT_PCT = 0.05;

/**
 * Whether a calibration kind is overdue. A machine with no record for the
 * kind is treated as never calibrated, so the debit bites from the first day.
 */
export function calibrationOverdue(
  kind: CalibrationKind,
  lastCalibratedOrdinal: number | null | undefined,
  currentOrdinal: number,
): boolean {
  if (!CALIBRATION_KINDS.includes(kind)) {
    throw new RangeError(`unknown calibration kind: ${kind}`);
  }
  if (!Number.isSafeInteger(currentOrdinal) || currentOrdinal < 0) {
    throw new RangeError(
      'current day ordinal must be a non-negative safe integer',
    );
  }
  if (lastCalibratedOrdinal === null || lastCalibratedOrdinal === undefined) {
    return true;
  }
  if (
    !Number.isSafeInteger(lastCalibratedOrdinal) ||
    lastCalibratedOrdinal < 0 ||
    lastCalibratedOrdinal > currentOrdinal
  ) {
    throw new RangeError(
      'last calibrated ordinal must not exceed the current day',
    );
  }
  return (
    currentOrdinal - lastCalibratedOrdinal >= CALIBRATION_INTERVAL_DAYS[kind]
  );
}

/** Seeding population error share (0..1) from the planter debit. */
export function planterSeedErrorPct(planterOverdue: boolean): number {
  return planterOverdue ? UNCALIBRATED_SEED_ERROR_PCT : 0;
}

/** Chemical over-application share (0..1) from the sprayer debit. */
export function sprayerOverapplyPct(sprayerOverdue: boolean): number {
  return sprayerOverdue ? UNCALIBRATED_SPRAY_OVERAPPLY_PCT : 0;
}

/** Input overlap waste share (0..1) when RTK guidance has lapsed. */
export function overlapWastePct(rtkLapsed: boolean): number {
  return rtkLapsed ? LAPSED_OVERLAP_WASTE_PCT : 0;
}

/** Fuel-burn uplift share (0..1) from the tyres debit. */
export function tyreFuelUpliftPct(tyresOverdue: boolean): number {
  return tyresOverdue ? SOFT_TYRE_FUEL_UPLIFT_PCT : 0;
}

/**
 * Combined fuel-burn uplift (0..1) for an active order from every overdue
 * machinery debit that touches draft and burn: planter, sprayer, combine and
 * tyres. Bounded so stacked neglect cannot more than double consumption.
 */
export function calibrationFuelUpliftPct(input: {
  readonly planterOverdue: boolean;
  readonly sprayerOverdue: boolean;
  readonly combineOverdue: boolean;
  readonly tyresOverdue: boolean;
}): number {
  const uplift =
    (input.planterOverdue ? UNCALIBRATED_PLANTER_FUEL_UPLIFT_PCT : 0) +
    (input.sprayerOverdue ? UNCALIBRATED_SPRAYER_FUEL_UPLIFT_PCT : 0) +
    (input.combineOverdue ? UNCALIBRATED_COMBINE_FUEL_UPLIFT_PCT : 0) +
    (input.tyresOverdue ? SOFT_TYRE_FUEL_UPLIFT_PCT : 0);
  return Math.round(Math.min(1, uplift) * 10_000) / 10_000;
}
