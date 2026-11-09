/**
 * Label and application constraint engine (04 §2 "Application constraints").
 *
 * Every constraint here refuses the action with `LABEL_VIOLATION` rather than
 * quietly degrading: wind and drift, inversions, rainfast, temperature bands,
 * PHI, REI, water buffers, pollinator protection, crop-stage cut-offs,
 * plant-back, rate ceilings and restricted-use certification. The constraints
 * are what make "spray now" a decision instead of a button — and they are why
 * the dry calm window that suits spraying often also suits harvest.
 */

/** Error code every refusal in this module reports. */
export const LABEL_VIOLATION_CODE = 'LABEL_VIOLATION';

/** Wind above which a downwind application risks a neighbour/bee complaint. */
export const DRIFT_MIN_WIND_MPH = 5;

/** Consecutive uses of one mode of action before resistance risk bites. */
export const RESISTANCE_ROTATION_USES = 2;

/** Yield/efficacy debit applied when resistance pressure is building. */
export const RESISTANCE_PENALTY_PCT = 0.1;

/** Why an application or harvest was refused under a label. */
export type LabelViolationReason =
  | 'WIND_SPEED'
  | 'DRIFT_OFF_TARGET'
  | 'INVERSION'
  | 'RAINFAST'
  | 'TEMPERATURE'
  | 'PHI'
  | 'REI'
  | 'BUFFER'
  | 'POLLINATOR'
  | 'STAGE_CUTOFF'
  | 'PLANT_BACK'
  | 'MAX_RATE'
  | 'ANNUAL_RATE'
  | 'RUP_UNCERTIFIED';

/** A product label's published operational limits. */
export interface ProductLabel {
  readonly productId: string;
  /** Maximum wind speed for a labelled application, mph. */
  readonly maxWindMph: number;
  /** Hours of dry weather required after application, rainfast interval. */
  readonly rainfastHours: number;
  /** Pre-harvest interval in days between application and harvest. */
  readonly phiDays: number;
  /** Re-entry interval in hours for people and livestock. */
  readonly reiHours: number;
  /** Setback from water bodies and sensitive areas, metres. */
  readonly bufferM: number;
  /** Maximum single-application rate, lb per acre. */
  readonly maxRateLbPerAcre: number;
  /** Maximum cumulative rate over the season, lb per acre. */
  readonly annualMaxRateLbPerAcre?: number;
  /** Days the treated ground must wait before a follow-on crop, plant-back. */
  readonly plantBackDays?: number;
  /** Last crop stage at which the product may still be applied. */
  readonly stageCutoffStage?: string;
  /** Restricted-use pesticide: applicator certification required. */
  readonly restrictedUse?: boolean;
  readonly minTemperatureF?: number;
  readonly maxTemperatureF?: number;
  /** Pollinator-protective label: no application while bloom/foraging. */
  readonly bloomRestricted?: boolean;
}

/** Conditions at the moment the application or harvest is requested. */
export interface ApplicationConditions {
  readonly windMph: number;
  /** Wind carrying droplets toward a neighbour, water body or hives. */
  readonly windTowardSensitive?: boolean;
  /** Temperature inversion trapping droplets near the ground. */
  readonly inversion?: boolean;
  /** Hours of dry weather since the last rain. */
  readonly hoursSinceRain: number;
  readonly temperatureF: number;
  /** Application day, used for PHI and plant-back arithmetic. */
  readonly day: number;
  /** Requested harvest day, checked against PHI. */
  readonly harvestDay?: number;
  /** Hours since this product was applied, checked against REI. */
  readonly hoursSinceApplication?: number;
  /** Distance to the nearest water body or sensitive area, metres. */
  readonly distanceToSensitiveM?: number;
  /** Current crop stage and the stage ladder it is compared against. */
  readonly cropStage?: string;
  readonly stageLadder?: readonly string[];
  /** Bloom present and colonies foraging on the field. */
  readonly bloomActive?: boolean;
  readonly coloniesForaging?: boolean;
  /** Applicator holds the restricted-use certification. */
  readonly applicatorCertified?: boolean;
  /** Requested rate, lb per acre. */
  readonly rateLbPerAcre: number;
  /** Rate already applied this season to the same ground, lb per acre. */
  readonly annualAppliedLbPerAcre?: number;
  /** Days since the previous crop was taken off, for plant-back. */
  readonly plantBackElapsedDays?: number;
}

/** Outcome of checking an action against a label. */
export interface LabelCheck {
  readonly allowed: boolean;
  readonly code?: typeof LABEL_VIOLATION_CODE;
  readonly reason?: LabelViolationReason;
  readonly detail?: string;
}

const OK: LabelCheck = { allowed: true };

function refuse(reason: LabelViolationReason, detail: string): LabelCheck {
  return { allowed: false, code: LABEL_VIOLATION_CODE, reason, detail };
}

/** Whether the wind sits inside the labelled band. */
export function windWithinLimit(windMph: number, maxWindMph: number): boolean {
  assertFinite(windMph, 'wind');
  assertFinite(maxWindMph, 'max wind');
  return windMph <= maxWindMph;
}

/** Whether enough dry hours have passed for the product to be rainfast. */
export function rainfastMet(
  hoursSinceRain: number,
  requiredHours: number,
): boolean {
  assertFinite(hoursSinceRain, 'hours since rain');
  assertFinite(requiredHours, 'rainfast requirement');
  return hoursSinceRain >= requiredHours;
}

/** Day before which harvest is refused by the pre-harvest interval. */
export function phiUntilDay(applicationDay: number, phiDays: number): number {
  assertInteger(applicationDay, 'application day');
  assertInteger(phiDays, 'PHI days');
  if (phiDays < 0) {
    throw new RangeError('PHI days must be non-negative');
  }
  return applicationDay + phiDays;
}

/** Whether a requested harvest day clears the pre-harvest interval. */
export function harvestAllowed(
  applicationDay: number,
  phiDays: number,
  harvestDay: number,
): boolean {
  assertInteger(harvestDay, 'harvest day');
  return harvestDay >= phiUntilDay(applicationDay, phiDays);
}

/** Whether re-entry is allowed after the re-entry interval has elapsed. */
export function reentryAllowed(
  hoursSinceApplication: number,
  reiHours: number,
): boolean {
  assertFinite(hoursSinceApplication, 'hours since application');
  assertFinite(reiHours, 're-entry interval');
  return hoursSinceApplication >= reiHours;
}

/** Whether the application keeps the required water/sensitive-area setback. */
export function bufferMet(
  distanceToSensitiveM: number | undefined,
  bufferM: number,
): boolean {
  assertFinite(bufferM, 'buffer');
  if (bufferM < 0) {
    throw new RangeError('buffer must be non-negative');
  }
  // No sensitive feature reported means the setback is not threatened.
  if (distanceToSensitiveM === undefined) return true;
  assertFinite(distanceToSensitiveM, 'distance to sensitive area');
  return distanceToSensitiveM >= bufferM;
}

/** Whether the requested rate sits inside the labelled ceiling. */
export function rateWithinLabel(
  rateLbPerAcre: number,
  maxRateLbPerAcre: number,
): boolean {
  assertFinite(rateLbPerAcre, 'rate');
  assertFinite(maxRateLbPerAcre, 'maximum rate');
  return rateLbPerAcre <= maxRateLbPerAcre;
}

/** Whether the season's cumulative rate stays under the annual ceiling. */
export function annualRateWithinLabel(
  appliedLbPerAcre: number,
  additionalLbPerAcre: number,
  annualMaxRateLbPerAcre: number,
): boolean {
  assertFinite(appliedLbPerAcre, 'applied rate');
  assertFinite(additionalLbPerAcre, 'additional rate');
  assertFinite(annualMaxRateLbPerAcre, 'annual maximum rate');
  return appliedLbPerAcre + additionalLbPerAcre <= annualMaxRateLbPerAcre;
}

/** Whether a restricted-use product may be applied by this applicator. */
export function rupPermitted(
  restrictedUse: boolean | undefined,
  applicatorCertified: boolean | undefined,
): boolean {
  if (restrictedUse !== true) return true;
  return applicatorCertified === true;
}

/** Whether the crop stage is still inside the labelled cut-off. */
export function stageAllowed(
  cropStage: string | undefined,
  stageLadder: readonly string[] | undefined,
  stageCutoffStage: string | undefined,
): boolean {
  if (cropStage === undefined || stageCutoffStage === undefined) return true;
  if (stageLadder === undefined || stageLadder.length === 0) return true;
  const currentIndex = stageLadder.indexOf(cropStage);
  const cutoffIndex = stageLadder.indexOf(stageCutoffStage);
  if (currentIndex < 0 || cutoffIndex < 0) return true;
  return currentIndex <= cutoffIndex;
}

/** Whether the plant-back interval has elapsed since the previous crop. */
export function plantBackMet(
  elapsedDays: number | undefined,
  plantBackDays: number | undefined,
): boolean {
  if (plantBackDays === undefined) return true;
  if (elapsedDays === undefined) return false;
  assertFinite(elapsedDays, 'plant-back elapsed days');
  return elapsedDays >= plantBackDays;
}

/** Whether pollinator protection allows the application right now. */
export function pollinatorAllowed(
  label: ProductLabel,
  conditions: Pick<ApplicationConditions, 'bloomActive' | 'coloniesForaging'>,
): boolean {
  if (label.bloomRestricted !== true) return true;
  return !(
    conditions.bloomActive === true && conditions.coloniesForaging === true
  );
}

/**
 * Drift is a direction problem as much as a speed problem: a moderate wind
 * carrying droplets toward a neighbour or hives is refused even when the
 * labelled wind ceiling is not reached.
 */
export function driftOffTarget(
  windMph: number,
  windTowardSensitive: boolean | undefined,
): boolean {
  assertFinite(windMph, 'wind');
  return windTowardSensitive === true && windMph >= DRIFT_MIN_WIND_MPH;
}

/** Whether a neighbour or beekeeper complaint is likely after an application. */
export function complaintLikely(input: {
  readonly windMph: number;
  readonly windTowardSensitive: boolean;
  readonly distanceToSensitiveM?: number;
  readonly bufferM: number;
}): boolean {
  if (!input.windTowardSensitive) return false;
  if (input.windMph < DRIFT_MIN_WIND_MPH) return false;
  if (input.distanceToSensitiveM === undefined) return false;
  return input.distanceToSensitiveM < input.bufferM * 2;
}

/** Rate the sprayer actually lays down given its calibration error. */
export function appliedRateLbPerAcre(
  targetRateLbPerAcre: number,
  calibrationErrorPct: number,
): number {
  assertFinite(targetRateLbPerAcre, 'target rate');
  assertFinite(calibrationErrorPct, 'calibration error');
  if (targetRateLbPerAcre < 0) {
    throw new RangeError('target rate must be non-negative');
  }
  return (
    Math.round(targetRateLbPerAcre * (1 + calibrationErrorPct) * 1000) / 1000
  );
}

/** Resistance pressure from repeating one herbicide mode of action. */
export function resistancePenaltyPct(consecutiveUsesOfMode: number): number {
  if (
    !Number.isSafeInteger(consecutiveUsesOfMode) ||
    consecutiveUsesOfMode < 0
  ) {
    throw new RangeError(
      'consecutive uses must be a non-negative safe integer',
    );
  }
  if (consecutiveUsesOfMode < RESISTANCE_ROTATION_USES) return 0;
  return (
    RESISTANCE_PENALTY_PCT *
    (consecutiveUsesOfMode - RESISTANCE_ROTATION_USES + 1)
  );
}

/**
 * Checks an application against every constraint on its label and returns the
 * first refusal. Harvest and re-entry reuse the PHI and REI helpers so the
 * same label governs both.
 */
export function checkApplicationLabel(
  label: ProductLabel,
  conditions: ApplicationConditions,
): LabelCheck {
  if (!windWithinLimit(conditions.windMph, label.maxWindMph)) {
    return refuse(
      'WIND_SPEED',
      `wind ${conditions.windMph} mph exceeds label limit ${label.maxWindMph} mph`,
    );
  }
  if (driftOffTarget(conditions.windMph, conditions.windTowardSensitive)) {
    return refuse(
      'DRIFT_OFF_TARGET',
      'wind is carrying droplets toward a sensitive area',
    );
  }
  if (conditions.inversion === true) {
    return refuse('INVERSION', 'temperature inversion traps droplets');
  }
  if (!rainfastMet(conditions.hoursSinceRain, label.rainfastHours)) {
    return refuse(
      'RAINFAST',
      `${conditions.hoursSinceRain} dry hours short of ${label.rainfastHours}`,
    );
  }
  if (
    (label.minTemperatureF !== undefined &&
      conditions.temperatureF < label.minTemperatureF) ||
    (label.maxTemperatureF !== undefined &&
      conditions.temperatureF > label.maxTemperatureF)
  ) {
    return refuse(
      'TEMPERATURE',
      `temperature ${conditions.temperatureF} F outside the labelled band`,
    );
  }
  if (!rateWithinLabel(conditions.rateLbPerAcre, label.maxRateLbPerAcre)) {
    return refuse(
      'MAX_RATE',
      `rate ${conditions.rateLbPerAcre} lb/ac exceeds ${label.maxRateLbPerAcre} lb/ac`,
    );
  }
  if (
    label.annualMaxRateLbPerAcre !== undefined &&
    !annualRateWithinLabel(
      conditions.annualAppliedLbPerAcre ?? 0,
      conditions.rateLbPerAcre,
      label.annualMaxRateLbPerAcre,
    )
  ) {
    return refuse(
      'ANNUAL_RATE',
      `cumulative rate exceeds ${label.annualMaxRateLbPerAcre} lb/ac`,
    );
  }
  if (!rupPermitted(label.restrictedUse, conditions.applicatorCertified)) {
    return refuse(
      'RUP_UNCERTIFIED',
      'restricted-use product requires certification',
    );
  }
  if (
    !stageAllowed(
      conditions.cropStage,
      conditions.stageLadder,
      label.stageCutoffStage,
    )
  ) {
    return refuse(
      'STAGE_CUTOFF',
      `crop stage ${conditions.cropStage ?? 'unknown'} is past the labelled cut-off`,
    );
  }
  if (!plantBackMet(conditions.plantBackElapsedDays, label.plantBackDays)) {
    return refuse(
      'PLANT_BACK',
      `plant-back interval of ${label.plantBackDays} days has not elapsed`,
    );
  }
  if (!pollinatorAllowed(label, conditions)) {
    return refuse(
      'POLLINATOR',
      'label restricts application while bloom is on and colonies are foraging',
    );
  }
  if (!bufferMet(conditions.distanceToSensitiveM, label.bufferM)) {
    return refuse(
      'BUFFER',
      `setback shorter than the ${label.bufferM} m label buffer`,
    );
  }
  if (
    conditions.harvestDay !== undefined &&
    !harvestAllowed(conditions.day, label.phiDays, conditions.harvestDay)
  ) {
    return refuse(
      'PHI',
      `harvest is inside the ${label.phiDays}-day pre-harvest interval`,
    );
  }
  if (
    conditions.hoursSinceApplication !== undefined &&
    !reentryAllowed(conditions.hoursSinceApplication, label.reiHours)
  ) {
    return refuse(
      'REI',
      `${conditions.hoursSinceApplication} hours short of the ${label.reiHours}-hour re-entry interval`,
    );
  }
  return OK;
}

function assertFinite(value: number, name: string): void {
  if (!Number.isFinite(value)) {
    throw new RangeError(`${name} must be finite`);
  }
}

function assertInteger(value: number, name: string): void {
  if (!Number.isSafeInteger(value)) {
    throw new RangeError(`${name} must be a safe integer`);
  }
}

/**
 * Provisional per-product label summary for the catalog's crop-protection
 * SKUs (units match the catalog: L/ac). Rates, PHI windows, wind caps and
 * bee-hazard flags are provisional magnitudes pending label review; they drive
 * advisories, phytotoxicity, drift exposure and PHI dockage — never a block.
 */
export interface ProtectionLabel {
  readonly maxRateLPerAcre: number;
  readonly phiDays: number;
  readonly maxWindMs: number;
  readonly bloomRestricted: boolean;
  /** Dry hours required after application; provisional label values. */
  readonly rainfastHours?: number;
  /** Setback from water/sensitive areas, metres. */
  readonly bufferM?: number;
  /** Last crop stage at which the product may still be applied. */
  readonly stageCutoffStage?: string;
  /** Days before a follow-on crop may be planted. */
  readonly plantBackDays?: number;
  /** Season cumulative rate ceiling, L/ac. */
  readonly annualMaxRateLPerAcre?: number;
  /** Calm clear conditions can trap droplets; label warns about inversions. */
  readonly inversionSensitive?: boolean;
  readonly minTemperatureF?: number;
  readonly maxTemperatureF?: number;
  readonly restrictedUse?: boolean;
}

export const CROP_PROTECTION_LABELS: Readonly<Record<string, ProtectionLabel>> =
  {
    'herbicide-broadleaf': {
      maxRateLPerAcre: 2.5,
      phiDays: 30,
      maxWindMs: 4.5,
      bloomRestricted: true,
      rainfastHours: 6,
      bufferM: 15,
      stageCutoffStage: 'flowering',
      plantBackDays: 14,
      annualMaxRateLPerAcre: 5.0,
      inversionSensitive: true,
      minTemperatureF: 40,
      maxTemperatureF: 90,
    },
    'herbicide-grass': {
      maxRateLPerAcre: 1.5,
      phiDays: 30,
      maxWindMs: 4.5,
      bloomRestricted: true,
      rainfastHours: 4,
      bufferM: 10,
      stageCutoffStage: 'vegetative',
      plantBackDays: 10,
      annualMaxRateLPerAcre: 3.0,
      inversionSensitive: true,
      minTemperatureF: 40,
      maxTemperatureF: 90,
    },
    'insecticide-generic': {
      maxRateLPerAcre: 0.75,
      phiDays: 21,
      maxWindMs: 4.5,
      bloomRestricted: true,
      rainfastHours: 4,
      bufferM: 20,
      stageCutoffStage: 'grain_fill',
      plantBackDays: 7,
      annualMaxRateLPerAcre: 1.5,
      inversionSensitive: true,
      minTemperatureF: 50,
      maxTemperatureF: 95,
      restrictedUse: true,
    },
    'fungicide-generic': {
      maxRateLPerAcre: 1.0,
      phiDays: 14,
      maxWindMs: 6.0,
      bloomRestricted: true,
      rainfastHours: 2,
      bufferM: 10,
      stageCutoffStage: 'grain_fill',
      plantBackDays: 0,
      annualMaxRateLPerAcre: 2.0,
      minTemperatureF: 40,
      maxTemperatureF: 90,
    },
  };

/** Crop stage ladder used for labelled stage cut-offs. */
export const CROP_STAGE_LADDER = [
  'planted',
  'emergence',
  'vegetative',
  'flowering',
  'grain_fill',
  'mature',
] as const;

/** Converts a provisional catalog protection label into a full product label. */
export function protectionProductLabel(
  productId: string,
  label: ProtectionLabel,
): ProductLabel {
  return {
    productId,
    maxWindMph: label.maxWindMs * 2.2369362920544,
    rainfastHours: label.rainfastHours ?? 0,
    phiDays: label.phiDays,
    reiHours: 12,
    bufferM: label.bufferM ?? 0,
    maxRateLbPerAcre: label.maxRateLPerAcre,
    ...(label.annualMaxRateLPerAcre === undefined
      ? {}
      : { annualMaxRateLbPerAcre: label.annualMaxRateLPerAcre }),
    ...(label.plantBackDays === undefined
      ? {}
      : { plantBackDays: label.plantBackDays }),
    ...(label.stageCutoffStage === undefined
      ? {}
      : { stageCutoffStage: label.stageCutoffStage }),
    ...(label.restrictedUse === undefined
      ? {}
      : { restrictedUse: label.restrictedUse }),
    ...(label.minTemperatureF === undefined
      ? {}
      : { minTemperatureF: label.minTemperatureF }),
    ...(label.maxTemperatureF === undefined
      ? {}
      : { maxTemperatureF: label.maxTemperatureF }),
    bloomRestricted: label.bloomRestricted,
  };
}

/** Every label constraint the supplied conditions cut, in evaluation order. */
export function applicationViolationReasons(
  label: ProductLabel,
  conditions: ApplicationConditions,
): readonly LabelViolationReason[] {
  const reasons: LabelViolationReason[] = [];
  if (!windWithinLimit(conditions.windMph, label.maxWindMph)) {
    reasons.push('WIND_SPEED');
  }
  if (driftOffTarget(conditions.windMph, conditions.windTowardSensitive)) {
    reasons.push('DRIFT_OFF_TARGET');
  }
  if (conditions.inversion === true) reasons.push('INVERSION');
  if (!rainfastMet(conditions.hoursSinceRain, label.rainfastHours)) {
    reasons.push('RAINFAST');
  }
  if (
    (label.minTemperatureF !== undefined &&
      conditions.temperatureF < label.minTemperatureF) ||
    (label.maxTemperatureF !== undefined &&
      conditions.temperatureF > label.maxTemperatureF)
  ) {
    reasons.push('TEMPERATURE');
  }
  if (!rateWithinLabel(conditions.rateLbPerAcre, label.maxRateLbPerAcre)) {
    reasons.push('MAX_RATE');
  }
  if (
    label.annualMaxRateLbPerAcre !== undefined &&
    !annualRateWithinLabel(
      conditions.annualAppliedLbPerAcre ?? 0,
      conditions.rateLbPerAcre,
      label.annualMaxRateLbPerAcre,
    )
  ) {
    reasons.push('ANNUAL_RATE');
  }
  if (!rupPermitted(label.restrictedUse, conditions.applicatorCertified)) {
    reasons.push('RUP_UNCERTIFIED');
  }
  if (
    !stageAllowed(
      conditions.cropStage,
      conditions.stageLadder,
      label.stageCutoffStage,
    )
  ) {
    reasons.push('STAGE_CUTOFF');
  }
  if (!plantBackMet(conditions.plantBackElapsedDays, label.plantBackDays)) {
    reasons.push('PLANT_BACK');
  }
  if (!pollinatorAllowed(label, conditions)) reasons.push('POLLINATOR');
  if (!bufferMet(conditions.distanceToSensitiveM, label.bufferM)) {
    reasons.push('BUFFER');
  }
  if (
    conditions.harvestDay !== undefined &&
    !harvestAllowed(conditions.day, label.phiDays, conditions.harvestDay)
  ) {
    reasons.push('PHI');
  }
  if (
    conditions.hoursSinceApplication !== undefined &&
    !reentryAllowed(conditions.hoursSinceApplication, label.reiHours)
  ) {
    reasons.push('REI');
  }
  return reasons;
}
