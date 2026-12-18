# Stage 3 — Standing as the gating credential, and reputation

Persona/seed: food-bank donor, `farmbench-audit-foodbank-01`, `standard`, default opening farm, 365-day/4-phase horizon. Method: source-only; no runtime probe.

## Requirement

`COUNTERPARTY` and `get_reputation` expose the relevant neighbour/food-bank key; `adjustNeighbourStanding` moves standing through a bounded persisted delta; repeated donations measurably raise standing within a published band; no caller injects standing arbitrarily; changes are observable and persist across ticks.

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass (structure) | source-verified |
| Effective | Pass | source-verified |
| Observable and recoverable | Pass | source-verified |
| Settled and durable | Pass (structure) | source-verified |
| Repeatable and economical | Pass (structure) | source-verified |

## End-to-end trace

- **Public tool/action and schema.** `get_reputation` accepts `counterpartyId`/`counterparty_id`/`id`; passing `neighbour:neighbour-foodbank` resolves the dynamic neighbour key (`tools/registry/community.ts:437-465`). `get_community` publishes `standing`, `pricedStanding`, `donatedPoints`, `band`.
- **Registration and availability predicate.** `get_reputation` order 83, `get_community` order 84, both phase `'*'`, no availability predicate.
- **Handler.** `get_reputation` resolves `neighbour:` prefix → `findNeighbour` → `getCounterpartyReputation`, sets `score: neighbour.standing`, `termsMultiplier: communityTermsMultiplier`, `counterpartyKind: counterpartyKindForNeighbour(neighbour)`.
- **Engine mutation.** `adjustNeighbourStanding` (`engine/community.ts:550-573`) applies `Math.round(delta)` then `clampStanding` to 0..100; `mirrorNeighbourStanding` (`tools/registry/community.ts:162-174`) writes neighbour standing **and** `recordCommunityReputation(state,'neighbour:'+id,...)` together. `commitDonation` grants +8 (product) or `min(12, 2+round(amount/25_000))` (cash), bounded by remaining 100−points.
- **Scheduler/Night caller.** None for standing writes; donations only through `donate`.
- **Persisted state and invariants.** `NeighbourState.standing` integer 0..100 enforced by `assertCommunity` (`invariants-community.ts:47-49`); `donationStandingPoints` 0..100 enforced by `assertFoodBankIntake` (125–135); reputation record bounded by `assertReputation` (200–232).
- **Observation/alert.** `get_community`/`get_reputation` reflect the gain immediately; `communityStandingBand` buckets ally≥85, friendly≥65, neutral≥35, strained≥15, else hostile (`community.ts:133-140`).
- **Ledger/NAV settlement.** `scoring.ts:629-653` subtracts donated points from priced standing, so a gift books no NAV credit; complaint losses still price.
- **Exact source symbols.** `engine/reputation.ts#COUNTERPARTY`, `#recordCommunityReputation`, `#adjustReputation`, `#reputationReport`; `engine/community.ts#adjustNeighbourStanding`, `#communityStandingBand`, `#communityTermsMultiplier`, `#pricedStandingPoints`, `#communityReport`; `tools/registry/community.ts#mirrorNeighbourStanding`, `#commitDonation`, `#get_reputation`.

## Evidence matrix

| Claim | Class | Source | Result |
|---|---|---|---|
| `get_reputation` exposes `neighbour:neighbour-foodbank` key | source-verified | `get_reputation` prefix branch 438–465; dynamic writer `recordCommunityReputation` 444–458 | Confirmed (note: `COUNTERPARTY` has no literal food-bank key — dynamic key is the authority) |
| Standing moved through bounded persisted delta | source-verified | `#adjustNeighbourStanding` 550–573; `clampStanding` | Confirmed |
| Repeated donations raise standing within band | source-verified | `#commitDonation` `Math.min(gain, 100-points)`; band at 133–140 | Confirmed |
| No arbitrary standing injection | source-verified | delta from fixed gain and bounded reputation writer; caller keys ignored | Confirmed |
| Changes observable and persist across ticks | source-verified | `get_community`/`get_reputation` reads; Night reset preserves `donationStandingPoints` (`community.ts:338`) | Confirmed |

## Findings

None in this stage. `FB-A1` from the prior packet (no downstream price effect for donation standing) is now documented through `pricedStanding`/`donatedPoints` and the `get_community` description; no consumer is claimed.

## Verdict

**Fully functional** at source level. Runtime not re-probed.
