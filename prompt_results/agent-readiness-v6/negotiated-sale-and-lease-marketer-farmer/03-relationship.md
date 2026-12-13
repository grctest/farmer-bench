# Stage 3 - Relationship

`negotiationRelationshipFactor` must change terms from persisted standing and remember a concession across rounds.

## Trace

- **Exposed.** Relationship score and factor appear on `get_negotiation_status`; standing is read from `getBuyerStanding`/landlord reputation at open.
- **Reachable.** Score comes from persisted buyer standing or landlord reputation, clamped 0..100. No caller can supply it.
- **Executed.** `negotiationRelationshipFactor(profile, score)` maps the score through the catalog `relationship_weight_pct` into the published band `[0.5, 1.5]`. It scales the reservation spread and the opening concession, so standing changes the counterparty's terms.
- **Effective.** After each conceded round `submitNegotiationOffer` raises the session score by 2 (capped 100) and recomputes the persisted `relationshipFactor`; the counterquote for that round used the pre-round score, so the concession only affects later rounds. A caller can neither raise the score directly nor reset it.
- **Observable.** The status tool reports the current score and factor; the redacted session shows the round history for the farmer and latest counterparty quote.
- **Settled.** No cash; the effect is on future quotes.

## Evidence matrix

| Gate | Public tool/action | Handler | Engine mutation | Persisted state | Symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- |
| Factor | status | `negotiationRelationshipFactor` | - | - | [[src/farmbench/engine/negotiation.ts#negotiationRelationshipFactor]] | source-verified |
| Score source | open | `getBuyerStanding`, `getReputationScore` | - | reputation | [[src/farmbench/engine/buyer-standing.ts]] | source-verified |
| Concession memory | `make_negotiation_offer` | `submitNegotiationOffer` | score +2, factor recompute | session | [[src/farmbench/engine/negotiation.ts#submitNegotiationOffer]] | source-verified |
| Band | - | `RELATIONSHIP_FACTOR_MIN/MAX` | - | - | [[src/farmbench/engine/negotiation.ts#RELATIONSHIP_FACTOR_MIN]] | source-verified |

## Result

**Fully functional.** Standing comes from persisted reputation and conceded rounds update the session factor (F108-01 resolved). Not runtime-probed.
