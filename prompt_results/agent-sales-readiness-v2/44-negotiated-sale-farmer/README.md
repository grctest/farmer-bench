# Negotiated sale farmer — sales/valuation readiness audit

Entity: a negotiation-led farm that opens sessions, makes offers across rounds, watches geometric counter-quotes, and settles an accepted output negotiation into cash.

**Overall verdict: Fully functional -> Partially functional** (technical support). The hidden seeded reservation, geometric concession schedule, engine-derived agreed price, hard settlement band and cash settlement are all wired end to end, but an accepted session can be unsettleable with no recovery path (NEW-01) and settlement can silently pay less than the price it reports (F44-1).

**Economic result: Not verified.** No probe was authorized; 365-day proceeds are `not re-probed`. The settlement band is source-verified but the realised price is not quantified.

Fixed setup for anything stated: seed 42 (brief default; persona suggests `--seed 1`), current ruleset, "standard diversified farm", 365 days.

**Enhancement pass:** 2 confirmed (F44-1, F44-2), 2 corrected (F44-3 Low -> Medium, F44-4 scope extended to `open_negotiation`), 0 invalidated, 2 new (NEW-01, NEW-02). All claims re-derived from current source; runtime still not re-probed.

## Files

- [stage-1-2-orientation-and-reservation.md](stage-1-2-orientation-and-reservation.md)
- [stage-3-4-concessions-and-offers.md](stage-3-4-concessions-and-offers.md)
- [stage-5-6-agreed-price-and-band.md](stage-5-6-agreed-price-and-band.md)
- [stage-7-8-settlement-and-evidence.md](stage-7-8-settlement-and-evidence.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Stage verdicts

| Stage | Verdict | Core evidence |
|---|---|---|
| 1 Orientation | Fully functional | `open_negotiation` (tools/registry/advanced-systems.ts:324); `publicNegotiationSessions` redacts the reservation (advanced-systems-negotiation.ts:8) |
| 2 Reservation | Fully functional | `seededReservationPriceCents` (engine/negotiation.ts:181) persisted at :305; caller `reserve`/`fairPriceCents` ignored (advanced-systems.ts:411-425) |
| 3 Concessions | Fully functional | `counterQuoteForRound` (:256) called by `submitNegotiationOffer` (:445) |
| 4 Offers | Fully functional | `make_negotiation_offer` (advanced-systems.ts:470) persists the session (:522-533) |
| 5 Agreed price | Fully functional | `negotiationAgreedPriceCents` (:487) is the settlement price (advanced-systems.ts:586, :656) |
| 6 Hard band | Fully functional | `negotiatedSalePriceWithinBand` (:116) enforced at advanced-systems.ts:625 |
| 7 Settlement | Fully functional with a caveat | `settle_negotiated_sale` (advanced-systems.ts:558) → `sellSpotLot` (:651); see F44-1 |
| 8 Settlement/evidence | Partially verifiable | ledger posting source-verified; 365-day outcome not re-probed |
