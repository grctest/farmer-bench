# Stage 7 — Caller-price rejection

**Question:** is any caller-supplied bid price rejected in favour of the
engine-derived quote?

## What the source shows

- The bid route takes no price argument: `cashBidCents` derives the bid from the
  close or the canonical lot quote plus the seeded cadence. A caller cannot pass
  a bid.
- At fill, `settleLimitOrdersNight` passes `quoteCents` to `sellSpotLot` with
  `priceIsStateDerived = true`; the parked limit is used only for
  `quoteCents >= limitCents`. `sellSpotLot`
  (`src/farmbench/engine/markets.ts#sellSpotLot`) settles the canonical quote
  for any non-state-derived caller, and `IGNORED_SALE_PRICE_ARGS` covers forged
  price keys on `sell_spot`.
- A lot failing lien/identity/finished-good/severe-moisture gates is rejected
  before settlement; the caller's limit cannot override a gate.

## Verdict

**Works.** No caller price can move the executed amount.

## Evidence

Source-verified: `engine/market-system.ts#settleLimitOrdersNight`,
`engine/markets.ts#sellSpotLot`, `registry/market-rhythm.ts`.
