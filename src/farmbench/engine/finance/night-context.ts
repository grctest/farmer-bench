/** Night-scoped finance context: clock, seed, knobs, and night-local scratch
 * carrying the payment-failure candidate and force-majeure flag. Exactly one
 * ctx exists per Night tick; it is never farm state. */
import type { AnimalCatalog, EcosystemProgram } from '../../catalog/schemas.ts';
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
  /** Catalog land auctions, used to close unbid-on lots and post notices. */
  readonly landAuctions?: import('../../catalog/schemas.ts').LandAuctionCatalog;
  /** Catalog certification definitions used by the nightly certification audit. */
  readonly certificationDefinitions?: readonly import('../certifications.ts').CertificationDefinition[];
  /** Animal facility catalog used by the nightly MMP applicability check. */
  readonly animalCatalog?: AnimalCatalog;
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
