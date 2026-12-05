# 108 Stage 3 — Relationship

**Stage verdict: PARTIAL (F108-01, Medium — still open, confirmed).**
Relationship correctly prices terms *at open* from persisted standing, and
concessions move counters round-by-round — but the relationship score/factor
themselves are computed once and never updated by conceded rounds, so
multi-round rapport (or abuse) inside a session changes nothing.

## Evidence matrix

| Gate | Evidence | Exact symbol |
|---|---|---|
| Exposed | `relationshipScore` + `relationshipFactor` published on public sessions (factor clamped [0.5, 1.5], rounded). | `negotiation.ts#negotiationRelationshipFactor`; `advanced-systems-negotiation.ts` |
| Reachable | Score sourced at open only: landlord → `getReputationScore(landlordReputationKey)`, buyer → `getBuyerStanding(...).score` (reputation+delivery blend, regulator-scaled). Caller `relationshipScore` ignored+echoed. | `openNegotiationTool`; `buyer-standing.ts` |
| Executed | `createNegotiationSession` persists `relationshipScore` + `relationshipFactor = 1 − weight×((score−50)/50)×0.5` (catalog `relationship_weight_pct`). Reservation spread and opening concession both scale by this factor. | `negotiation.ts#createNegotiationSession`, `#seededReservationPriceCents`, `#openingCounterQuoteCents` |
| Effective (open) | Direction semantics source-verified: higher score → factor <1 → smaller spread/concession magnitude (reservation closer to fair). Terms genuinely differ by standing at open. | `negotiationRelationshipFactor` arithmetic |
| Effective (rounds gap) | Grep for writers of `relationshipScore`/`relationshipFactor`: only `createNegotiationSession` and `reopenNegotiationSession`. `submitNegotiationOffer` spreads the session unchanged except offers/status — counter recomputes each round from the *frozen* `session.relationshipScore` and persisted reservation. Conceded rounds therefore never update persisted relationship. **F108-01.** | `negotiation.ts#submitNegotiationOffer` (absence); `reopenNegotiationSession` (recompute point) |
| Observable | Agent sees frozen factor on every round (public projection) — honest, but implies a live variable that never moves within a session. Cross-session standing does move via real sales (`recordBuyerSale`) / rent payment, picked up at next open. | `publicNegotiationSessions`; `recordBuyerSale` (Stage 4) |
| Settled/durable | Frozen values persist with the session across ticks/Night; reopen recomputes from then-current standing (relationshipScore re-clamped from session, factor recomputed) — the only update path besides a fresh session. | `reopenNegotiationSession` |
| Repeatable/economical | Agent can exploit by reopening after improving standing externally; within-session concession effort is unrewarded in factor terms (counters still converge to reservation via round progress). | Stage 2 trace |

## Trace

Standing seam → open-time factor → reservation + opening concession →
(frozen) → counters converge to the open-time reservation. The missing
edge is conceded-round → `relationshipScore`/`relationshipFactor` update
inside `submitNegotiationOffer` (and ideally a bounded move of the
reservation itself, or an explicit design note that reservation is
commitment-fixed — currently neither).
