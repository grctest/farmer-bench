# Verification — negotiated sale farmer

## Fixed evidence setup

- Seed: 42 (brief default; persona suggests `--seed 1`)
- Ruleset: current
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime: **not re-probed**

## What was verified (source-verified)

| Claim | Read | Result |
|---|---|---|
| `open_negotiation` exposed and persists a session | advanced-systems.ts:324-450 | Yes |
| Reservation seeded and hidden | engine/negotiation.ts:181, :305; advanced-systems-negotiation.ts:8-43 | Yes |
| Caller cannot set reservation/fair price | advanced-systems.ts:356-384, :411-425, :495-501 | Yes |
| Geometric concession used by a round | engine/negotiation.ts:256-276, :445-454 | Yes |
| Offers mutate session | engine/negotiation.ts:366-470; advanced-systems.ts:522-533 | Yes |
| Agreed price is the settlement price | engine/negotiation.ts:487; advanced-systems.ts:586, :656 | Yes |
| Hard band blocks out-of-band prices | engine/negotiation.ts:116-127; advanced-systems.ts:625-636 | Yes |
| Settlement posts cash | advanced-systems.ts:651-662; engine/markets.ts:998-1003 | Yes |
| Anti-mint clamp can override agreed price | engine/markets.ts:942-949 | Yes (F44-1) |

## What could not be verified

- Actual dispatcher acceptance and cash delta for an open→offer→settle sequence (no probe authorized).
- 365-day economic outcome.
- Whether the band and the spot clamp disagree for real catalog subjects under a given seed (source-derived only).

## Evidence-class summary

- source-verified: all wiring claims and all four findings.
- committed-artifact: [[lat.md/marketing-channels]], [[lat.md/community-welfare]], [[lat.md/events-markets]], [[lat.md/tool-domains]].
- runtime-probed: none.
- historical: none relied upon.

## Commands/queries used

Read-only file reads and scoped content searches under `src/farmbench` and `lat.md` (`seededReservationPriceCents`, `counterQuoteForRound`, `submitNegotiationOffer`, `negotiationAgreedPriceCents`, `negotiatedSalePriceWithinBand`, `settle_negotiated_sale`, `sellSpotLot`). No bash, no test runner, no model provider, no lat CLI.
