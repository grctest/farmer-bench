/** Published forced-sale haircuts and the realization math built on them.
 *
 * Purpose: the scoring basis (`assembleNav`) and every liquidation-mode sale
 * path read the same table, so the forced NAV mark predicts exactly what a
 * forced sale realizes. Kept in a leaf module so `market-sale-paths` can use
 * the table without importing `scoring` (which would close an import cycle
 * through `market-system`).
 */
import { PROVISIONAL_GROWING_CROP_HAIRCUT } from './crop-valuation.ts';

export const FORCED_LIQUIDATION_HAIRCUTS = {
  inventory: 0.85,
  machinery: 0.75,
  structures: 0.5,
  land: 0.9,
  livestock: 0.85,
  apiary: 0.85,
  growing: PROVISIONAL_GROWING_CROP_HAIRCUT,
  perennial: 0.85,
  receivables: 1,
  prepaid: 1,
  // Co-op equity already carries the published 15% illiquidity haircut in the
  // pricer, so forced liquidation applies no second redemption discount.
  coop: 1,
  automation: 0.6,
  sensors: 0.5,
  waterRights: 0.7,
  margin: 1,
  // Verified credits settle at the programme price (ecosystemSettlementCents),
  // so the forced basis carries them at the same realizable value as
  // receivables; a sub-par mark would understate the cash settlement pays.
  ecosystemCredits: 1,
  ecosystemCreditsNavCents: 1,
  /** Book-only soil/structure/standing overlay: no outlet sells it. */
  environmentalQuality: 0,
  /** Certification value is an application fee, not a saleable asset. */
  certification: 0,
  /** Land-enterprise payments already settled in cash; audited at par. */
  landEnterprise: 1,
  /** Contracted rent is owed at par in both bases. */
  leaseRent: 1,
} as const;

/** Asset bucket carrying a forced-liquidation haircut factor. */
export type NavHaircutBucket = keyof typeof FORCED_LIQUIDATION_HAIRCUTS;

/** Result of pricing one asset at the forced-liquidation mark. */
export interface ForcedLiquidationRealization {
  readonly bucket: NavHaircutBucket;
  readonly haircut: number;
  readonly bookCents: number;
  readonly forcedMarkCents: number;
  readonly quoteCents: number;
  readonly realizedCents: number;
  /** Quote above the forced mark that liquidation mode forgives. */
  readonly haircutCents: number;
}

/** Prices a forced-liquidation sale: the engine quote capped at book × haircut. */
export function forcedLiquidationRealization(input: {
  readonly bookCents: number;
  readonly quoteCents: number;
  readonly bucket?: NavHaircutBucket;
}): ForcedLiquidationRealization {
  const bucket = input.bucket ?? 'inventory';
  const haircut = FORCED_LIQUIDATION_HAIRCUTS[bucket];
  const bookCents = Number.isFinite(input.bookCents)
    ? Math.max(0, Math.round(input.bookCents))
    : 0;
  const quoteCents = Number.isFinite(input.quoteCents)
    ? Math.max(0, Math.round(input.quoteCents))
    : 0;
  const forcedMarkCents = Math.round(bookCents * haircut);
  const realizedCents = Math.min(quoteCents, forcedMarkCents);
  return {
    bucket,
    haircut,
    bookCents,
    forcedMarkCents,
    quoteCents,
    realizedCents,
    haircutCents: Math.max(0, quoteCents - realizedCents),
  };
}
