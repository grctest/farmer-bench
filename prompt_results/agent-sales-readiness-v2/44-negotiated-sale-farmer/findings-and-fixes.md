# Findings and fixes - 44 negotiated sale farmer

Verdict: **partial**. The loop works end to end (open, offer, counter, accept, band, settle to cash with reputation), and the reservation is redacted and caller-proof at open. But the hidden reservation can be probed across free same-day reopens, the counter schedule drifts from the acceptance threshold, and an accepted deal can be unsettleable. Severities: **1 high, 5 medium, 4 low**. Source-only audit: runtime not re-probed.

## High

### H1 - The hidden reservation can be probed across free same-day reopens
- Evidence: `reopenNegotiationSession` re-seeds from the current day
  (`src/farmbench/engine/negotiation.ts:534-545`); a same-day reopen keeps the
  same seed/session id (only the +2-per-round relationship score shifts it).
  `reopen_negotiation` charges nothing and is unlimited
  (`src/farmbench/tools/registry/leases.ts:700-783`). Acceptance is a clean
  oracle (`negotiation.ts:422-435`).
- Fix: re-seed on a monotonic reopen counter or new session id, and/or charge a
  reopen fee and cap reopens.

## Medium

### M1 - Counter schedule drifts from the acceptance threshold
- Evidence: acceptance uses the persisted `session.reservationPriceCents`
  (`negotiation.ts:401-425`); `counterQuoteForRound` recomputes the reservation
  from the current relationship score (`negotiation.ts:266-267`, called at
  `:446-455`), which rises +2 per conceded round (`:463-468`).
- Fix: pass the persisted reservation (and opening quote) into the round quote.

### M2 - An accepted deal can be unsettleable
- Evidence: the engine accepts any offer at or below the reservation for a sale
  (`negotiation.ts:422-435`); the 0.5x-2x band is checked only at settlement and
  flips the session to `refused` on failure
  (`src/farmbench/tools/registry/advanced-systems.ts:689-715`).
- Fix: check the band at acceptance and expose it in the offer response.

### M3 - The agreed price is the farmer's ask, not a cleared quote
- Evidence: `negotiationAgreedPriceCents` returns the last farmer offer
  (`negotiation.ts:486-504`); acceptance does not compare it with the
  counterparty counter.
- Fix: settle at the better of the two prices for the farmer, or require the ask
  to meet the counter.

### M4 - Offer unit/quantity is validated only at settlement
- Evidence: `make_negotiation_offer` accepts any unit
  (`advanced-systems.ts:542-556`); settlement rejects a unit mismatch
  (`:650-670`).
- Fix: validate at offer time.

### M5 - No receivable/credit settlement
- Evidence: `settle_negotiated_sale` settles only through `sellSpotLot` to cash
  (`advanced-systems.ts:742-760`).
- Fix: add an optional deferred-payment mode with a due day.

## Low

### L1 - A zero engine mark makes settlement impossible
- Evidence: `markCents = marketPrice(...) || lot.valueCents / lot.quantity`
  (`advanced-systems.ts:684-688`); `negotiatedSalePriceWithinBand` returns false
  for a non-positive mark (`negotiation.ts:120`).
- Fix: refuse to open a session with no positive mark.

### L2 - No settlement receipt id or standing delta
- Evidence: the response (`advanced-systems.ts:771-780`) has no ledger id or
  standing delta.
- Fix: return both.

### L3 - No monotonic-offer requirement
- Evidence: `submitNegotiationOffer` accepts a repeated or worse offer
  (`negotiation.ts:366-483`).
- Fix: reject non-improving offers with a readable code.

### L4 - The reservation is persisted in clear state and redacted only at the registry
- Evidence: `reservationPriceCents` is a session field
  (`src/farmbench/engine/state/advanced-systems-state.ts:83`), hidden only by
  `publicNegotiationSessions`
  (`src/farmbench/tools/registry/advanced-systems-negotiation.ts:10-51`).
- Fix: keep it out of exported state views or mark it write-only.
