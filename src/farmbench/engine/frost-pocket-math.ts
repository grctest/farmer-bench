/**
 * Pure counterfactual-design math for the F-CE-04 frost-pocket and F-SF-05
 * head-rot probe proposals (see
 * docs/reference/consequence-counterfactual-probe-design.md).
 *
 * PROVISIONAL scaffolding only: every magnitude is a caller-supplied
 * estimate, not calibrated truth. These helpers book no state, post no
 * ledger entries, touch no providers and run no probes; they exist so the
 * probe design can be reviewed and tripwired without executing it. Never add
 * their outputs as a second settlement multiplier — settlement stays with
 * `frostKillFactor`, `etDeficitYieldFactor` and the harvest completion path.
 */

/** Frost-pocket probe inputs; all magnitudes are caller-supplied estimates. */
export interface FrostPocketDeltaInput {
  /** Retained-yield share of the early stand after the frost, clamped [0,1]. */
  readonly earlyRetainedShare: number;
  /** Retained-yield share of the late stand after the same frost, clamped [0,1]. */
  readonly lateRetainedShare: number;
  /** Reference yield in bushels per acre (estimate, non-negative). */
  readonly yieldBuPerAcre: number;
  /** Priced acres (non-negative). */
  readonly acres: number;
  /** Price in integer cents per bushel (non-negative). */
  readonly priceCentsPerBu: number;
}

function clampShare(value: number, label: string): number {
  if (!Number.isFinite(value)) {
    throw new RangeError(`${label} must be finite`);
  }
  return Math.min(1, Math.max(0, value));
}

function assertNonNegative(value: number, label: string): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(`${label} must be finite and non-negative`);
  }
}

/**
 * Payable frost-escape delta in integer cents (early minus late) for one
 * fixed-seed frost event. Returns 0 when the early stand keeps no advantage.
 */
export function frostPocketPayableDeltaCents(
  input: FrostPocketDeltaInput,
): number {
  const early = clampShare(input.earlyRetainedShare, 'earlyRetainedShare');
  const late = clampShare(input.lateRetainedShare, 'lateRetainedShare');
  assertNonNegative(input.yieldBuPerAcre, 'yieldBuPerAcre');
  assertNonNegative(input.acres, 'acres');
  if (!Number.isSafeInteger(input.priceCentsPerBu) || input.priceCentsPerBu < 0) {
    throw new RangeError('priceCentsPerBu must be a non-negative integer');
  }
  const advantageBu = Math.max(
    0,
    (early - late) * input.yieldBuPerAcre * input.acres,
  );
  const deltaCents = Math.round(advantageBu * input.priceCentsPerBu);
  if (!Number.isSafeInteger(deltaCents) || deltaCents < 0) {
    throw new RangeError('frost-pocket delta is invalid');
  }
  return deltaCents;
}

/**
 * Head-rot pressure share in [0,1] from accumulated leaf-wetness hours.
 * The 15-hour default threshold mirrors the `?? 15` fallback used by the
 * harvest completion path for profiles without a published threshold; pass an
 * explicit threshold when the profile publishes one. The half-threshold
 * onset ramp is a PROVISIONAL design choice for the authorized probe only,
 * not a calibrated disease curve — do not wire it into settlement.
 */
export function headRotPressureShare(
  leafWetnessHours: number,
  thresholdHours = 15,
): number {
  if (!Number.isFinite(leafWetnessHours) || leafWetnessHours < 0) {
    throw new RangeError('leafWetnessHours must be finite and non-negative');
  }
  if (!Number.isFinite(thresholdHours) || thresholdHours <= 0) {
    throw new RangeError('thresholdHours must be finite and positive');
  }
  return Math.min(1, Math.max(0, leafWetnessHours / thresholdHours - 0.5));
}
