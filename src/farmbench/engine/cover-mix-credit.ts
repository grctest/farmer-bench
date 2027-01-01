/**
 * Cover-mix soil-service credit: the single biomass gate and ledger posting
 * shared by the whole-field termination, the zoned termination commit and the
 * companion (intercrop) termination seam.
 */
import coverMixCatalog from '../catalog/data/crops/cover_mix.json' with {
  type: 'json',
};
import type { SimClock } from './clock.ts';
import { postLedgerEntry, SOIL_SERVICE_CREDIT_MEMO } from './ledger.ts';
import type { FarmState } from './state/types.ts';

export const COVER_MIX_NITROGEN_CREDIT_LB_AC =
  coverMixCatalog.nitrogen_credit_lb_ac ?? 0;
export const COVER_MIX_SERVICE_CREDIT_CENTS_AC =
  coverMixCatalog.soil_service_credit_cents_ac ?? 0;

/**
 * Biomass fraction (0..1) below which a terminated cover stand earns no
 * soil-service credit. Purpose: a failed or barely emerged stand must not
 * mint the full per-acre ecological payment.
 */
export const COVER_MIX_SERVICE_CREDIT_MIN_BIOMASS_FRACTION = 0.25;

/**
 * Biomass-gated share (0..1) of the one-time soil-service credit. Zero for a
 * failed stand, and proportional between the published floor and full biomass
 * so a thin stand is paid less than a fully grown cover.
 */
export function coverMixServiceCreditFraction(
  biomassFraction: number,
  stage?: string,
): number {
  if (stage === 'failed') return 0;
  if (!Number.isFinite(biomassFraction)) return 0;
  const clamped = Math.max(0, Math.min(1, biomassFraction));
  if (clamped <= COVER_MIX_SERVICE_CREDIT_MIN_BIOMASS_FRACTION) return 0;
  const span = 1 - COVER_MIX_SERVICE_CREDIT_MIN_BIOMASS_FRACTION;
  return (
    Math.round(
      ((clamped - COVER_MIX_SERVICE_CREDIT_MIN_BIOMASS_FRACTION) / span) *
        10_000,
    ) / 10_000
  );
}

/**
 * Posts the one-time per-field-year soil-service credit to cash/other_income,
 * scaled by the biomass gate. Idempotent through `serviceCreditPostedYearIndex`:
 * a duplicate termination in the same crop year never re-posts.
 */
export function postCoverMixServiceCredit(
  state: FarmState,
  fieldIndex: number,
  clock: SimClock,
  biomassFraction: number,
  stage?: string,
): FarmState {
  const field = state.fields[fieldIndex];
  if (field === undefined) return state;
  if (field.serviceCreditPostedYearIndex === clock.yearIndex) return state;
  if (!(COVER_MIX_SERVICE_CREDIT_CENTS_AC > 0)) return state;
  const creditedFraction = coverMixServiceCreditFraction(
    biomassFraction,
    stage,
  );
  if (creditedFraction <= 0) return state;
  const creditCents = Math.round(
    COVER_MIX_SERVICE_CREDIT_CENTS_AC * field.acres * creditedFraction,
  );
  const cashCents = state.finance.cashCents + creditCents;
  if (
    !Number.isSafeInteger(creditCents) ||
    creditCents <= 0 ||
    !Number.isSafeInteger(cashCents)
  ) {
    return state;
  }
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    `${SOIL_SERVICE_CREDIT_MEMO}: ${field.id} year ${clock.yearIndex}`,
    [
      {
        accountId: 'cash',
        direction: 'debit' as const,
        amountCents: creditCents,
      },
      {
        accountId: 'other_income',
        direction: 'credit' as const,
        amountCents: creditCents,
      },
    ],
    undefined,
    field.id,
  );
  const fields = [...state.fields];
  fields[fieldIndex] = {
    ...field,
    serviceCreditPostedYearIndex: clock.yearIndex,
  };
  return {
    ...state,
    fields,
    ledger,
    finance: { ...state.finance, cashCents },
  };
}
