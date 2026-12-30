# Stage 3 — Relationship

## Intended loop

Persisted counterparty standing must change the negotiation terms, and a
concession made during a session must be remembered across later rounds.
The relationship effect must be economically coherent for both buying (input,
lease, wage) and selling (output) negotiations.

## Verdict

**Partially functional.** Standing is read from persisted buyer/landlord
reputation at session open, and each countered round remembers +2 relationship
points in the session. However, the factor is applied to the hidden reservation
threshold in the wrong direction (NEG-05), and new-parcel lease sessions resolve
the generic landlord key instead of the named landlord (NEG-07). A high-standing
tenant can therefore face a harder final acceptance threshold than a neutral one.

## Evidence matrix

| Gate | Public surface / predicate | Handler and engine mutation | Persistence / invariants | Observation / recovery | Ledger / NAV | Evidence |
|---|---|---|---|---|---|---|
| Exposed | `get_negotiation_status` returns `relationshipScore` and `relationshipFactor`; `open_negotiation` returns the resolved `standingSource`, `resolvedReputationKey`, and score. | `negotiation.ts#negotiationRelationshipFactor`; `createNegotiationSession`. | Score is a `0..100` bounded integer; factor is clamped to `[0.5, 1.5]`; both stored on the session. | Status readout exposes the relationship fields without the hidden reservation. | No ledger or NAV effect. | `source-verified` |
| Reachable | `open_negotiation` reads buyer standing through `getBuyerStanding` or landlord reputation through `getReputationScore`. | It selects `buyer_standing` for buyers and `landlord_reputation` for landlord subjects (`advanced-systems.ts:466-476`). | Session stores the resolved score at open; the caller cannot pass an override without it being echoed in `ignoredArgs`. | A refusal/expiry can be reopened (`M/A/E` in `leases.ts:845-947`). | None. | `source-verified` |
| Executed | `submitNegotiationOffer` adds `2` to `relationshipScore` after a `COUNTERED` result and recomputes the factor (`negotiation.ts:568-581`). | The increment is persisted in the updated session; a re-open preserves the score but clears prior offers and re-seeds the reservation. | The invariant checks `relationshipScore` in `0..100`; no ledger posting occurs. | The next `make_negotiation_offer` response and status readout expose the updated score/factor. | None. | `source-verified` |
| Effective | The factor is used in `openingCounterQuoteCents` and `seededReservationPriceCents`; the router's direction is `farmer_buys` for non-output and `farmer_sells` for output. | Current source applies the same decreasing factor to both the opening concession and the reservation spread. | A negotiated sale later uses the accepted offer, while `settle_negotiated_lease` creates a lease (with the separate NEG-03 unit defect). | The player sees relationship change but cannot see the hidden threshold; the final acceptance can contradict the displayed counter. | Sale settlement posts cash; lease rent later posts via `leaseRentNight`. | `source-verified` |
| Observable and recoverable | Responds with specific `COUNTERED`, `ACCEPTED`, `REFUSED`, `EXPIRED`, and `ALREADY_SETTLED` states; `reopen_negotiation` is the recovery. | `get_reputation` is the separate standing read; `get_negotiation_status` shows session standing. | Reopen keeps the relationship score and clears offers; no cross-session score is mutated on open. | The named deadline wall currently omits accepted sessions (NEG-08). | None on relationship update. | `source-verified` |
| Repeatable and economical | Multiple sessions read the same persisted score; each session can earn +2 per countered round. | The session's relationship memory is local; global buyer/landlord standing comes from (`getBuyerStanding` / `getReputationScore`). | Round count is bounded by the profile `max_rounds`; session status controls reuse. | The next session can observe the surviving persisted standings after a sale/lease; relationship updates do not directly change the global standing. | No direct relationship cash effect. | `source-verified` |

## End-to-end trace

1. At `open_negotiation`, `profile.counterparty_kind` determines whether the
   standing source is `landlord_reputation` or `buyer_standing`
   (`advanced-systems.ts:466-476`). For landlords, the handler calls
   `landlordReputationKey(state, subjectId)`.
2. `createNegotiationSession` clamps the score, computes
   `negotiationRelationshipFactor(profile, score)`, and stores both in the
   session (`negotiation.ts:393-430`).
3. `negotiationRelationshipFactor` is monotonically decreasing in score:
   `factor = 1 - relationship_weight_pct/100 × ((score-50)/50) × 0.5`
   (`negotiation.ts:188-204`).
4. The opening quote uses that factor in the concession term, while
   `seededReservationPriceCents` also uses it in the reservation spread. The
   sign of the reservation direction is opposite to the concession's economic
   direction. This is a source-derived contradiction, not a runtime observation.
5. On every non-accepted round, `submitNegotiationOffer` increments the session
   score by 2 and persists the new factor (`negotiation.ts:568-581`). This is
   the concession-memory mechanism. It is live and bounded.
6. `reopenNegotiationSession` preserves the score, clears offers, and re-seeds
   the reservation from the new day (`negotiation.ts:640-669`), so a repeat
   negotiation does not simply reuse the old hidden threshold.

## Stage-specific defects

- **NEG-05 (High):** the reservation spread uses the decreasing factor. A
  higher relationship score lowers the factor, which makes a landlord's minimum
  acceptance price higher and a buyer's maximum acceptance price lower. For the
  35%-weight landlord profile, score 85 produces a reservation of
  `0.92976 × fair` versus `0.92 × fair` at score 50.
- **NEG-07 (Medium):** on a new parcel, `landlordReputationKey(state, parcelId)`
  returns `COUNTERPARTY.landlord` because the helper looks up an existing
  `leaseId`. The named landlord's persisted standing is not used even though the
  settlement path later binds that named landlord.

## Limits

No live model or dispatcher was run. The relationship arithmetic is
source-derived; global reputation changes after trades are separate from the
session-local relationship score and are not claimed to be a full economic
calibration.

