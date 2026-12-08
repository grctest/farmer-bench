# Stages 2, 3 and 4 — Relations/lease assignment; standing credential; negotiation profile and rounds

## Verdict
- Stage 2: **Partially functional**.
- Stage 3: **Fully functional** at the source level.
- Stage 4: **Fully functional** at the source level.

## Evidence matrix
| Stage | Public tool / schema | Registration / availability | Handler | Engine mutation | Night / scheduler | Persisted state | Observation / alert | Ledger / NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 2 | negotiation | `neg-landlord-standard` catalog profile | negotiation handler | offer rounds | phase | offers | rounds/expiry | rent | `catalog/data/negotiation/profiles.json:35` | source-verified |
| 2 | rent multiplier from standing | `leaseRentMultiplier` | lease-engine | multiplier 0.95..1.05 | renewal | landlord score | terms readout | rent/NAV | `lease-engine.ts:686` | source-verified |
| 2 | renewal terms | `leaseRenewalTerms` (hostile refusal at score < 15) | lease-engine | accept/refuse | renewal | score | refusal | rent | `lease-engine.ts:696-715` | source-verified |
| 3 | standing | `getReputationScore(state, COUNTERPARTY.landlord)` | reputation | bounded 0..100 | adjustReputation | counterparty record | band | terms | `reputation.ts:158` | source-verified |
| 3 | key read by handler | `landlordReputationKey` | reputation/leases | none | — | lease landlordId | reputation read | NAV | `reputation.ts:173` | source-verified |
| 4 | profile params | max_rounds 5, concession 1%/1%, relationship weight 35%, reservation spread 8%, expiry 14 days | negotiation | rounds/concessions | phase clock | offer state | expiry | rent | `profiles.json:38-43` | source-verified |

## Trace
The landlord negotiation profile is exactly as the prompt describes: `max_rounds: 5`,
`initial_concession_pct: 1`, `per_round_concession_pct: 1`, `relationship_weight_pct: 35`,
`reservation_spread_pct: 8`, `expiry_days: 14` (`profiles.json:35-48`). Landlord standing is a
bounded reputation score; `leaseRentMultiplier` and renewal terms read it, and a hostile landlord
(score < 15) refuses renewal (`lease-engine.ts:686-715`). Round/expiry state is driven by the
negotiation handler and advances on the clock.

## Limits
- Whether standing *measurably* moves terms within a published band was verified through the
  multiplier functions, but the exact bounds were not re-derived end to end. Partial.
- The prompt says `negotiationToolEntries` "exposes the negotiation path"; the symbol exists in
  `advanced-systems.ts`, but I did not enumerate its individual tool schemas.

## Enhancement pass note
`leaseRentMultiplier` is `1.05 - score/1000` (`lease-engine.ts:686-690`), i.e. 0.95 at score 100 and
1.05 at score 0, not the 0.9..1.1 previously written. The renewal helper is `leaseRenewalTerms`
(`:696-715`), not `renewalTermsForLandlord`. Both corrections are source-verified.
