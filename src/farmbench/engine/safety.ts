/** Evaluates safety risks and computes incidents or mitigation effects for farm work. */
/** Certified-operator discount factor shared with the recurring safety tick. */
export function certifiedRateMultiplier(certified: boolean): number {
  return certified ? 0.5 : 1;
}

/** Applies the certified-operator discount to a base hazard rate. Written once. */
export function applyCertifiedDiscount(
  baseRate: number,
  certified: boolean,
): number {
  return baseRate * certifiedRateMultiplier(certified);
}

/** Calculates the likelihood of a safety hazard under current conditions. */
export function safetyHazardRate(certified: boolean, baseRate: number): number {
  return applyCertifiedDiscount(baseRate, certified);
}

/** Named safety certification variant used across safety. */
export type SafetyCertification =
  | 'sprayer_applicator'
  | 'cdl'
  | 'equipment_training'
  | 'wps_handler';

/** Named safety task variant used across safety. */
export type SafetyTask =
  | 'spray'
  | 'pesticide_handling'
  | 'truck_transport'
  | 'equipment_operation';

/** Named safety gate code variant used across safety. */
export type SafetyGateCode = 'OK' | 'LABEL_VIOLATION' | 'REGULATORY_BLOCK';

/** Structured safety gate input exchanged between safety callers. */
export interface SafetyGateInput {
  readonly task: SafetyTask;
  readonly certifications: readonly SafetyCertification[];
  readonly distanceKm?: number;
  readonly cdlRequired?: boolean;
}

/** Structured safety gate exchanged between safety callers. */
export interface SafetyGate {
  readonly code: SafetyGateCode;
  readonly reasons: readonly string[];
}

/** Shared safety certifications constant used across safety calculations. */
export const SAFETY_CERTIFICATIONS: readonly SafetyCertification[] = [
  'sprayer_applicator',
  'cdl',
  'equipment_training',
  'wps_handler',
];

/** Checks task certification. Road limits are intentionally unmodeled: farm
 * roads never close for width, weight or frost law — wide and heavy moves
 * always proceed. */
export function evaluateWorkSafety(input: SafetyGateInput): SafetyGate {
  const reasons: string[] = [];
  let labelViolation = false;
  let regulatoryBlock = false;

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

  if (input.distanceKm !== undefined) {
    assertNonNegative(input.distanceKm, 'hauling distance');
  }

  return {
    code: primarySafetyCode(labelViolation, regulatoryBlock),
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
): SafetyGateCode {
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
