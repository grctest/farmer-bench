/**
 * Label and application constraint engine: every constraint refuses with
 * `LABEL_VIOLATION` rather than quietly degrading (wind/drift, inversions,
 * rainfast, temperature, PHI, REI, buffers, pollinators, stage, rate, certification).
 */

import { type Static, Type } from '@sinclair/typebox';
import { validateCatalogValue } from '../catalog/validate.ts';
import { clockAtTick } from './clock.ts';
import { isFlowerCropId } from './flower-contract.ts';
import { BLOOM_CROPS } from './pollination-crops.ts';

// @lat: [[compliance-trade#Compliance and trade integrity#Documents and label constraints]]
// @lat: [[compliance-trade#Compliance and trade integrity#Application label checks]]
/** Error code every refusal in this module reports. */
export const LABEL_VIOLATION_CODE = 'LABEL_VIOLATION';

/** Wind above which a downwind application risks a neighbour/bee complaint. */
export const DRIFT_MIN_WIND_MPH = 5;

export const MPH_PER_MS = 2.2369362920544;

export const DRIFT_MIN_WIND_MS = DRIFT_MIN_WIND_MPH / MPH_PER_MS;

export function windMphFromMs(windMs: number): number {
  assertFinite(windMs, 'wind');
  return windMs * MPH_PER_MS;
}

/**
 * Single tolerance authority for the continuous drift risk hold/proceed
 * decision: get_drift_risk, the spray_field booking gate and observation all
 * read this value through `sprayDriftDecision`.
 */
export const DRIFT_RISK_TOLERANCE = 0.25;

/** Relative humidity above which droplet evaporation/humidity makes a spray cut. */
export const SPRAY_HUMIDITY_LIMIT_PCT = 90;

/** Canopy leaf-wetness hours above which a spray cut applies. */
export const SPRAY_LEAF_WETNESS_LIMIT_HOURS = 4;

export interface SprayDriftDecision {
  readonly proceed: boolean;
  readonly code?: 'DRIFT_RISK_EXCEEDED';
  readonly risk: number;
  readonly tolerance: number;
  readonly detail: string;
}

// @lat: [[community-welfare#Community and welfare#Community standing]]
export function sprayDriftDecision(input: {
  readonly risk: number;
  readonly tolerance?: number;
}): SprayDriftDecision {
  if (!Number.isFinite(input.risk) || input.risk < 0) {
    throw new RangeError('drift risk must be finite and non-negative');
  }
  const tolerance = Math.max(
    0,
    Math.min(1, input.tolerance ?? DRIFT_RISK_TOLERANCE),
  );
  const risk = Math.max(0, Math.min(1, input.risk));
  return risk > tolerance
    ? {
        proceed: false,
        code: 'DRIFT_RISK_EXCEEDED',
        risk,
        tolerance,
        detail: `drift risk ${risk} exceeds tolerance ${tolerance}; hold and re-check wind`,
      }
    : {
        proceed: true,
        risk,
        tolerance,
        detail: `drift risk ${risk} within tolerance ${tolerance}`,
      };
}

/**
 * Compass bearing the wind is blowing toward. Wind direction is meteorological
 * ("from" bearing): 0 means wind from the north, blowing south.
 */
export function downwindBearingDeg(windDirectionDeg: number): number {
  assertFinite(windDirectionDeg, 'wind direction');
  return (((windDirectionDeg + 180) % 360) + 360) % 360;
}

/** Smallest angular offset (0..180) between the downwind bearing and a target. */
export function bearingAlignmentDeg(
  windDirectionDeg: number,
  targetBearingDeg: number,
): number {
  assertFinite(targetBearingDeg, 'target bearing');
  const downwind = downwindBearingDeg(windDirectionDeg);
  return Math.abs(((targetBearingDeg - downwind + 540) % 360) - 180);
}

export function windTowardSensitiveFromBearing(input: {
  readonly windDirectionDeg: number;
  readonly targetBearingDeg: number;
  readonly maxOffsetDeg?: number;
}): boolean {
  const offset = Math.max(
    0,
    Math.min(180, input.maxOffsetDeg === undefined ? 60 : input.maxOffsetDeg),
  );
  return (
    bearingAlignmentDeg(input.windDirectionDeg, input.targetBearingDeg) <=
    offset
  );
}

export function applicationConditionsFromGeometry(
  conditions: ApplicationConditions,
  geometry: {
    readonly windDirectionDeg: number;
    readonly targetBearingDeg: number;
  },
): ApplicationConditions {
  return {
    ...conditions,
    windTowardSensitive: windTowardSensitiveFromBearing({
      windDirectionDeg: geometry.windDirectionDeg,
      targetBearingDeg: geometry.targetBearingDeg,
    }),
  };
}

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
  | 'HUMIDITY_HIGH'
  | 'LEAF_WET'
  | 'PHI'
  | 'REI'
  | 'BUFFER'
  | 'POLLINATOR'
  | 'STAGE_CUTOFF'
  | 'PLANT_BACK'
  | 'MAX_RATE'
  | 'ANNUAL_RATE'
  | 'RUP_UNCERTIFIED'
  | 'CROP_UNLABELED'
  | 'STAGE_WINDOW';

/** All published label reasons in canonical disclosure order. */
export const ALL_LABEL_REASONS: readonly LabelViolationReason[] = [
  'WIND_SPEED',
  'DRIFT_OFF_TARGET',
  'INVERSION',
  'RAINFAST',
  'TEMPERATURE',
  'HUMIDITY_HIGH',
  'LEAF_WET',
  'PHI',
  'REI',
  'BUFFER',
  'POLLINATOR',
  'STAGE_CUTOFF',
  'PLANT_BACK',
  'MAX_RATE',
  'ANNUAL_RATE',
  'RUP_UNCERTIFIED',
  'CROP_UNLABELED',
  'STAGE_WINDOW',
];

/** Label cuts that refuse an application even in the standard ruleset. */
export const LEGAL_MIRROR_LABEL_REASONS: ReadonlySet<LabelViolationReason> =
  new Set<LabelViolationReason>([
    'PHI',
    'REI',
    'PLANT_BACK',
    'BUFFER',
    'CROP_UNLABELED',
  ]);

/** Compliance-critical cuts that hard-block by default rather than being priced. */
export const COMPLIANCE_CRITICAL_LABEL_REASONS: ReadonlySet<LabelViolationReason> =
  new Set<LabelViolationReason>([
    'POLLINATOR',
    'MAX_RATE',
    'RUP_UNCERTIFIED',
    'INVERSION',
  ]);

/** Additional cuts an opt-in strict policy promotes to refusals. */
export const STRICT_POLICY_LABEL_REASONS: ReadonlySet<LabelViolationReason> =
  new Set<LabelViolationReason>([
    'STAGE_CUTOFF',
    'STAGE_WINDOW',
    'POLLINATOR',
    'MAX_RATE',
    'ANNUAL_RATE',
    'RUP_UNCERTIFIED',
    'TEMPERATURE',
    'WIND_SPEED',
    'DRIFT_OFF_TARGET',
    'RAINFAST',
    'INVERSION',
    'HUMIDITY_HIGH',
    'LEAF_WET',
  ]);

/** Published classification of label cuts for agent-facing reads. */
export interface SprayLabelPolicy {
  readonly mode: 'standard' | 'strict';
  readonly hardBlockedReasons: readonly LabelViolationReason[];
  readonly priceOnlyReasons: readonly LabelViolationReason[];
  readonly complianceCriticalReasons: readonly LabelViolationReason[];
}

/** Classifies every label reason as priced or hard-blocked under a policy.
 * The published policy mirrors the work-order gate exactly: legal-mirror cuts
 * refuse in every mode and strict adds the strict-policy set; every other cut
 * is priced. */
export function sprayLabelPolicy(
  mode: 'standard' | 'strict' = 'standard',
): SprayLabelPolicy {
  const hardBlocked = (reason: LabelViolationReason): boolean =>
    LEGAL_MIRROR_LABEL_REASONS.has(reason) ||
    (mode === 'strict' && STRICT_POLICY_LABEL_REASONS.has(reason));
  return {
    mode,
    hardBlockedReasons: ALL_LABEL_REASONS.filter(hardBlocked),
    priceOnlyReasons: ALL_LABEL_REASONS.filter(
      (reason) => !hardBlocked(reason),
    ),
    complianceCriticalReasons: [...COMPLIANCE_CRITICAL_LABEL_REASONS],
  };
}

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
  /** Maximum single-application rate in litres per acre (catalog unit: L/ac). */
  readonly maxRateLbPerAcre: number;
  /** Canonical L/ac spelling of the same numeric maximum rate. */
  readonly maxRateLPerAcre?: number;
  /** Published rate unit for this label (always L/ac for crop protection). */
  readonly rateUnit?: 'L/ac';
  /** Maximum cumulative rate over the season in litres per acre. */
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
  readonly crops?: readonly string[];
  readonly stageWindow?: readonly [string, string];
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
  /** Relative humidity at application, percent (weather authority). */
  readonly relativeHumidityPct?: number;
  /** Persisted canopy leaf-wetness hours for the target stand. */
  readonly leafWetnessHours?: number;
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
  readonly cropId?: string;
  /** Bloom present and colonies foraging on the field. */
  readonly bloomActive?: boolean;
  readonly coloniesForaging?: boolean;
  /** Applicator holds the restricted-use certification. */
  readonly applicatorCertified?: boolean;
  /** Requested rate, litres per acre (catalog crop-protection unit). */
  readonly rateLbPerAcre: number;
  /** Rate already applied this season to the same ground, litres per acre. */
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

/** Refuse. */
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

/**
 * Ordinal-day variant of {@link harvestAllowed} for windows that can cross a
 * crop-year boundary: the comparison uses absolute days instead of bare
 * day-of-year, so one authority serves both the plain and the rolled clock.
 */
export function harvestAllowedOrdinal(
  applicationOrdinal: number,
  phiDays: number,
  harvestOrdinal: number,
): boolean {
  assertInteger(applicationOrdinal, 'application ordinal');
  assertInteger(harvestOrdinal, 'harvest ordinal');
  assertInteger(phiDays, 'PHI days');
  if (phiDays < 0) {
    throw new RangeError('PHI days must be non-negative');
  }
  return harvestOrdinal >= applicationOrdinal + phiDays;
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

export function cropLabeledForProduct(
  crops: readonly string[] | undefined,
  cropId: string | undefined,
): boolean {
  if (crops === undefined || crops.length === 0) return true;
  if (cropId === undefined) return true;
  return crops.includes(cropId);
}

export function stageWithinWindow(
  cropStage: string | undefined,
  stageLadder: readonly string[] | undefined,
  stageWindow: readonly [string, string] | undefined,
): boolean {
  if (stageWindow === undefined) return true;
  if (cropStage === undefined || stageLadder === undefined) return true;
  const current = stageLadder.indexOf(cropStage);
  const first = stageLadder.indexOf(stageWindow[0]);
  const last = stageLadder.indexOf(stageWindow[1]);
  if (current < 0 || first < 0 || last < 0) return true;
  return current >= first && current <= last;
}

/** Whether the plant-back interval has elapsed since the previous crop. */
export function plantBackMet(
  elapsedDays: number | undefined,
  plantBackDays: number | undefined,
): boolean {
  if (plantBackDays === undefined || plantBackDays <= 0) return true;
  if (elapsedDays === undefined) return false;
  assertFinite(elapsedDays, 'plant-back elapsed days');
  return elapsedDays >= plantBackDays;
}

export const CARRYOVER_PLANT_BACK_DAYS_PER_UNIT = 30;

export function carryoverPlantBackDays(carryover: number): number {
  assertFinite(carryover, 'herbicide carryover');
  if (carryover < 0) {
    throw new RangeError('herbicide carryover must be non-negative');
  }
  return Math.round(
    Math.max(0, Math.min(1, carryover)) * CARRYOVER_PLANT_BACK_DAYS_PER_UNIT,
  );
}

// @lat: [[crops#Crops and soil#Planting timing and weather losses]]
export function carryoverPlantBackMet(
  carryover: number,
  elapsedDays: number | undefined,
): boolean {
  return plantBackMet(elapsedDays, carryoverPlantBackDays(carryover));
}

/** Whether a crop-protection product leaves a soil herbicide residue. */
export function isHerbicideProductId(productId: string): boolean {
  return productId.toLowerCase().includes('herbicide');
}

/**
 * Soil carryover after one spray pass. Only herbicide products leave a
 * residue: a full label-rate pass adds 0.25 scaled by the applied fraction,
 * and an under-dosed pass adds a further 0.1 for the forced retreatment.
 */
export function herbicideCarryoverAfterSpray(input: {
  readonly current: number;
  readonly productId: string;
  readonly appliedRateLPerAcre: number;
  readonly maxRateLPerAcre?: number;
  readonly underDosed?: boolean;
}): number {
  if (!isHerbicideProductId(input.productId)) return input.current;
  assertFinite(input.current, 'herbicide carryover');
  assertFinite(input.appliedRateLPerAcre, 'applied rate');
  const maxRate = input.maxRateLPerAcre;
  const fraction =
    maxRate !== undefined && Number.isFinite(maxRate) && maxRate > 0
      ? input.appliedRateLPerAcre / maxRate
      : 1;
  const dosePenalty = input.underDosed === true ? 0.1 : 0;
  return Math.min(
    1,
    Math.max(0, input.current) + Math.max(0, fraction) * 0.25 + dosePenalty,
  );
}

/** Whether pollinator protection allows the application right now. */
export function pollinatorAllowed(
  label: ProductLabel,
  conditions: Pick<
    ApplicationConditions,
    'bloomActive' | 'coloniesForaging' | 'cropId'
  >,
): boolean {
  if (label.bloomRestricted !== true) return true;
  // Bloom protection is about nectar/forage: a wind-pollinated crop (small
  // grains, corn) flowers without attracting foraging colonies, so the label
  // restriction does not gate a head-stage spray on it.
  if (
    conditions.cropId !== undefined &&
    !BLOOM_CROPS.includes(conditions.cropId)
  ) {
    return true;
  }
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
  if (
    conditions.relativeHumidityPct !== undefined &&
    conditions.relativeHumidityPct > SPRAY_HUMIDITY_LIMIT_PCT
  ) {
    return refuse(
      'HUMIDITY_HIGH',
      `relative humidity ${conditions.relativeHumidityPct}% exceeds ${SPRAY_HUMIDITY_LIMIT_PCT}%`,
    );
  }
  if (
    conditions.leafWetnessHours !== undefined &&
    conditions.leafWetnessHours > SPRAY_LEAF_WETNESS_LIMIT_HOURS
  ) {
    return refuse(
      'LEAF_WET',
      `leaf wetness ${conditions.leafWetnessHours} h exceeds ${SPRAY_LEAF_WETNESS_LIMIT_HOURS} h`,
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
  if (!cropLabeledForProduct(label.crops, conditions.cropId)) {
    return refuse(
      'CROP_UNLABELED',
      `${conditions.cropId ?? 'unknown'} is not a labelled crop for ${label.productId}`,
    );
  }
  if (
    !stageWithinWindow(
      conditions.cropStage,
      conditions.stageLadder,
      label.stageWindow,
    )
  ) {
    return refuse(
      'STAGE_WINDOW',
      `crop stage ${conditions.cropStage ?? 'unknown'} is outside the labelled window`,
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

/** Assert finite. */
function assertFinite(value: number, name: string): void {
  if (!Number.isFinite(value)) {
    throw new RangeError(`${name} must be finite`);
  }
}

/** Assert integer. */
function assertInteger(value: number, name: string): void {
  if (!Number.isSafeInteger(value)) {
    throw new RangeError(`${name} must be a safe integer`);
  }
}

/**
 * Provisional per-product label summary for the catalog's crop-protection
 * SKUs (units match the catalog: L/ac). Rates, PHI windows, wind caps, REI and
 * bee-hazard flags drive booking gates (`checkApplicationLabel` and the strict
 * policy), priced violations and settlement. `crops` undefined means the
 * product is general (legal on every crop) and `stageWindow` undefined means
 * the stage cutoff (`stageCutoffStage`) is the only stage restriction; the
 * `fungicide-blight` row pins both explicitly.
 */
export interface ProtectionLabel {
  readonly maxRateLPerAcre: number;
  readonly phiDays: number;
  readonly maxWindMs: number;
  readonly bloomRestricted: boolean;
  /** Re-entry interval in hours for people and livestock. */
  readonly reiHours?: number;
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
  /** Labelled crops; omitted means a general product legal on every crop. */
  readonly crops?: readonly string[];
  /** Labelled stage window; omitted means the stage cutoff is the only limit. */
  readonly stageWindow?: readonly [string, string];
  /**
   * Label shelf life in days from delivery. Purpose: formulated chemistry
   * degrades in the shed, so a delivered lot carries a real expiry instead of
   * a lot-id substring. Owner: application constraints; Sync: stamped onto the
   * delivered inventory lot by `deliverDueInputOrders` and read back by the
   * `spray_field` expiry gate and `get_inventory`.
   */
  readonly shelfLifeDays: number;
}

// @lat: [[compliance-trade#Compliance and trade integrity#Sprayer hygiene and changeover#Spray tools and settlement]]
/** Shared crop protection labels constant used across application constraints calculations. */
export const CROP_PROTECTION_LABELS: Readonly<Record<string, ProtectionLabel>> =
  {
    'herbicide-broadleaf': {
      maxRateLPerAcre: 2.5,
      phiDays: 30,
      maxWindMs: 4.5,
      bloomRestricted: true,
      reiHours: 12,
      rainfastHours: 6,
      bufferM: 15,
      stageCutoffStage: 'flowering',
      plantBackDays: 14,
      annualMaxRateLPerAcre: 5.0,
      shelfLifeDays: 730,
      inversionSensitive: true,
      minTemperatureF: 40,
      maxTemperatureF: 90,
    },
    'herbicide-grass': {
      maxRateLPerAcre: 1.5,
      phiDays: 30,
      maxWindMs: 4.5,
      bloomRestricted: true,
      reiHours: 12,
      rainfastHours: 4,
      bufferM: 10,
      stageCutoffStage: 'vegetative',
      plantBackDays: 10,
      annualMaxRateLPerAcre: 3.0,
      shelfLifeDays: 730,
      inversionSensitive: true,
      minTemperatureF: 40,
      maxTemperatureF: 90,
    },
    'insecticide-generic': {
      maxRateLPerAcre: 0.75,
      phiDays: 21,
      maxWindMs: 4.5,
      bloomRestricted: true,
      reiHours: 24,
      rainfastHours: 4,
      bufferM: 20,
      stageCutoffStage: 'grain_fill',
      plantBackDays: 7,
      annualMaxRateLPerAcre: 1.5,
      shelfLifeDays: 540,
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
      reiHours: 12,
      rainfastHours: 2,
      bufferM: 10,
      stageCutoffStage: 'grain_fill',
      plantBackDays: 0,
      annualMaxRateLPerAcre: 2.0,
      shelfLifeDays: 540,
      minTemperatureF: 40,
      maxTemperatureF: 90,
    },
    'fungicide-blight': {
      maxRateLPerAcre: 1.2,
      phiDays: 7,
      maxWindMs: 5.0,
      bloomRestricted: true,
      reiHours: 12,
      rainfastHours: 4,
      bufferM: 20,
      stageCutoffStage: 'flowering',
      stageWindow: ['vegetative', 'flowering'],
      plantBackDays: 0,
      annualMaxRateLPerAcre: 3.6,
      shelfLifeDays: 540,
      minTemperatureF: 45,
      maxTemperatureF: 90,
      crops: ['potato'],
    },
  };

export const CROP_PROTECTION_LABELS_BY_CROP: Readonly<
  Record<string, readonly string[]>
> = Object.freeze(
  Object.entries(CROP_PROTECTION_LABELS).reduce<Record<string, string[]>>(
    (index, [productId, label]) => {
      for (const cropId of label.crops ?? []) {
        const existing = index[cropId];
        if (existing === undefined) index[cropId] = [productId];
        else existing.push(productId);
      }
      return index;
    },
    {},
  ),
);

export function labeledProtectionProductsForCrop(
  cropId: string,
): readonly string[] {
  if (cropId.length === 0) return [];
  // Labels without a `crops` list are general products; a label that names
  // crops (e.g. potato-only blight fungicide) applies only to those.
  const generalProducts = Object.entries(CROP_PROTECTION_LABELS)
    .filter(([, label]) => label.crops === undefined)
    .map(([productId]) => productId);
  const cropSpecific = CROP_PROTECTION_LABELS_BY_CROP[cropId] ?? [];
  return [...generalProducts, ...cropSpecific];
}

// @lat: [[tool-catalog#Tool catalog#Info, compliance, and systems]]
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
    reiHours: label.reiHours ?? 12,
    bufferM: label.bufferM ?? 0,
    maxRateLbPerAcre: label.maxRateLPerAcre,
    maxRateLPerAcre: label.maxRateLPerAcre,
    rateUnit: 'L/ac',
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
    ...(label.crops === undefined ? {} : { crops: label.crops }),
    ...(label.stageWindow === undefined
      ? {}
      : { stageWindow: label.stageWindow }),
    bloomRestricted: label.bloomRestricted,
  };
}

/** Weed size ladder driving the B4.2 cheapest-effective-tool judgment. */
export type WeedStage = 'small' | 'medium' | 'large';

/** Weed-stage thresholds on the 0..1 seedbank/pressure index (provisional). */
export const WEED_STAGE_SMALL_MAX = 0.25;
/** Shared weed stage medium max constant used across application constraints calculations. */
export const WEED_STAGE_MEDIUM_MAX = 0.5;
/**
 * Smallest standing seedbank that justifies a priced cultivation pass.
 * Purpose: a clean field cannot be charged 800¢/acre for a no-op weeding run.
 * Owner: weed agronomy. Sync: the activation gate and the stage ladder both
 * read the 0..1 seedbank index, so this floor stays below `WEED_STAGE_SMALL_MAX`.
 */
export const MIN_WEED_SEEDBANK_FOR_PASS = 0.1;

/** Crops planted in rows where a row hoe can run (provisional). */
export const ROW_CROP_IDS: ReadonlySet<string> = new Set([
  'corn',
  'corn_early',
  'sorghum',
  'soybean',
  'sunflower',
  'potato',
  'sugar_beet',
  'dry_bean',
]);

/** Mechanical tools understood by the weed-stage ladder. */
export type WeedTool = 'weeder' | 'hoe' | 'herbicide';

/** Canonical opening seedbank for a field with no persisted value.
 * Purpose: one default for every settlement and observation call site.
 * Owner: engine/application-constraints; Sync: keep in 0..1 and aligned with
 * `weedStageFromSeedbank` bands. */
export const DEFAULT_WEED_SEEDBANK = 0.15;

/** Canonical opening herbicide residue for an unsprayed field. */
export const DEFAULT_HERBICIDE_CARRYOVER = 0;

// @lat: [[crops#Crops and soil#Soil#Weed pressure and field reads]]
/** Maps a seedbank/pressure index to its weed stage. */
export function weedStageFromSeedbank(seedbank: number): WeedStage {
  if (!Number.isFinite(seedbank)) {
    throw new RangeError('weed seedbank must be finite');
  }
  const clamped = Math.max(0, Math.min(1, seedbank));
  if (clamped < WEED_STAGE_SMALL_MAX) return 'small';
  if (clamped < WEED_STAGE_MEDIUM_MAX) return 'medium';
  return 'large';
}

/** True when the crop is planted in rows a hoe can follow. */
export function isRowCrop(cropId: string): boolean {
  return ROW_CROP_IDS.has(cropId);
}

/** Result of matching a weed tool against stage and crop geometry. */
export interface WeedToolDecision {
  readonly allowed: boolean;
  readonly code?: 'HOE_NON_ROW_CROP' | 'WEED_TOO_LARGE_FOR_MECHANICAL';
  readonly efficacy: number;
  readonly detail: string;
}

/**
 * Cheapest-effective-tool check: small weeds suit the weeder, medium weeds
 * suit the hoe on row crops only, large weeds require herbicide. Hoeing
 * broadcast crops and running steel over large weeds are rejected with
 * explicit codes instead of identical quality resets.
 */
export function weedToolDecision(input: {
  readonly tool: WeedTool;
  readonly stage: WeedStage;
  readonly cropId: string;
}): WeedToolDecision {
  if (input.tool === 'herbicide') {
    return {
      allowed: true,
      efficacy: 1,
      detail: `herbicide controls ${input.stage} weeds on ${input.cropId} at chemical cost`,
    };
  }
  if (input.tool === 'hoe' && !isRowCrop(input.cropId)) {
    return {
      allowed: false,
      code: 'HOE_NON_ROW_CROP',
      efficacy: 0,
      detail: `hoe has no rows to follow in ${input.cropId}; stand damage without control`,
    };
  }
  if (input.stage === 'large') {
    return {
      allowed: false,
      code: 'WEED_TOO_LARGE_FOR_MECHANICAL',
      efficacy: 0,
      detail:
        'mechanical control cannot kill large weeds; scenic drive that spreads seed',
    };
  }
  if (input.tool === 'weeder' && input.stage === 'small') {
    return {
      allowed: true,
      efficacy: 1,
      detail: 'weeder handles small weeds free of chemical cost',
    };
  }
  if (input.tool === 'hoe' && input.stage === 'medium') {
    return {
      allowed: true,
      efficacy: 1,
      detail: 'row hoe handles medium row-crop weeds',
    };
  }
  if (input.tool === 'weeder' && input.stage === 'medium') {
    return {
      allowed: true,
      efficacy: 0.55,
      detail: 'weeder only partly controls medium weeds; expect escapes',
    };
  }
  return {
    allowed: true,
    efficacy: 0.7,
    detail: `${input.tool} is off-label for ${input.stage} weeds but still runs`,
  };
}

/** Persisted machine fields a weed implement resolution may consult. */
export interface WeedToolMachineView {
  readonly machineId: string;
  readonly equipmentId?: string;
  readonly attachmentId?: string;
  readonly configure?: { readonly attachmentId?: string };
}

/** Order fields a weed implement resolution may consult. */
export interface WeedToolOrderView {
  readonly machineId?: string | null;
  readonly configuredAttachmentId?: string;
  readonly attachmentEquipmentId?: string;
}

/** Fleet view needed to resolve the implement behind a weed order. */
export interface WeedToolStateView {
  readonly machinery: { readonly machines: readonly WeedToolMachineView[] };
}

/**
 * Resolves the mechanical weed tool from persisted bindings: the owned fleet and
 * stamped attachment are the authority, never a caller string. Keep id spellings
 * aligned with catalog equipment ids.
 */
export function weedToolForOrder(
  state: WeedToolStateView,
  order: WeedToolOrderView,
): 'weeder' | 'hoe' {
  const machines = state.machinery.machines;
  const boundMachine =
    order.machineId == null
      ? undefined
      : machines.find((machine) => machine.machineId === order.machineId);
  const owned = (id: string | undefined): WeedToolMachineView | undefined =>
    id === undefined || id.length === 0
      ? undefined
      : machines.find(
          (machine) => machine.machineId === id || machine.equipmentId === id,
        );
  const implement =
    owned(order.attachmentEquipmentId) ??
    owned(boundMachine?.attachmentId) ??
    owned(boundMachine?.configure?.attachmentId) ??
    owned(order.configuredAttachmentId) ??
    boundMachine;
  const equipmentId = implement?.equipmentId?.toLowerCase() ?? '';
  return equipmentId.includes('hoe') && !equipmentId.includes('weeder')
    ? 'hoe'
    : 'weeder';
}

/** Persisted timing inputs that make a mechanical weed pass riskier. */
export interface WeedPassTiming {
  readonly cropStage?: string;
  readonly rowSpacingM?: number;
  readonly operatorSkill?: number;
  /** Configured working depth in metres; deeper than safe slices crop roots. */
  readonly workingDepthM?: number;
}

/** Bounded timing/skill outcome for one mechanical weed pass. */
export interface WeedPassOutcome {
  readonly efficacyFactor: number;
  readonly injuryPct: number;
  readonly lateCanopy: boolean;
  readonly lowSkill: boolean;
  readonly tooDeep: boolean;
}

/**
 * Safe working depth for a row hoe. Purpose: a hoe run deeper than the root
 * zone slices crop roots, so a configured `workingDepthM` above this bound is
 * both disclosed at activation and booked as extra injury at settlement.
 */
export const HOE_SAFE_WORKING_DEPTH_M = 0.05;

/** Extra injury booked when a configured hoe depth exceeds the safe bound. */
export const HOE_TOO_DEEP_INJURY_PCT = 0.05;

const LATE_CANOPY_STAGES: ReadonlySet<string> = new Set([
  'flowering',
  'grain_fill',
  'mature',
]);

/**
 * Canopy- and skill-sensitive outcome for a mechanical weed pass: a late or unskilled
 * pass loses efficacy and books stand damage, bounded so it cannot destroy the stand.
 */
export function weedPassTimingOutcome(input: WeedPassTiming): WeedPassOutcome {
  const lateCanopy =
    input.cropStage !== undefined && LATE_CANOPY_STAGES.has(input.cropStage);
  const lowSkill =
    input.operatorSkill !== undefined &&
    Number.isFinite(input.operatorSkill) &&
    input.operatorSkill < 0.5;
  const tightRows =
    input.rowSpacingM !== undefined &&
    Number.isFinite(input.rowSpacingM) &&
    input.rowSpacingM < 0.3;
  const tooDeep =
    input.workingDepthM !== undefined &&
    Number.isFinite(input.workingDepthM) &&
    input.workingDepthM > HOE_SAFE_WORKING_DEPTH_M;
  const efficacyFactor = lateCanopy
    ? lowSkill
      ? 0.6
      : 0.75
    : lowSkill
      ? 0.85
      : 1;
  const injuryPct = Math.min(
    0.15,
    (lateCanopy ? 0.06 : 0) +
      (lowSkill ? 0.05 : 0) +
      (tightRows ? 0.04 : 0) +
      (tooDeep ? HOE_TOO_DEEP_INJURY_PCT : 0),
  );
  return { efficacyFactor, injuryPct, lateCanopy, lowSkill, tooDeep };
}

/** Mechanical seedbank multiplier after a pass at the given efficacy. */
export function mechanicalSeedbankAfter(
  seedbank: number,
  efficacy: number,
  failed: boolean,
): number {
  if (!Number.isFinite(seedbank) || !Number.isFinite(efficacy)) {
    throw new RangeError('weed seedbank and efficacy must be finite');
  }
  if (failed) return Math.min(1, Math.max(0, seedbank) * 1.05 + 0.02);
  const next =
    Math.max(0, seedbank) * (1 - 0.5 * Math.max(0, Math.min(1, efficacy)));
  return Math.max(0, Math.min(1, next));
}

/**
 * Post-spray weed seedbank for one chemical pass. Purpose: the whole-field
 * completion path and the per-zone spray outcome must share one authority so a
 * zoned spray debits the same seedbank as an unzoned one. Owner: application
 * constraints; Sync: a full-rate herbicide kills half the standing seedbank,
 * under-dosed/streaky passes bank escapes, and large weeds at full herbicide
 * rate keep a 0.35 escape floor.
 */
export function weedSeedbankAfterSpray(input: {
  readonly seedbank: number;
  readonly stage: WeedStage;
  readonly isHerbicide: boolean;
  readonly efficacy: number;
  readonly underDosed: boolean;
}): number {
  if (!Number.isFinite(input.seedbank) || !Number.isFinite(input.efficacy)) {
    throw new RangeError('weed seedbank and efficacy must be finite');
  }
  const seedbank = Math.max(0, Math.min(1, input.seedbank));
  const efficacy = Math.max(0, Math.min(1, input.efficacy));
  if (input.underDosed || efficacy < 0.85) {
    return Math.min(1, seedbank + 0.08 * (1 - efficacy + 0.5));
  }
  if (input.stage === 'large' && input.isHerbicide) {
    return Math.min(1, Math.max(0.35, seedbank * (1 - 0.3 * efficacy)));
  }
  if (input.isHerbicide) {
    return Math.max(0, seedbank * (1 - 0.5 * efficacy));
  }
  return seedbank;
}

/** Sub-label dosing threshold as a share of the label maximum rate. */
export const SUB_LABEL_RATE_SHARE = 0.85;

/** Outcome of dosing below the label rate: weak kill that trains resistance. */
export interface SubLabelRateOutcome {
  readonly underDosed: boolean;
  readonly efficacyFactor: number;
  readonly resistanceIncrement: number;
  readonly needsRetreatment: boolean;
}

/**
 * Sub-lethal dosing penalty: shaving the rate saves chemical but selects
 * resistance and forces a full re-spray. Over-rate burn stays where it was.
 */
export function subLabelRateOutcome(
  rateLPerAcre: number,
  maxRateLPerAcre: number,
): SubLabelRateOutcome {
  if (!Number.isFinite(rateLPerAcre) || !Number.isFinite(maxRateLPerAcre)) {
    throw new RangeError('spray rates must be finite');
  }
  if (maxRateLPerAcre <= 0 || rateLPerAcre < 0) {
    throw new RangeError('spray rates must be non-negative with positive max');
  }
  const ratio = rateLPerAcre / maxRateLPerAcre;
  if (ratio >= SUB_LABEL_RATE_SHARE) {
    return {
      underDosed: false,
      efficacyFactor: 1,
      resistanceIncrement: 0,
      needsRetreatment: false,
    };
  }
  const efficacyFactor = Math.max(0.3, ratio / SUB_LABEL_RATE_SHARE);
  return {
    underDosed: true,
    efficacyFactor: Math.round(efficacyFactor * 1000) / 1000,
    resistanceIncrement: 0.15,
    needsRetreatment: true,
  };
}

// @lat: [[precision-agronomy#Precision agronomy#Pest pressure]]
/**
 * Hard-block code for a spray above the catalog label maximum. Purpose: the
 * strict label path can now refuse an over-rate booking with a specific code
 * instead of degrading it into a generic violation. Owner: application
 * constraints; Sync: the code is emitted by `spray_field` only.
 */
export const LABEL_RATE_EXCEEDED = 'LABEL_RATE_EXCEEDED';
/** Code for re-booking an identical spray that is already on the field. */
export const DUPLICATE_SPRAY = 'DUPLICATE_SPRAY';
/** Days within which the same product on the same field is a duplicate pass. */
export const DUPLICATE_SPRAY_WINDOW_DAYS = 7;

/** True when a rate is strictly above the published label maximum. */
export function labelRateExceeded(
  rateLPerAcre: number,
  maxRateLPerAcre: number,
): boolean {
  if (!Number.isFinite(rateLPerAcre) || !Number.isFinite(maxRateLPerAcre)) {
    throw new RangeError('spray rates must be finite');
  }
  if (rateLPerAcre < 0 || maxRateLPerAcre <= 0) {
    throw new RangeError('spray rates must be non-negative with positive max');
  }
  return rateLPerAcre > maxRateLPerAcre + 1e-9;
}

/**
 * True when a pass already took this product onto the field: a completed pass
 * inside the published duplicate window, or a live (queued/assigned/in_progress)
 * pass the caller has not run yet. Purpose: prevents silent double-dosing from
 * an accidental repeated booking. Owner: application constraints; Sync: reads
 * the live work-order statuses so a second identical booking is refused while
 * the first order is still waiting for a machine or an operator.
 */
export function duplicateSprayForField(
  workOrders: readonly {
    readonly fieldId?: string;
    readonly status?: string;
    readonly lastProgressTick?: number | null;
    readonly effectData?: unknown;
  }[],
  fieldId: string,
  productId: string,
  nowOrdinal: number,
  windowDays: number = DUPLICATE_SPRAY_WINDOW_DAYS,
): boolean {
  return workOrders.some((order) => {
    if (order.fieldId !== fieldId) return false;
    const effect = order.effectData;
    if (
      effect === null ||
      typeof effect !== 'object' ||
      !('kind' in effect) ||
      effect.kind !== 'spray_field' ||
      !('productId' in effect) ||
      effect.productId !== productId
    ) {
      return false;
    }
    // A live order already carries this exact product for this field, so a
    // second booking would double-apply the pass when both settle.
    if (
      order.status === 'proposed' ||
      order.status === 'reserved' ||
      order.status === 'queued' ||
      order.status === 'active' ||
      order.status === 'paused_weather' ||
      order.status === 'paused_operator' ||
      order.status === 'paused_zone_blocked'
    ) {
      return true;
    }
    if (order.status !== 'complete') return false;
    const tick = order.lastProgressTick;
    if (typeof tick !== 'number' || !Number.isSafeInteger(tick)) return false;
    const completed = clockAtTick(tick);
    const completedOrdinal = completed.yearIndex * 365 + completed.day;
    return (
      nowOrdinal >= completedOrdinal &&
      nowOrdinal - completedOrdinal <= windowDays
    );
  });
}

/** Sprayer setup bounds live in foundation seams; this validates one setup. */
export interface SprayerSetupInput {
  readonly nozzleId?: string | undefined;
  readonly pressurePsi?: number | undefined;
  /** Metric alias for `pressurePsi` (1 bar = 14.5038 psi); Psi wins when both set. */
  readonly pressureBar?: number | undefined;
  readonly boomHeightM?: number | undefined;
  readonly waterVolumeLPerAc?: number | undefined;
  /** Forward speed; 4..12 kph is the calibrated band (provisional). */
  readonly travelSpeedKph?: number | undefined;
  /** Wind at application; high wind steals deposit off target (provisional). */
  readonly windKph?: number | undefined;
}

/** Psi per bar for the pressureBar alias. */
export const PSI_PER_BAR = 14.5038;

/** Resolves the canonical Psi setup pressure from Psi/Bar aliases. */
export function sprayerSetupPressurePsi(
  input: Pick<SprayerSetupInput, 'pressurePsi' | 'pressureBar'>,
): number | undefined {
  if (input.pressurePsi !== undefined) return input.pressurePsi;
  if (input.pressureBar !== undefined) {
    if (!Number.isFinite(input.pressureBar)) {
      throw new RangeError('pressure must be finite');
    }
    return input.pressureBar * PSI_PER_BAR;
  }
  return undefined;
}

/** Coverage loss from an uncalibrated sprayer (streaky misses and burns). */
export function sprayerCoverageFactor(input: SprayerSetupInput): number {
  let factor = 1;
  const pressure = sprayerSetupPressurePsi(input);
  if (pressure !== undefined) {
    if (!Number.isFinite(pressure))
      throw new RangeError('pressure must be finite');
    if (pressure < 15 || pressure > 120) return 0.5;
    if (pressure < 25 || pressure > 80) factor *= 0.85;
  }
  const boom = input.boomHeightM;
  if (boom !== undefined) {
    if (!Number.isFinite(boom))
      throw new RangeError('boom height must be finite');
    if (boom < 0.3 || boom > 1.5) return 0.5;
    if (boom < 0.4 || boom > 1.0) factor *= 0.9;
  }
  const water = input.waterVolumeLPerAc;
  if (water !== undefined) {
    if (!Number.isFinite(water))
      throw new RangeError('water volume must be finite');
    if (water < 20 || water > 400) return 0.5;
    if (water < 40) factor *= 0.85;
  }
  if (input.nozzleId !== undefined && input.nozzleId.trim().length === 0) {
    factor *= 0.9;
  }
  const travel = input.travelSpeedKph;
  if (travel !== undefined) {
    if (!Number.isFinite(travel))
      throw new RangeError('travel speed must be finite');
    if (travel < 2 || travel > 16) return 0.5;
    if (travel < 4 || travel > 12) factor *= 0.85;
  }
  const wind = input.windKph;
  if (wind !== undefined) {
    if (!Number.isFinite(wind) || wind < 0)
      throw new RangeError('wind must be finite and non-negative');
    if (wind > 25) factor *= 0.85;
  }
  return Math.round(Math.max(0.4, Math.min(1, factor)) * 1000) / 1000;
}

/** Whether a sprayer setup sits outside the bounded setup envelope. */
export function sprayerSetupOutOfBounds(input: SprayerSetupInput): boolean {
  const pressure = sprayerSetupPressurePsi(input);
  if (pressure !== undefined && (pressure < 15 || pressure > 120)) {
    return true;
  }
  if (
    input.boomHeightM !== undefined &&
    (input.boomHeightM < 0.3 || input.boomHeightM > 1.5)
  ) {
    return true;
  }
  if (
    input.waterVolumeLPerAc !== undefined &&
    (input.waterVolumeLPerAc < 20 || input.waterVolumeLPerAc > 400)
  ) {
    return true;
  }
  if (
    input.travelSpeedKph !== undefined &&
    (input.travelSpeedKph < 2 || input.travelSpeedKph > 16)
  ) {
    return true;
  }
  if (input.windKph !== undefined && input.windKph > 40) {
    return true;
  }
  return false;
}

/**
 * Drift exposure share on the neighbour path from application geometry:
 * calm or upwind air exposes nobody; fast wind on a high boom toward a
 * sensitive neighbour exposes the downwind edge. Feeds the seeded complaint
 * roll in crop-interventions instead of duplicating it.
 */
export function sprayDriftExposureFactor(input: {
  readonly windKph: number;
  readonly boomHeightM?: number;
  readonly towardSensitive: boolean;
}): number {
  if (!Number.isFinite(input.windKph) || input.windKph < 0) {
    throw new RangeError('wind must be finite and non-negative');
  }
  if (!input.towardSensitive) return 0;
  const boom = input.boomHeightM ?? 0.5;
  if (!Number.isFinite(boom) || boom < 0) {
    throw new RangeError('boom height must be finite and non-negative');
  }
  const exposure = (Math.min(40, input.windKph) / 20) * (boom > 1.0 ? 1.3 : 1);
  return Math.round(Math.max(0, Math.min(1, exposure)) * 1000) / 1000;
}

/** Tank-mix pairs known to antagonise, precipitate or clog (provisional). */
export const TANK_MIX_INCOMPATIBLE: ReadonlySet<string> = new Set([
  'herbicide-broadleaf|fungicide-generic',
  'fungicide-generic|herbicide-broadleaf',
  'herbicide-grass|insecticide-generic',
  'insecticide-generic|herbicide-grass',
]);

/** True when two products must not share a tank. */
export function tankMixIncompatible(
  productA: string,
  productB: string,
): boolean {
  if (productA === productB) return false;
  return (
    TANK_MIX_INCOMPATIBLE.has(`${productA}|${productB}`) ||
    TANK_MIX_INCOMPATIBLE.has(`${productB}|${productA}`)
  );
}

/** Finds the first incompatible pair in a proposed tank mix. */
export function firstTankMixConflict(
  productId: string,
  tankMixIds: readonly string[] | undefined,
): string | null {
  if (tankMixIds === undefined || tankMixIds.length === 0) return null;
  if (tankMixIds.length > 4) return tankMixIds[4] ?? 'tank_mix_overflow';
  const all = [productId, ...tankMixIds];
  for (const [firstIndex, firstProductId] of all.entries()) {
    for (const secondProductId of all.slice(firstIndex + 1)) {
      if (tankMixIncompatible(firstProductId, secondProductId)) {
        return secondProductId;
      }
    }
  }
  return null;
}

/** Marker identifying an expired-stock lot in tests and provisional records. */
export const EXPIRED_LOT_MARKER = 'EXPIRED';

/** True when a lot id carries the expired-stock marker. */
export function lotIdIsExpiredStock(lotId: string): boolean {
  return lotId.toUpperCase().includes(EXPIRED_LOT_MARKER);
}

/**
 * Label shelf life of a crop-protection SKU in days from delivery. Purpose: the
 * single shelf-life authority shared by delivery stamping, the booking expiry
 * gate and the inventory readout. Owner: application constraints; Sync: reads
 * `CROP_PROTECTION_LABELS`.
 */
export function cropProtectionShelfLifeDays(
  productId: string,
): number | undefined {
  return CROP_PROTECTION_LABELS[productId]?.shelfLifeDays;
}

/**
 * Absolute day ordinal (yearIndex * 365 + day) after which a crop-protection
 * lot delivered on `deliveredOrdinal` is past its label shelf life. Owner:
 * application constraints; Sync: written once at delivery.
 */
export function cropProtectionExpiryOrdinal(
  productId: string,
  deliveredOrdinal: number,
): number | undefined {
  const shelfLifeDays = cropProtectionShelfLifeDays(productId);
  if (shelfLifeDays === undefined) return undefined;
  if (!Number.isSafeInteger(deliveredOrdinal) || deliveredOrdinal < 1) {
    throw new RangeError('delivery ordinal must be a positive integer');
  }
  return deliveredOrdinal + shelfLifeDays;
}

/**
 * True when a crop-protection inventory lot is past its shelf life on
 * `nowOrdinal`. Purpose: replaces the lot-id substring with a real clock
 * comparison while keeping legacy `EXPIRED`-marked lots refused. Owner:
 * application constraints; Sync: the spray booking gate and `get_inventory`.
 */
export function cropProtectionLotExpired(
  lot: {
    readonly id?: string;
    readonly shelfLifeExpiresOrdinal?: number;
  },
  nowOrdinal: number,
): boolean {
  if (!Number.isFinite(nowOrdinal)) {
    throw new RangeError('ordinal must be finite');
  }
  if (typeof lot.id === 'string' && lotIdIsExpiredStock(lot.id)) return true;
  const expiry = lot.shelfLifeExpiresOrdinal;
  if (typeof expiry !== 'number' || !Number.isFinite(expiry)) return false;
  return nowOrdinal > expiry;
}

/** REI block check at dispatch: field closed to workers until this tick. */
export function reiEntryBlocked(
  reiUntilTick: number | undefined,
  nowTick: number,
): boolean {
  if (reiUntilTick === undefined) return false;
  if (!Number.isSafeInteger(nowTick) || nowTick < 0) {
    throw new RangeError('dispatch tick must be a non-negative safe integer');
  }
  return nowTick < reiUntilTick;
}

/** Ticks of REI protection from an application tick and an hour interval. */
export function reiUntilTickFromHours(
  applicationTick: number,
  reiHours: number,
): number {
  if (!Number.isSafeInteger(applicationTick) || applicationTick < 0) {
    throw new RangeError(
      'application tick must be a non-negative safe integer',
    );
  }
  if (!Number.isFinite(reiHours) || reiHours < 0) {
    throw new RangeError('REI hours must be finite and non-negative');
  }
  // Four 6-hour ticks per day: 12 h REI spans two ticks.
  return applicationTick + Math.ceil(reiHours / 6);
}

/** Testable illness/WPS consequence when an REI override is used. */
export interface ReiOverrideConsequence {
  readonly noticeCode: 'REI_OVERRIDE_ILLNESS';
  readonly violationKind: 'spray_label';
  readonly fatigueGain: number;
  readonly moraleLoss: number;
  readonly injuryDaysRemaining: number;
  readonly detail: string;
}

/**
 * Supervisor-override consequence: sending a worker in early risks exposure.
 * The illness lands on the worker/day record (fatigue + minor injury), the
 * WPS cut is recorded as a spray-label violation, and the notice carries the
 * acknowledgement. No second REI engine — one helper, applied at activation.
 */
export function reiOverrideConsequence(
  acknowledgedBy: string,
): ReiOverrideConsequence {
  if (acknowledgedBy.trim().length === 0) {
    throw new RangeError('REI acknowledgement requires a supervisor id');
  }
  return {
    noticeCode: 'REI_OVERRIDE_ILLNESS',
    violationKind: 'spray_label',
    fatigueGain: 15,
    moraleLoss: 10,
    injuryDaysRemaining: 2,
    detail: `worker entered inside REI under supervisor override ${acknowledgedBy}; exposure illness logged`,
  };
}

/** Header compatibility decision at activation against crop scope. */
export interface HeaderCompatibility {
  readonly compatible: boolean;
  readonly code?: 'IMPLEMENT_INCOMPATIBLE';
  readonly detail: string;
}

/**
 * Wrong-header gate: a corn header on small grains (or grain header on corn)
 * books and runs as a failure instead of silently combining. Uses the
 * catalog crop_scope already validated on equipment records.
 */
export function headerCompatibilityForCrop(
  headerCropScope: readonly string[] | undefined,
  cropId: string,
  headerId: string,
): HeaderCompatibility {
  if (headerCropScope === undefined || headerCropScope.length === 0) {
    return { compatible: true, detail: 'implement publishes no crop scope' };
  }
  if (headerCropScope.includes(cropId)) {
    return {
      compatible: true,
      detail: `${headerId} is scoped for ${cropId}`,
    };
  }
  return {
    compatible: false,
    code: 'IMPLEMENT_INCOMPATIBLE',
    detail: `${headerId} crop scope [${headerCropScope.join(', ')}] excludes ${cropId}`,
  };
}

/**
 * A header may cover an ornamental cut only when its catalog crop scope names
 * that flower explicitly. Purpose: the legacy "no published scope means
 * unrestricted" fallback must never let a grain combine header inherit flower
 * harvest. Owner: application constraints; Sync: flower ids and the cutter
 * scope come from flower-contract and the catalog `flower_cutter.crop_scope`.
 */
export function flowerHarvestHeaderAllowed(
  headerCropScope: readonly string[] | undefined,
  cropId: string,
): boolean {
  if (!isFlowerCropId(cropId)) return true;
  return (headerCropScope ?? []).includes(cropId);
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
  if (
    conditions.relativeHumidityPct !== undefined &&
    conditions.relativeHumidityPct > SPRAY_HUMIDITY_LIMIT_PCT
  ) {
    reasons.push('HUMIDITY_HIGH');
  }
  if (
    conditions.leafWetnessHours !== undefined &&
    conditions.leafWetnessHours > SPRAY_LEAF_WETNESS_LIMIT_HOURS
  ) {
    reasons.push('LEAF_WET');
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
  if (!cropLabeledForProduct(label.crops, conditions.cropId)) {
    reasons.push('CROP_UNLABELED');
  }
  if (
    !stageWithinWindow(
      conditions.cropStage,
      conditions.stageLadder,
      label.stageWindow,
    )
  ) {
    reasons.push('STAGE_WINDOW');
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

/** Scouting observation retained on a field for the recency check. */
export interface ScoutingRecencyObservation {
  readonly yearIndex: number;
  readonly day: number;
}

/** True when a field was scouted within the window before now. */
export function hasRecentScouting(
  observations: readonly ScoutingRecencyObservation[] | undefined,
  nowYearIndex: number,
  nowDay: number,
  windowDays = 14,
): boolean {
  if (observations === undefined || observations.length === 0) return false;
  const now = nowYearIndex * 365 + nowDay;
  return observations.some((entry) => {
    const then = entry.yearIndex * 365 + entry.day;
    const age = now - then;
    return age >= 0 && age <= windowDays;
  });
}

/** Efficacy multiplier for spraying blind without a recent scouting read. */
export function scoutingEfficacyFactor(hasScouting: boolean): number {
  return hasScouting ? 1 : 0.7;
}

/* ---------------- weed ladder economics ------------------ */

/** Priced weed-ladder economics per tool per acre (provisional magnitudes). */
export interface WeedToolEconomics {
  readonly costCentsPerAcre: number;
  readonly labourHoursPerAcre: number;
  readonly chemical: boolean;
}

/** Hand-steel is cheap and slow; chemistry is dear and fast. */
export const WEED_TOOL_ECONOMICS: Readonly<
  Record<WeedTool, WeedToolEconomics>
> = {
  weeder: { costCentsPerAcre: 800, labourHoursPerAcre: 0.4, chemical: false },
  hoe: { costCentsPerAcre: 1400, labourHoursPerAcre: 0.6, chemical: false },
  herbicide: {
    costCentsPerAcre: 2800,
    labourHoursPerAcre: 0.1,
    chemical: true,
  },
};

const WeedLadderRowSchema = Type.Object(
  {
    schema_version: Type.Literal(1),
    id: Type.Literal('weed_tool_ladder'),
    rows: Type.Array(
      Type.Object(
        {
          tool: Type.Union([
            Type.Literal('weeder'),
            Type.Literal('hoe'),
            Type.Literal('herbicide'),
          ]),
          cost_cents_per_acre: Type.Integer({ minimum: 0 }),
          labour_hours_per_acre: Type.Number({ minimum: 0 }),
          chemical: Type.Boolean(),
        },
        { additionalProperties: false },
      ),
      { minItems: 1, uniqueItems: true },
    ),
  },
  { additionalProperties: false },
);

/** Catalog-shaped weed ladder row validated by the shared Ajv boundary. */
export type WeedLadderCatalogRow = Static<typeof WeedLadderRowSchema>;

/** Validates one catalog-sourced weed ladder row. */
export function parseWeedLadderCatalogRow(
  value: unknown,
): WeedLadderCatalogRow {
  return validateCatalogValue<WeedLadderCatalogRow>(
    WeedLadderRowSchema,
    value,
    'weed ladder catalog row',
  );
}

/** Shipped catalog row mirroring the fallback constants. */
export const WEED_LADDER_CATALOG_ROW = parseWeedLadderCatalogRow({
  schema_version: 1,
  id: 'weed_tool_ladder',
  rows: (Object.keys(WEED_TOOL_ECONOMICS) as WeedTool[]).map((tool) => ({
    tool,
    cost_cents_per_acre: WEED_TOOL_ECONOMICS[tool].costCentsPerAcre,
    labour_hours_per_acre: WEED_TOOL_ECONOMICS[tool].labourHoursPerAcre,
    chemical: WEED_TOOL_ECONOMICS[tool].chemical,
  })),
});

/** Converts a validated catalog row into per-tool economics. */
export function weedEconomicsFromCatalogRow(
  value: unknown,
): Partial<Record<WeedTool, WeedToolEconomics>> | undefined {
  try {
    const row = parseWeedLadderCatalogRow(value);
    return Object.fromEntries(
      row.rows.map((entry) => [
        entry.tool,
        {
          costCentsPerAcre: entry.cost_cents_per_acre,
          labourHoursPerAcre: entry.labour_hours_per_acre,
          chemical: entry.chemical,
        },
      ]),
    ) as Partial<Record<WeedTool, WeedToolEconomics>>;
  } catch {
    return undefined;
  }
}

/** Priced economics for one weed tool, catalog row first and constants as fallback. */
export function weedToolEconomics(
  tool: WeedTool,
  catalogRow?: unknown,
): WeedToolEconomics {
  const fromRow =
    catalogRow === undefined
      ? weedEconomicsFromCatalogRow(WEED_LADDER_CATALOG_ROW)
      : weedEconomicsFromCatalogRow(catalogRow);
  return fromRow?.[tool] ?? WEED_TOOL_ECONOMICS[tool];
}

/** Charges the published ladder cost for one weeding pass over its acres. */
export function weedPassChargeCents(
  tool: WeedTool,
  acres: number,
  catalogRow?: unknown,
): number {
  if (!Number.isFinite(acres) || acres < 0) {
    throw new RangeError('weeding acres must be finite and non-negative');
  }
  return Math.round(
    weedToolEconomics(tool, catalogRow).costCentsPerAcre * acres,
  );
}

/** Weed ladder ordered cheapest-first by cost per acre. */
export function weedLadderCostOrdering(
  catalogRow?: unknown,
): readonly WeedTool[] {
  return (Object.keys(WEED_TOOL_ECONOMICS) as WeedTool[]).sort(
    (left, right) =>
      weedToolEconomics(left, catalogRow).costCentsPerAcre -
      weedToolEconomics(right, catalogRow).costCentsPerAcre,
  );
}

/** Species that block the crop and bank heavily when they escape. */
export const BLOCKING_WEED_SPECIES: ReadonlySet<string> = new Set([
  'thistle',
  'canada_thistle',
  'dock',
  'curled_dock',
  'waterhemp',
]);

/**
 * Base seed-return share for a species: blocking weeds bank ~3x cosmetic.
 *
 * @intentional-unwired advisory model only: the live seedbank control
 * (`soil.ts#advanceWeedSeedbank`, `crop-operations.ts#mechanicalSeedbankAfter`)
 * is species-agnostic, which is the intended generic product decision - no
 * observation publishes this 3x claim as settled truth.
 */
export function weedSeedBaseReturn(speciesId: string): number {
  return BLOCKING_WEED_SPECIES.has(speciesId.toLowerCase()) ? 1 : 0.35;
}

/**
 * Seed-return share after control at the given efficacy: 80% kill on the
 * controlled portion (20% escape) and 30% of escapes survive to set seed.
 * Blocking species controlled hard return less seed than cosmetic escapes.
 */
export function weedSeedReturnShare(input: {
  readonly speciesId: string;
  readonly efficacy: number;
}): number {
  if (!Number.isFinite(input.efficacy)) {
    throw new RangeError('weed efficacy must be finite');
  }
  const efficacy = Math.max(0, Math.min(1, input.efficacy));
  const base = weedSeedBaseReturn(input.speciesId);
  const share =
    base * (0.2 + 0.8 * (1 - efficacy)) * (0.3 + 0.7 * (1 - efficacy));
  return Math.round(share * 1000) / 1000;
}

/** Next seedbank for one species line after control at the given efficacy. */
export function weedSeedBankEntryAfterControl(input: {
  readonly speciesId: string;
  readonly seedsPerSqM: number;
  readonly efficacy: number;
}): number {
  if (!Number.isFinite(input.seedsPerSqM) || input.seedsPerSqM < 0) {
    throw new RangeError('seedbank must be finite and non-negative');
  }
  const base = weedSeedBaseReturn(input.speciesId);
  if (base <= 0) return Math.max(0, input.seedsPerSqM);
  const share = weedSeedReturnShare({
    speciesId: input.speciesId,
    efficacy: input.efficacy,
  });
  return Math.round(input.seedsPerSqM * (share / base) * 1000) / 1000;
}

/* ---------------- per-chemistry resistance ------------------ */

/** Chemistry repeat that trips the rotation penalty (mirrors the helper). */
export const RESISTANCE_SAME_MODE_TRIP = 2;

/** Increment per under-dosed pass (mirrors subLabelRateOutcome). */
export const RESISTANCE_UNDERDOSE_INCREMENT = 0.15;

/**
 * Next per-field/per-chemistry resistance factor 0..1: under-dosing selects,
 * repeating one mode of action compounds past the rotation trip, and an
 * antagonistic over-mix adds a small increment. Reported back through
 * scouting so future efficacy visibly degrades.
 */
/** Resistance level at or above which the spray gate refuses another pass. */
export const RESISTANCE_SPRAY_GATE = 0.9;

export function resistanceFactorAfterSpray(
  current: number,
  input: {
    readonly underDosed: boolean;
    readonly sameModeStreak: number;
    readonly tankMixConflict: boolean;
  },
): number {
  if (!Number.isFinite(current) || current < 0 || current > 1) {
    throw new RangeError('resistance factor must be between 0 and 1');
  }
  if (!Number.isSafeInteger(input.sameModeStreak) || input.sameModeStreak < 0) {
    throw new RangeError('same-mode streak must be a non-negative integer');
  }
  let next = current;
  if (input.underDosed) next += RESISTANCE_UNDERDOSE_INCREMENT;
  if (input.sameModeStreak >= RESISTANCE_SAME_MODE_TRIP) {
    next += 0.1 * (input.sameModeStreak - RESISTANCE_SAME_MODE_TRIP + 1);
  }
  if (input.tankMixConflict) next += 0.05;
  return Math.round(Math.max(0, Math.min(1, next)) * 1000) / 1000;
}

// @lat: [[crops#Crops and soil#Crop quality and rotation memory]]
/**
 * Bounded per-pass accrual added by one completed same-mode spray.
 * Purpose: the accrual rate the audit found missing — every same-mode pass
 * stamps a small heritable increment even at full rate, so rotation (not
 * just dose discipline) is what holds resistance down. Provisional
 * (estimate/low) until multi-season efficacy trials calibrate it.
 */
export const RESISTANCE_ACCRUAL_PER_SAME_MODE_PASS = 0.06;

/**
 * Resistance stamp after one completed same-mode pass: the existing
 * selection math plus the bounded accrual, clamped 0..1. Rotated modes
 * start from their own stamp, so alternation still walks the treadmill back.
 */
export function resistanceStampAfterPass(
  current: number,
  sameModeStreak: number,
): number {
  if (!Number.isFinite(current) || current < 0 || current > 1) {
    throw new RangeError('resistance factor must be between 0 and 1');
  }
  if (!Number.isSafeInteger(sameModeStreak) || sameModeStreak < 0) {
    throw new RangeError('same-mode streak must be a non-negative integer');
  }
  const next =
    current +
    RESISTANCE_ACCRUAL_PER_SAME_MODE_PASS +
    (sameModeStreak >= RESISTANCE_SAME_MODE_TRIP
      ? 0.1 * (sameModeStreak - RESISTANCE_SAME_MODE_TRIP + 1)
      : 0);
  return Math.round(Math.max(0, Math.min(1, next)) * 1000) / 1000;
}

/**
 * Share of a source field's peak resistance carried to another field by one
 * shared-equipment pass. Purpose: the carrier topology — an uncleaned
 * sprayer/implement finishing a resistant field then working a clean
 * neighbour moves seed and survivors on steel. Provisional (estimate/low).
 */
export const CROSS_FIELD_RESISTANCE_CARRIER_SHARE = 0.2;

/** Cap on carried resistance per carrier event (provisional, estimate/low). */
export const CROSS_FIELD_RESISTANCE_CARRY_CAP = 0.3;

/**
 * Bounded cross-field resistance spread via shared equipment: a capped share of
 * the source peak, never negative. Clean equipment carries nothing, so the
 * topology is equipment-first, not distance-first.
 */
export function crossFieldResistanceUplift(
  sourcePeakResistance: number,
  sharedEquipmentWithoutCleanout: boolean,
): number {
  if (sharedEquipmentWithoutCleanout !== true) return 0;
  const source = Number.isFinite(sourcePeakResistance)
    ? Math.max(0, Math.min(1, sourcePeakResistance))
    : 0;
  if (source <= 0) return 0;
  const carried = source * CROSS_FIELD_RESISTANCE_CARRIER_SHARE;
  return (
    Math.round(
      Math.max(0, Math.min(CROSS_FIELD_RESISTANCE_CARRY_CAP, carried)) * 1000,
    ) / 1000
  );
}

/** Scouting-visible pressure after resistance builds on a field. */
export function scoutingVisibleResistance(
  basePressure: number,
  resistanceFactor: number,
): number {
  if (
    !Number.isFinite(basePressure) ||
    !Number.isFinite(resistanceFactor) ||
    resistanceFactor < 0 ||
    resistanceFactor > 1
  ) {
    throw new RangeError('scouting resistance inputs are out of range');
  }
  const pressure =
    Math.max(0, Math.min(1, basePressure)) + resistanceFactor * 0.5;
  return Math.round(Math.max(0, Math.min(1, pressure)) * 1000) / 1000;
}

/** Efficacy multiplier when an antagonistic over-mix shares the tank. */
export function tankMixAntagonismEfficacyFactor(conflict: boolean): number {
  return conflict ? 0.7 : 1;
}

const ROOT_GRADE_LADDER = [
  'US No. 1',
  'US No. 2',
  'US No. 3',
  'sample',
] as const;

const ROOT_WEIGHT_UNITS: ReadonlySet<string> = new Set([
  'cwt',
  't',
  'short_ton',
]);

const ROOT_CROP_IDS: ReadonlySet<string> = new Set(['potato', 'sugar_beet']);

export function regradedRootGrade(
  grade: string | null | undefined,
  storageLossPct: number,
): string | null {
  if (grade === null || grade === undefined) return null;
  if (!Number.isFinite(storageLossPct)) {
    throw new RangeError('storage loss must be finite');
  }
  const index = ROOT_GRADE_LADDER.indexOf(
    grade as (typeof ROOT_GRADE_LADDER)[number],
  );
  if (index < 0) return grade;
  const loss = Math.max(0, Math.min(1, storageLossPct));
  const steps = loss >= 0.2 ? 2 : loss >= 0.1 ? 1 : 0;
  return (
    ROOT_GRADE_LADDER[Math.min(ROOT_GRADE_LADDER.length - 1, index + steps)] ??
    grade
  );
}

// @lat: [[marketing-channels#Marketing channels#Unit-aware crop sale routing#Crop sale redirect]]
export function isRootWeightLot(productId: string, unit: string): boolean {
  return (
    [...ROOT_CROP_IDS].some((cropId) => productId.includes(cropId)) &&
    ROOT_WEIGHT_UNITS.has(unit)
  );
}

export function rootAwareSaleRedirect(
  productId: string,
  unit: string,
): readonly string[] | null {
  return isRootWeightLot(productId, unit) ? ['sell_spot'] : null;
}

declare module './scheduler/work-orders.ts' {
  interface WorkOrderState {
    readonly actualLoadT?: number;
  }
  interface CreateWorkOrderInput {
    readonly actualLoadT?: number;
  }
}

/* ---------------- loader construct suitability + overload ------------------ */

/** Construct sub-tasks priced per attachment (grade/dig/lift/carry). */
export const CONSTRUCT_SUB_TASKS = ['grade', 'dig', 'lift', 'carry'] as const;
/** Named construct sub-task variant used across loader gates. */
export type ConstructSubTask = (typeof CONSTRUCT_SUB_TASKS)[number];
/** Refusal code when the bound attachment cannot perform the sub-task. */
export const WRONG_ATTACHMENT_CODE = 'WRONG_ATTACHMENT';
/** Refusal code when the booked load exceeds the attachment rating. */
export const LOADER_OVERLOAD_CODE = 'LOADER_OVERLOAD';

/**
 * Per-attachment suitability table for `construct` sub-tasks. Purpose: a blade
 * grades, a bucket digs/lifts/carries and forks lift/carry — no silent
 * substitution. Owner: application constraints; Sync: ids match
 * catalog equipment.json loader attachments; the catalog row stays authoritative.
 */
export const ATTACHMENT_CONSTRUCT_SUITABILITY: Readonly<
  Record<string, readonly ConstructSubTask[]>
> = {
  skid_loader_bucket: ['dig', 'lift', 'carry'],
  skid_loader_blade: ['grade'],
  skid_loader_forks: ['lift', 'carry'],
  skid_loader: ['grade', 'dig', 'lift', 'carry'],
};

/** Loader construct gate outcome (suitability + overload in one read). */
export interface ConstructAttachmentGate {
  readonly allowed: boolean;
  readonly code?: typeof WRONG_ATTACHMENT_CODE | typeof LOADER_OVERLOAD_CODE;
  readonly detail?: string;
  readonly misuseHoursUpliftPct?: number;
  readonly overloadRatio?: number;
}

/** Hours uplift priced when a capable-but-wrong attachment is worked anyway. */
export const CONSTRUCT_MISUSE_HOURS_UPLIFT_PCT = 0.25;

// @lat: [[machinery-labor#Machinery, labor, and stores#Machinery wear]]
/**
 * Suitability + overload gate for one `construct` sub-task. Purpose: refusal
 * (`WRONG_ATTACHMENT`) when the attachment cannot do the sub-task, overload
 * uplift otherwise; misuse hours apply only when the caller accepts the risk
 * via override. Owner: application constraints; Sync: pure, explicit clamps,
 * loads in short tons-equivalent tonnes.
 */
export function constructAttachmentGate(input: {
  readonly attachmentId: string;
  readonly subTask: ConstructSubTask;
  /** Catalog-published suitable sub-tasks; takes precedence over the table. */
  readonly suitableConstructTasks?: readonly ConstructSubTask[];
  readonly actualLoadT?: number;
  readonly ratedLoadT?: number;
  readonly misuseOverride?: boolean;
}): ConstructAttachmentGate {
  const suitable =
    input.suitableConstructTasks ??
    ATTACHMENT_CONSTRUCT_SUITABILITY[input.attachmentId];
  if (suitable !== undefined && !suitable.includes(input.subTask)) {
    if (input.misuseOverride !== true) {
      return {
        allowed: false,
        code: WRONG_ATTACHMENT_CODE,
        detail: `${input.attachmentId} cannot ${input.subTask}; suitable: ${suitable.join('/')}`,
      };
    }
    return {
      allowed: true,
      misuseHoursUpliftPct: CONSTRUCT_MISUSE_HOURS_UPLIFT_PCT,
      detail: `${input.attachmentId} misused for ${input.subTask} at +25% hours`,
    };
  }
  const actual = input.actualLoadT ?? 0;
  const rated = input.ratedLoadT ?? 0;
  if (rated > 0 && actual > rated) {
    const overloadRatio = Math.round((actual / rated - 1) * 10_000) / 10_000;
    return {
      allowed: false,
      code: LOADER_OVERLOAD_CODE,
      detail: `load ${actual}T exceeds rated ${rated}T`,
      overloadRatio: Math.max(0, Math.min(2, overloadRatio)),
    };
  }
  return { allowed: true };
}

/**
 * Wear uplift share from overload. Purpose: overloaded lifts grind the
 * machine; the settlement multiplies base wear by (1 + uplift). Owner:
 * application constraints; Sync: bounded 0..1, explicit clamp.
 */
export function loaderOverloadWearUpliftPct(
  actualLoadT: number | undefined,
  ratedLoadT: number | undefined,
): number {
  if (
    actualLoadT === undefined ||
    ratedLoadT === undefined ||
    !Number.isFinite(actualLoadT) ||
    !Number.isFinite(ratedLoadT) ||
    ratedLoadT <= 0
  ) {
    return 0;
  }
  const uplift = Math.max(0, actualLoadT / ratedLoadT - 1);
  return Math.round(Math.max(0, Math.min(1, uplift)) * 10_000) / 10_000;
}

/** Seeded tip/rollover/utility-strike hazard probability for one loader job. */
export function loaderTipHazardPct(input: {
  readonly overloadRatio: number;
  readonly trained: boolean;
  readonly machineCondition: number;
}): number {
  const overload = Math.max(
    0,
    Math.min(2, Number.isFinite(input.overloadRatio) ? input.overloadRatio : 0),
  );
  const condition = Math.max(
    0,
    Math.min(
      100,
      Number.isFinite(input.machineCondition) ? input.machineCondition : 70,
    ),
  );
  const base = 0.02 + overload * 0.15 + ((100 - condition) / 100) * 0.05;
  const trained = input.trained ? base * 0.5 : base;
  return Math.round(Math.max(0, Math.min(1, trained)) * 10_000) / 10_000;
}

/** True when a seeded hazard draw fires the tip/rollover/utility-strike path. */
export function loaderHazardFires(hazardPct: number, drawU: number): boolean {
  if (
    !Number.isFinite(hazardPct) ||
    !Number.isFinite(drawU) ||
    drawU < 0 ||
    drawU >= 1
  ) {
    throw new RangeError('hazard probability and draw must be in [0,1)');
  }
  return drawU < Math.max(0, Math.min(1, hazardPct));
}
