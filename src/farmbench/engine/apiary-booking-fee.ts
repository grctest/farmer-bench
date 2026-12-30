import type { LedgerState } from './ledger.ts';

// @lat: [[livestock#Livestock and apiary#Apiary#Pollination booking-fee fallback]]
export const POLLINATION_BOOKING_FEE_SHARE = 0.25;

/**
 * Weather-independent identity of an offer: year plus field, without the
 * GDD-derived start/end day embedded in the published offer ID. Both the
 * current stable ids (`POLL-<year>-<field>` / `POLL-<year>`) and the legacy
 * windowed ids (`POLL-<year>-<field>-<start>-<end>` / `POLL-<year>-<start>-<end>`)
 * canonicalize to the same identity.
 */
export function pollinationOfferKey(offerId: string): string | undefined {
  if (!offerId.startsWith('POLL-')) return undefined;
  const parts = offerId.split('-');
  if (parts.length < 2 || !/^\d+$/.test(parts[1] ?? '')) return undefined;
  const last = parts[parts.length - 1];
  const previous = parts[parts.length - 2];
  if (
    parts.length >= 4 &&
    last !== undefined &&
    previous !== undefined &&
    /^\d+$/.test(last) &&
    /^\d+$/.test(previous)
  ) {
    return parts.slice(0, -2).join('-');
  }
  return offerId;
}

/**
 * Retained ledger marker for the booking deposit. The deposit key survives a
 * cancelled contract, so the same offer can never post a second deposit in the
 * same year, and the refund key makes the reversal post at most once.
 */
export function pollinationDepositOnceKey(offerId: string): string {
  const offerKey = pollinationOfferKey(offerId) ?? offerId;
  return `apiary:pollination-booking-deposit:${offerKey}`;
}

/**
 * Ledger marker making the booking-deposit refund post at most once. The key
 * shares the deposit's weather-independent offer identity, so a regenerated
 * offer id for the same year and field cannot reverse the deposit twice.
 */
export function pollinationDepositRefundOnceKey(contractId: string): string {
  const offerKey = pollinationOfferKey(contractId) ?? contractId;
  return `apiary:pollination-booking-refund:${offerKey}`;
}

/**
 * Deposit cents actually posted for an offer, read back from the retained
 * ledger marker. Purpose: refunds and final settlement net the real advance
 * instead of trusting a persisted boolean that a repair could drop.
 * Owner: apiary booking fee; Sync: returns undefined when no deposit posted.
 */
export function pollinationDepositPostedCents(
  ledger: LedgerState,
  offerId: string,
): number | undefined {
  const onceKey = pollinationDepositOnceKey(offerId);
  const posting = ledger.postings.find(
    (candidate) => candidate.onceKey === onceKey,
  );
  if (posting === undefined) return undefined;
  return posting.entries
    .filter(
      (entry) => entry.accountId === 'cash' && entry.direction === 'debit',
    )
    .reduce((total, entry) => total + entry.amountCents, 0);
}

/**
 * Ledger marker making one contract's final pollination settlement post once.
 * The offer identity and crop year settle the contract: the paying leg is not
 * part of the key, so a re-entered contract cannot mint a second payment by
 * flipping its direction or shifting its bloom window.
 */
export function pollinationSettlementOnceKey(
  contractId: string,
  yearIndex: number,
): string {
  if (contractId.length === 0) {
    throw new RangeError('pollination contract id must not be empty');
  }
  if (!Number.isSafeInteger(yearIndex) || yearIndex < 0) {
    throw new RangeError(
      'pollination settlement year must be a non-negative integer',
    );
  }
  const offerKey = pollinationOfferKey(contractId) ?? contractId;
  return `apiary:pollination-settlement:${offerKey}:${yearIndex}`;
}
