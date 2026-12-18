# Stage 3 — Relationship

**Stage verdict: Fully functional.** `negotiationRelationshipFactor` derives a bounded multiplier
from the catalog profile's published weight and a persisted `0..100` score; the score is sourced from
landlord or buyer standing at open, cannot be forged by the caller, is published in the redacted
session read, and accumulates across conceded rounds. The state-derived standing also feeds
downstream term pricing (`REPUTATION_TRUSTED_MIN_SCORE`, `lenderStandingTermFactor`), though those
are downstream consumers rather than negotiation inputs.

## Evidence basis

| Field | Value |
| --- | --- |
| seed | none executed (source-only); nominal framing seed `3` |
| rulesetId | `realism_v1` |
| opening scenario | `standard` |
| horizon | 365 days / 1,460 ticks |
| probe | none — runtime behavior not re-probed |

## Evidence matrix — relationship seam

| Trace element | Current reality | Evidence class |
| --- | --- | --- |
| Public tool / action | No dedicated `relationship` tool; the factor is exposed through `get_negotiation_status` data fields `relationshipScore` and `relationshipFactor`. | source-verified |
| Exact schema | `get_negotiation_status` provider schema (committed manifest `docs/reference/tools/negotiation.json`) includes `sessionId` filter; the shape itself is defined in `publicNegotiationSessions`. | source-verified + committed-artifact |
| Registration | `get_negotiation_status` registered once (stage 1); the factor helper is engine-internal, not a tool. | source-verified |
| Availability predicate | `phase: '*'`, provider-visible. | source-verified |
| Handler / engine mutation | `negotiation.ts#negotiationRelationshipFactor:187-203` = `1 − weight × ((score−50)/50) × 0.5`, clamped to `[0.5, 1.5]` and rounded to 3 decimals; stored at open (`:426-429`) and recomputed on each conceded round (`:576-579`). | source-verified |
| Scheduler / Night caller | None; relationship changes synchronously during `submitNegotiationOffer`. | source-verified |
| Persisted state & invariants | `relationshipScore ∈ [0,100]` validated at `invariants-advanced-systems.ts:576-577`; `relationshipFactor` lives on `PersistedNegotiationSession`. | source-verified |
| Observation / alert | `publicNegotiationSessions:44-45` publishes both fields; `open_negotiation` result also returns `relationshipScore` and `standingSource` (`landlord_reputation` vs `buyer_standing`). | source-verified |
| Ledger / NAV | Relationship itself posts nothing; a settled negotiated sale moves buyer standing via `recordBuyerSale` (`advanced-systems.ts:799-803`), which future sessions read as relationship at open. | source-verified |
| Downstanding consumers | `reputation.ts#REPUTATION_TRUSTED_MIN_SCORE:90` (trusted band at 85) and `credit.ts#lenderStandingTermFactor:902` (term factor from lender score) consume persisted reputation; they are term-pricing consumers, not negotiation counterquote inputs. | source-verified |
| Evidence class | All rows source-verified unless marked committed-artifact. | source-verified |

## Gate assessment

- **Exposed — pass.** Both score and factor are in the public session shape; no hidden factor.
- **Reachable — pass.** Standing is resolved from persisted state: landlord via `landlordReputationKey`
  / `getReputationScore`, buyer via `standingKeyForBuyer` / `getBuyerStanding`; caller
  `relationshipScore` is in `ignoredArgs` (`advanced-systems.ts:461-473`).
- **Executed — pass.** The factor is applied in `seededReservationPriceCents:219-224` and
  `openingCounterQuoteCents:255-260`; conceded rounds mutate and persist it.
- **Effective — pass.** Higher/lower standing changes the spread and concession magnitude; a
  conceded round raises the score by 2 and the next counterquote uses the updated session score.
  No source defect found in this stage.
- **Observable and recoverable — pass.** Score/factor and `standingSource` are readable; withdrawal
  keeps the score for `reopen_negotiation` (`negotiation.ts:679-684`).
- **Settled and durable — pass.** Score and factor survive rounds and ticks behind invariants.
- **Repeatable and economical — partial.** Mechanism is repeatable; persona profitability remains
  unproven (no run).

## Findings in this stage

None open. The resolved F108-01 item (conceded rounds updating relationship) is confirmed at
`negotiation.ts:567-581` and is listed as resolved in the README.

## Verified working (source-verified)

- `negotiationRelationshipFactor` is clamped to published `[RELATIONSHIP_FACTOR_MIN 0.5,
  RELATIONSHIP_FACTOR_MAX 1.5]` and rounds to 3 decimals for reproducibility.
- Buyer standing key is unified: `buyerStandingKey`/`standingKeyForBuyer`
  (`buyer-standing.ts:27-79`) make the elevator-staff contact and the elevator sale outlet share one
  authority; negotiation reads the same key the sale writes.
- A settled sale's `recordBuyerSale` feeds the persisted reputation that the next `open_negotiation`
  reads as relationship — a genuine cross-round memory without caller input.
