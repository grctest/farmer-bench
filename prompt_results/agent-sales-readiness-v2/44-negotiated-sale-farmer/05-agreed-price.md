# 05 — Agreed price

**Question.** Is `negotiationAgreedPriceCents` the engine-derived price used for payment?

**Answer.** Yes.

## Source trace

- `src/farmbench/engine/negotiation.ts#negotiationAcceptedOffer` walks `session.offers` backwards for the last `by === 'farmer'` offer **only when** `session.status === 'accepted'`.
- `src/farmbench/engine/negotiation.ts#negotiationAgreedPriceCents` returns that offer's `priceCents` (or `null`).
- `settle_negotiated_sale` (`src/farmbench/tools/registry/advanced-systems.ts`) calls both and refuses with `PRECONDITION_FAILED` when either is null.
- The accepted offer is the settlement price; a caller `priceCents` is ignored and echoed (`ignoredPriceCents` / `ignoredArgs`).
- `publicNegotiationSessions` publishes `agreedPriceCents` through the same helper, so the board and the settlement read one value.

## Probe evidence (seed 1)

`probes/probe-negotiation-loop.output.txt`:

- Accepted offer: `priceCents: 300` (quantity 1000 bu).
- Settlement requested with `priceCents: 1`:
  - `settle data.priceCents: 300`
  - `ignoredPriceCents: 1`, `ignoredArgs: ["priceCents"]`
  - `revenueCents: 300000` = 1000 × 300
  - cash delta `+300000`, ledger balanced, `finance.cashCents === ledger cash`
- `probes/probe-observation-and-grade.output.txt`: offer at the hidden reservation (515) accepted; settlement paid 515.

## Caveat

The agreed price is engine-derived from the offers, but the acceptance threshold it is compared against (`negotiationAcceptancePriceCents`) is seeded off the grade-blind `markCents` (finding F-01). The agreed price is therefore real, but the band and threshold can exceed what the lot is worth on the grade-adjusted spot path.

## Status

- Evidence class: `source-verified` + `runtime-probed (seed 1)`
- Outcome: **pass**

