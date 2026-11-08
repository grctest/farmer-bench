/** Models nitrogen timing: fall gating, wet-spring loss, and rescue options. */

export type NitrogenForm = 'anhydrous' | 'urea' | 'uan' | 'manure';

export interface NitrogenApplication {
  readonly form: NitrogenForm;
  readonly rateLbNPerAcre: number;
  readonly applicationDay: number;
  readonly soilTempC: number;
  readonly inhibitorUsed: boolean;
}

/** Fall anhydrous is gated on soil below 10 C at application. */
export const FALL_ANHYDROUS_MAX_SOIL_TEMP_C = 10;

/** True when a fall anhydrous application meets the temperature gate. */
export function fallAnhydrousAllowed(
  application: NitrogenApplication,
): boolean {
  assertApplication(application);
  if (application.form !== 'anhydrous') return true;
  if (application.applicationDay < 274) return false;
  return application.soilTempC < FALL_ANHYDROUS_MAX_SOIL_TEMP_C;
}

/**
 * Wet-spring loss multiplier: overly early fall nitrogen loses more when the
 * spring turns wet. Returns the retained fraction of applied N.
 */
export function wetSpringRetention(
  application: NitrogenApplication,
  springPrecipMm: number,
): number {
  assertApplication(application);
  if (!Number.isFinite(springPrecipMm) || springPrecipMm < 0) {
    throw new RangeError(
      'spring precipitation must be finite and non-negative',
    );
  }
  const fallApplied = application.applicationDay >= 274;
  const baseLoss = fallApplied ? 0.25 : 0.08;
  const wetness = Math.min(1, springPrecipMm / 300);
  const inhibitorCredit = application.inhibitorUsed ? 0.1 : 0;
  return Math.max(
    0,
    Math.min(1, 1 - baseLoss * (0.5 + wetness) + inhibitorCredit),
  );
}

/** Nitrate-credit half-life decay for carryover nitrogen. */
export function nitrateCreditDecay(
  initialLbNPerAcre: number,
  daysElapsed: number,
  halfLifeDays = 60,
): number {
  if (!Number.isFinite(initialLbNPerAcre) || initialLbNPerAcre < 0) {
    throw new RangeError('initial nitrate must be finite and non-negative');
  }
  if (!Number.isFinite(daysElapsed) || daysElapsed < 0) {
    throw new RangeError('elapsed days must be finite and non-negative');
  }
  if (!Number.isFinite(halfLifeDays) || halfLifeDays <= 0) {
    throw new RangeError('half-life must be finite and positive');
  }
  return initialLbNPerAcre * 0.5 ** (daysElapsed / halfLifeDays);
}

/** Side-dress rescue: recoverable yield fraction from a rescue pass. */
export function sideDressRescueFactor(
  deficiencySeverity: number,
  daysBeforeFlowering: number,
): number {
  if (
    !Number.isFinite(deficiencySeverity) ||
    deficiencySeverity < 0 ||
    deficiencySeverity > 1
  ) {
    throw new RangeError('deficiency severity must be between 0 and 1');
  }
  if (!Number.isFinite(daysBeforeFlowering) || daysBeforeFlowering < 0) {
    throw new RangeError(
      'days before flowering must be finite and non-negative',
    );
  }
  if (deficiencySeverity === 0) return 1;
  const timeliness = Math.max(0, 1 - daysBeforeFlowering / 45);
  return Math.max(0, 1 - deficiencySeverity * 0.5 * (1 - timeliness * 0.7));
}

export type DeferredNutrient = 'phosphorus' | 'potassium' | 'lime' | 'sulfur';

/** Explicit deferral marker for nutrients without calibrated rate tables. */
export function deferredNutrientGuidance(nutrient: DeferredNutrient): {
  readonly nutrient: DeferredNutrient;
  readonly recommendation: 'deferred';
  readonly reason: string;
} {
  return {
    nutrient,
    recommendation: 'deferred',
    reason:
      'No calibrated price-ratio rate table is modeled; soil-test values are reported without a rate prescription.',
  };
}

/** Rejects applications with impossible rates, days, or temperatures. */
function assertApplication(application: NitrogenApplication): void {
  if (
    !Number.isFinite(application.rateLbNPerAcre) ||
    application.rateLbNPerAcre <= 0
  ) {
    throw new RangeError('nitrogen rate must be finite and positive');
  }
  if (
    !Number.isInteger(application.applicationDay) ||
    application.applicationDay < 1 ||
    application.applicationDay > 365
  ) {
    throw new RangeError('application day must be an integer within 1-365');
  }
  if (!Number.isFinite(application.soilTempC)) {
    throw new RangeError('soil temperature must be finite');
  }
}
