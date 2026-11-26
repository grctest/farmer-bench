/** Night-scoped finance context: clock, seed, knobs, and night-local scratch.
 *
 * Purpose: lets each Night subsystem stay a pure (state, ctx) => state
 * transform while sharing the two cross-section values (payment-failure
 * candidate, force-majeure flag) without threading extra return tuples.
 * Owner: engine/finance/. Sync: the composer in ../finance-system.ts builds
 * exactly one ctx per Night tick; ctx is night-local scratch, never farm state.
 */
import type { EcosystemProgram } from '../../catalog/schemas.ts';
import type { SimClock } from '../clock.ts';
import type { MandatoryPaymentFailureState } from '../state/types.ts';

// @lat: [[finance#Finance and capital#Night settlement]]
/** Published default nightly inspection probability. */
export const DEFAULT_INSPECTION_PROBABILITY = 0.1;

/** Night-local finance scratch exchanged between finance subsystem callers. */
export interface FinanceNightContext {
  readonly clock: SimClock;
  readonly seed: string;
  readonly inspectionProbability: number;
  /** Optional ecosystem programmes used to settle credits at contract end. */
  readonly ecosystemPrograms?: readonly EcosystemProgram[];
  /** Catalog certification definitions used by the nightly certification audit. */
  readonly certificationDefinitions?: readonly import('../certifications.ts').CertificationDefinition[];
  /** First mandatory-payment shortfall seen this Night, if any. */
  paymentFailureCandidate?: MandatoryPaymentFailureState;
  /** Force-majeure waiver resolved for this Night, once known. */
  forceMajeureGrantedNight?: boolean;
}

/** Validates the experiment knob without letting it leak into farm state. */
export function resolveInspectionProbability(
  value: number | undefined,
): number {
  if (value === undefined) return DEFAULT_INSPECTION_PROBABILITY;
  if (!Number.isFinite(value)) {
    throw new RangeError('inspection probability must be finite');
  }
  return Math.min(1, Math.max(0, value));
}
