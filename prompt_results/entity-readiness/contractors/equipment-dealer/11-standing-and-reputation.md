# Stage 11 — Standing and reputation

**Stage verdict:** Fully functional as a **standing-neutral** path (source-verified; not runtime-probed).

The dealer is deliberately standing-neutral. `COUNTERPARTY` has no `dealer`
key, and `counterpartyKind` has no dealer branch (unknown ids fall to
`unknown`). No dealer tool calls `adjustReputation`,
`recordSaleReputation`, `recordInputSupplierStanding` or any other standing
writer. `get_advice` returns `standingEffect: 'none'`, and the dealer's
`sellsRecommendation` conflict is disclosed without moving any score. The
`REPUTATION_TRUSTED_MIN_SCORE` export drives the general 0..100 band used by
contractor counterparties; the dealer does not read or write it.

## Evidence matrix

| Gate | Public tool/action and exact schema | Registration and availability predicate | Handler | Engine mutation / persisted state | Observation / alert | Ledger / NAV | Exact source symbols | Evidence |
|---|---|---|---|---|---|---|---|---|
| Dealer is not a counterparty key | `COUNTERPARTY` object | Imported by negotiation/community, not by dealer tools | No dealer id exists to pass to `adjustReputation` | No dealer record in `state.reputation.counterparties` | `get_reputation` never lists a dealer | n/a | `src/farmbench/engine/reputation.ts#COUNTERPARTY` | source-verified |
| No dealer kind | `counterpartyKind(id)` | n/a | Falls through to `unknown` for any dealer-like id | No mutation | n/a | n/a | `src/farmbench/engine/negotiation.ts#counterpartyKind` | source-verified |
| No standing write in dealer paths | `get_advice`, `buy_machine`, `repair_machine`, auction tools, `cancel_machine_order` | n/a | Searched the dealer handler/engine files for `adjustReputation`, `recordSaleReputation`, `COUNTERPARTY`: no callers | No reputation mutation | `get_advice` returns `standingEffect: 'none'` | n/a | `src/farmbench/tools/registry/info-advice.ts`, `src/farmbench/tools/registry/machinery.ts`, `src/farmbench/tools/registry/machinery-repair.ts`, `src/farmbench/tools/registry/machinery-auction.ts`, `src/farmbench/engine/quote.ts` | source-verified |
| Standing claim has a live caller or is absent | `get_reputation` and the contractor standing band | `REPUTATION_TRUSTED_MIN_SCORE = 85` | `reputationBand` is the live consumer (contractor counterparties); no dealer consumer | Persisted counterparty records for other ids only | `get_reputation` report | n/a | `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `#reputationBand` | source-verified |
| Conflict does not improve standing | `sellsRecommendation: true` | n/a | No `adjustReputation` call receives the conflict; it only feeds the advice quality multiplier | No change | Conflict disclosed; standing neutral | n/a | `src/farmbench/engine/info-network.ts#adviceQualityMultiplier` | source-verified |
| General standing displays unrelated | `get_reputation` | Phase-gated read | Lists persisted records; dealer absent until another path writes it | n/a | Dealer not shown | n/a | `src/farmbench/engine/reputation.ts#reputationReport` | source-verified |

## Trace

1. `get_advice` (equipment) charges no standing movement and returns
   `standingEffect: 'none'`.
2. `buy_machine` and `repair_machine`/auction paths do not call any reputation
   helper, so the reputation graph is unchanged.
3. `COUNTERPARTY` has no dealer key; `counterpartyKind` maps any such id to
   `unknown`.
4. `REPUTATION_TRUSTED_MIN_SCORE` is used by the shared `reputationBand` for
   the contractor/other counterparties, not the dealer.

## Notes

- **Explicit flag:** the equipment-dealer relationship is standing-neutral by
  design. A buyer cannot build or lose dealer standing, and the seller conflict
  has no relationship-score consequence. This matches `lat.md/machinery-labor.md`
  ("Equipment-dealer paths are standing-neutral").
- Not a defect: the standing-neutral design is documented and has no hidden
  write; if future dealer financing is meant to use a credit-rating outcome,
  that is the existing `creditRatingFromApplications` seam, not reputation.

## Evidence class

`source-verified`.

