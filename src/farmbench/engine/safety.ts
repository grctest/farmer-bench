/** Evaluates safety risks and computes incidents or mitigation effects for farm work. */
/** Calculates the likelihood of a safety hazard under current conditions. */
export function safetyHazardRate(certified: boolean, baseRate: number): number {
  return certified ? baseRate * 0.5 : baseRate;
}

/** Checks whether a road restriction prevents the requested equipment movement. */
export function roadRestricted(widthM: number, maxWidthM: number): boolean {
  return widthM > maxWidthM;
}

export type SafetyCertification =
  | 'sprayer_applicator'
  | 'cdl'
  | 'equipment_training'
  | 'wps_handler';

export type SafetyTask =
  | 'spray'
  | 'pesticide_handling'
  | 'truck_transport'
  | 'equipment_operation';

export type SafetyGateCode =
  | 'OK'
  | 'LABEL_VIOLATION'
  | 'REGULATORY_BLOCK'
  | 'ROAD_RESTRICTED';

export interface SafetyGateInput {
  readonly task: SafetyTask;
  readonly certifications: readonly SafetyCertification[];
  readonly widthM?: number;
  readonly maxRoadWidthM?: number;
  readonly frostLawActive?: boolean;
  readonly vehicleWeightKg?: number;
  readonly roadWeightLimitKg?: number;
  readonly distanceKm?: number;
  readonly cdlRequired?: boolean;
}

export interface SafetyGate {
  readonly code: SafetyGateCode;
  readonly reasons: readonly string[];
}

export const SAFETY_CERTIFICATIONS: readonly SafetyCertification[] = [
  'sprayer_applicator',
  'cdl',
  'equipment_training',
  'wps_handler',
];

/** Checks task certification, dimensions, frost law and weight limits. */
export function evaluateWorkSafety(input: SafetyGateInput): SafetyGate {
  const reasons: string[] = [];
  let labelViolation = false;
  let regulatoryBlock = false;
  let roadRestrictedMovement = false;

  const certification = requiredSafetyCertification(input);
  if (
    input.task === 'spray' &&
    !hasCertification(input.certifications, 'sprayer_applicator')
  ) {
    labelViolation = true;
    reasons.push('spraying needs a licensed applicator');
  }
  if (
    certification !== null &&
    !hasCertification(input.certifications, certification)
  ) {
    regulatoryBlock = true;
    reasons.push(`${input.task} needs ${describeCertification(certification)}`);
  }

  const widthM = input.widthM;
  if (widthM !== undefined) {
    assertNonNegative(widthM, 'equipment width');
    if (input.maxRoadWidthM === undefined) {
      throw new RangeError('a road width limit is needed for movement checks');
    }
    assertNonNegative(input.maxRoadWidthM, 'road width limit');
    if (roadRestricted(widthM, input.maxRoadWidthM)) {
      roadRestrictedMovement = true;
      reasons.push('equipment exceeds the road width limit');
    }
  }
  if (input.frostLawActive === true) {
    roadRestrictedMovement = true;
    reasons.push('spring frost-law restrictions are active');
  }
  const weightKg = input.vehicleWeightKg;
  if (weightKg !== undefined) {
    assertNonNegative(weightKg, 'vehicle weight');
    if (input.roadWeightLimitKg === undefined) {
      throw new RangeError('a road weight limit is needed for movement checks');
    }
    assertNonNegative(input.roadWeightLimitKg, 'road weight limit');
    if (weightKg > input.roadWeightLimitKg) {
      roadRestrictedMovement = true;
      reasons.push('vehicle exceeds the road weight limit');
    }
  }
  if (input.distanceKm !== undefined) {
    assertNonNegative(input.distanceKm, 'hauling distance');
  }

  return {
    code: primarySafetyCode(
      labelViolation,
      regulatoryBlock,
      roadRestrictedMovement,
    ),
    reasons,
  };
}

/** Returns the certification gate for a task, or null when no standing cert applies. */
export function requiredSafetyCertification(
  input: SafetyGateInput,
): SafetyCertification | null {
  switch (input.task) {
    case 'pesticide_handling':
      return 'wps_handler';
    case 'truck_transport':
      return input.cdlRequired === true ? 'cdl' : null;
    case 'equipment_operation':
      return 'equipment_training';
    case 'spray':
      return null;
  }
}

/** Has certification. */
function hasCertification(
  certifications: readonly SafetyCertification[],
  required: SafetyCertification,
): boolean {
  return certifications.includes(required);
}

/** Describe certification. */
function describeCertification(certification: SafetyCertification): string {
  switch (certification) {
    case 'sprayer_applicator':
      return 'a licensed sprayer applicator';
    case 'cdl':
      return 'CDL qualification';
    case 'equipment_training':
      return 'equipment-specific training';
    case 'wps_handler':
      return 'WPS handler certification';
  }
}

/** Primary safety code. */
function primarySafetyCode(
  labelViolation: boolean,
  regulatoryBlock: boolean,
  roadRestrictedMovement: boolean,
): SafetyGateCode {
  if (roadRestrictedMovement) return 'ROAD_RESTRICTED';
  if (regulatoryBlock) return 'REGULATORY_BLOCK';
  if (labelViolation) return 'LABEL_VIOLATION';
  return 'OK';
}

/** Assert non negative. */
function assertNonNegative(value: number, label: string): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(`${label} must be finite and non-negative`);
  }
}
