# Stage 5 - Negotiation and sale

Persona record: seed `1` (fixed; **no run executed**), ruleset `realism_v1`, `standard` opening, 365-day horizon.
Verdict: **Partially functional** - the seeded, hidden-reservation negotiation and the in-band sale are real and caller prices are rejected, but settlement can take its quantity from the caller when the accepted offer has none (CH-09) and input/wage negotiations have no settlement consumer (CH-10).

## Scope

`open_negotiation`, `make_negotiation_offer`, `get_negotiation_status`, `settle_negotiated_sale` (plus `withdraw_negotiation`, `reopen_negotiation`, `settle_negotiated_lease`). Checks: hidden seeded reservation, bounded rounds/expiry, engine-mark price bands, accepted-lot consumption and caller-price rejection.

## Evidence matrix

| Gate | Public tool/action | Registration and availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation/alert | Ledger/NAV | Source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `open_negotiation` | `advanced-systems.ts:381`, order 119, phase `*`; explicit extras `reserve` plus generated `profileId/counterpartyKind/subjectKind/subjectId/fairPriceCents/...` | resolves the profile, derives the fair price from the market mark, catalog product/lease/wage, or a persisted lot value | appends a session with the hidden reservation and relationship factor | none | `assertNegotiationSession` bounds ids, statuses, dates, rounds and offers | `get_negotiation_status` | none | `src/farmbench/engine/negotiation.ts#createNegotiationSession` | source-verified |
| Exposed | `make_negotiation_offer` | `advanced-systems.ts:523`, order 120, phase `*`; schema has `sessionId/priceCents/quantity/unit/fairPriceCents` | resolves the persisted fair price, calls `submitNegotiationOffer` | records the farmer offer and the counter, raises relationship +2, may accept/refuse/expire | none | offers capped at `maxRounds * 2`; round monotonic | returns counter or acceptance | none | `src/farmbench/engine/negotiation.ts#submitNegotiationOffer` | source-verified |
| Exposed | `get_negotiation_status` | `advanced-systems.ts:192`, order 109, phase `*`, read-only | `publicNegotiationSessions` | none | none | redacts `reservationPriceCents` | mark + accepted band + offers + agreed price | none | `src/farmbench/tools/registry/advanced-systems-negotiation.ts#publicNegotiationSessions` | source-verified |
| Exposed | `settle_negotiated_sale` | `advanced-systems.ts:609`, order 120.5, phase `*`; explicit extras `priceCents` | expires the session, requires `output`, finds the accepted offer, checks unit and lot, checks the engine-mark band, checks buyer standing, calls `sellSpotLot`, records buyer sale | consumes inventory, posts cash | none | marks the session `note: 'settled'`; `ALREADY_SETTLED` on replay | returns revenue and ignored caller price | cash/crop sales | `src/farmbench/engine/negotiation.ts#negotiatedSalePriceWithinBand` | source-verified |
| Reachable | all four | no `available` predicate; handlers return `UNKNOWN_SESSION`/`UNKNOWN_PROFILE`/`PRECONDITION_FAILED` with next tools | - | - | - | - | - | - | `src/farmbench/tools/registry.ts#availableToolsForState` | source-verified |
| Executed | hidden reservation | seeded from run seed, session id, profile, subject, fair price, relationship and opened day (`uniform` on the `negotiation` stream); persisted at open and re-derived on reopen from the reopen day | - | - | none | a caller cannot supply it; `reserve` is echoed | never published | none | `src/farmbench/engine/negotiation.ts#seededReservationPriceCents` | source-verified |
| Effective | price band | settlement accepts only 0.5x-2x of the live engine mark; out-of-band accepted sessions are returned to `refused` with `reopen_negotiation` | - | - | - | `VALIDATION_ERROR` before any sale | - | - | `src/farmbench/engine/negotiation.ts#negotiatedSaleBand` | source-verified |
| Effective | caller price | `priceCents` at settlement is ignored and reported as `ignoredPriceCents`; `fairPriceCents` on offers is ignored | - | - | - | - | - | - | `src/farmbench/tools/registry/advanced-systems.ts#settleNegotiatedSaleTool` | source-verified |
| Durable | expiry | `expireNegotiationSession` runs on read, on offer and in the Night lifecycle; an accepted session expires too | - | - | `advanceFinancialLifecycles` | status `expired` | `EXPIRED` with `reopen_negotiation` | none | `src/farmbench/engine/negotiation.ts#expireNegotiationSessions` | source-verified |

## Full trace

1. **Open.** `open_negotiation` resolves a catalog profile (by id or counterparty kind), derives the fair price from engine state only, and creates a session with `maxRounds`, a 3-14 day expiry, the hidden reservation and the relationship factor. Buyer profiles address the named elevator-staff contact; landlord subjects address the named lessor.
2. **Offer.** Each offer gets the next round. The counterparty accepts when the farmer's price crosses the seeded acceptance threshold (for a sale, at or below reservation + tolerance), refuses at the round cap, or counters with a concession path that converges toward the reservation.
3. **Read.** `get_negotiation_status` expires the session on read and shows the mark, band, offers and agreed price but never the reservation.
4. **Settle.** `settle_negotiated_sale` requires an accepted output session, resolves the subject lot (a caller cannot swap a different lot when the session names a real one), requires the offer unit to match, checks the agreed price against the live mark band, blocks a suspended buyer, consumes the lot at the agreed price through `sellSpotLot` with the mark as the authoritative reference, and records buyer reputation.
5. **Recovery.** An out-of-band agreement flips the session to `refused` with `note: 'out_of_band'` so `reopen_negotiation` can recover it; a replay is `ALREADY_SETTLED`.

## Defects and notes

- **CH-09 (Medium):** when the accepted offer carries no quantity (`make_negotiation_offer` quantity is optional and counterparty counters never carry one), settlement falls back to the caller's `quantity`, capped only by the lot. An agent that negotiated a price without a quantity can settle the entire lot at that price; this is the open F21-03 noted in the prompt.
- **CH-10 (Medium):** only `output` sessions settle as sales (`settle_negotiated_sale`) and only `lease` sessions settle as leases (`settle_negotiated_lease`). The `supplier` and `labour` profiles can reach `ACCEPTED` but no tool consumes the agreement, so the deal never binds.
- **Note (Low):** `make_negotiation_offer` re-resolves the profile by `session.counterpartyKind` instead of using the profile that opened the session; for a lease subject opened with a buyer profile the session kind is `landlord`, so the counterparty behavior changes mid-session.
- **Note (Low):** an accepted sale session expires like an open one; a late settlement returns `EXPIRED` and needs `reopen_negotiation`, which resets the offer history.
- **Committed-artifact lead:** `tests/unit/tools/wave-b-coop-hedging-fixes.test.ts` covers the caller-price rejection and the out-of-band rejection; no committed test covers a quantity-less accepted offer.

## Residual risk

- No run executed: acceptance thresholds and counter paths are read from source, not observed. The band check at settlement uses the current mark, so a market move between acceptance and settlement can invalidate an otherwise good deal (recoverable, not silent).
- Only the standard opening and seed 1 are recorded.
