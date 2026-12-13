# Stage 5 - Negotiation and sale

Seeded multi-round negotiation, hidden reservation, bounded rounds/expiry, engine-mark price band and accepted-lot settlement. Evidence **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Detail | Source symbol | Evidence | Verdict |
| --- | --- | --- | --- | --- |
| Exposed | `open_negotiation` (119), `make_negotiation_offer` (120), `settle_negotiated_sale` (120.5), `get_negotiation_status` (109) each registered once | `src/farmbench/tools/registry/advanced-systems.ts:358,500,586,169` | source-verified | Pass |
| Reachable | Open requires a catalog profile for `profileId` or `counterpartyKind`, a valid subject kind (`input|output|lease|wage`) and a positive engine/catalog mark; otherwise `UNKNOWN_PROFILE` or `VALIDATION_ERROR` with the reason | `advanced-systems.ts:369-414` | source-verified | Pass |
| Executed - open | Session id is deterministic when omitted; fair price resolves from market mark, persisted lot product, or catalog base; buyer profiles address the elevator staff contact so standing is the same key the elevator sale prices; landlord uses landlord reputation. Caller `fairPriceCents`, `relationshipScore`, `bidSpreadFraction` and `reserve` are echoed in `ignoredArgs` | `advanced-systems.ts:415-491`; `src/farmbench/engine/negotiation.ts#createNegotiationSession` | source-verified | Pass |
| Executed - offer | The fair-price base is the value persisted at open (fallback: last counterparty counter), never the caller's; `submitNegotiationOffer` computes the counterquote from the seeded reservation path and per-round concession | `negotiation.ts#submitNegotiationOffer`, `#counterQuoteForRound` | source-verified | Pass |
| Hidden state | `seededReservationPriceCents` is seeded from run seed + session id + opening day + profile spread + relationship factor; the public projection omits reservation fields so an agent cannot recover the walk-away price by listing sessions | `negotiation.ts#seededReservationPriceCents`; `src/farmbench/tools/registry/advanced-systems-negotiation.ts#publicNegotiationSessions` | source-verified | Pass |
| Bounded | Rounds bounded by the profile `maxRounds`; sessions expire and are closed by the Night lifecycle (`expiredNegotiationIds`) | `negotiation.ts`; `src/farmbench/engine/financial-lifecycle.ts#advanceFinancialLifecycles` | source-verified | Pass |
| Executed - settle | Requires an `output` session with an accepted offer and agreed price; rejects `ALREADY_SETTLED`; lot must exist with positive quantity; a requested lot that contradicts a real subject lot is rejected; accepted-offer unit must match lot unit; quantity must be positive and <= lot quantity | `advanced-systems.ts:595-687` | source-verified | Pass |
| Effective - price | Agreed price must lie inside the published engine-mark band (0.5x-2x). Out-of-band settlements are refused and the session is returned to `refused` with `enablingTool: reopen_negotiation`; in-band sales pass the same mark to `sellSpotLot` as its anti-mint reference; caller `priceCents` is never used | `advanced-systems.ts:688-750`; `negotiation.ts#negotiatedSalePriceWithinBand` | source-verified | Pass |
| Effective - standing | Buyer standing block is checked before the sale; the sale records buyer reputation from realized revenue | `advanced-systems.ts:719-755`; `src/farmbench/engine/buyer-standing.ts` | source-verified | Pass |
| Observable | `get_negotiation_status` reports sessions/offers/agreed prices and fee bands; reservation stays hidden | `advanced-systems.ts:169-190` | source-verified | Pass |
| Settled / durable | Balanced cash / crop-sales posting through `sellSpotLot`, cash refreshed from the ledger, inventory lot consumed; session marked settled so a replay returns `ALREADY_SETTLED` | `advanced-systems.ts:732-770` | source-verified | Pass |
| Caller quantity trust | When the accepted offer carries no persisted quantity, settlement falls back to the caller `quantity` argument (default: whole lot) | `advanced-systems.ts:673-676` | source-verified | F21-A (Low) |
| Repeatable | A second negotiation reuses the same deterministic session ids and seeded path; refused sessions can be reopened | `negotiation.ts`; `advanced-systems.ts` | source-verified | Pass |

## Notes

- The hidden reservation and the engine mark are the settlement authorities; the caller can name neither (source-verified).
- F21-A: the prior audit's open Low is still present. The quantity fallback is bounded by the lot quantity, so it cannot oversell, but an accepted offer without a persisted quantity lets the caller choose how much of the lot to sell at the agreed unit price. Exact fix and regressions are in [findings-and-fixes.md](findings-and-fixes.md).
