# Verification - reputation-as-collateral farmer

## Recorded inputs

Seed `114`, ruleset `realism_v1`, opening `standard`, horizon 365 days, individual livestock detail. No dispatcher run, provider, `bun test` or check chain: runtime is **not re-probed**.

## Symbols confirmed in current source

| Symbol | Location |
|---|---|
| `reputationPriceMultiplier` / `reputationTermsMultiplier` / `reputationServiceFeeMultiplier` | `src/farmbench/engine/reputation.ts:103,109,119` |
| `counterpartyReputationMultipliers` | `src/farmbench/engine/reputation.ts:180` |
| `REPUTATION_TRUSTED_MIN_SCORE` | `src/farmbench/engine/reputation.ts:90` |
| `recordDefaultReputation` | `src/farmbench/engine/reputation.ts:262` |
| `regulatorStandingView` | `src/farmbench/engine/reputation.ts:492`; published at `src/farmbench/engine/observe-views.ts:6034` |
| `regulatorComplianceFactor` / `buyerStandingBlock` | `src/farmbench/engine/buyer-standing.ts:118,222` |
| Elevator terms | `src/farmbench/engine/elevator.ts:1316`; `src/farmbench/engine/market-sale-paths.ts:631` |
| Consultation fee gate | `src/farmbench/engine/consultation.ts:463-471`; readouts `:1653,1665,1679` |

## What the source establishes

- Scores and multipliers are state-derived and bounded; standing reaches elevator terms, several service fees and sale blocks.
- Only the vet fee is scaled by standing among specialists, and a band blacklist has no appeal.

## What the source cannot establish

- Whether a standing-focused season outperforms a production-focused one on a fixed seed.
- The size of the standing premium realised in a full year.
