# Stage 6: Reserves and condition — pasture and grazing-lease farmer

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are historical leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain or model provider was run — runtime behavior is **not re-probed**. Design horizon: 365 days / four phases; no seed, ruleset or opening scenario is claimed as run evidence.

## Verdict
Technical support: **Partially functional** — grazed feed reaches sufficiency/reserves and winter fallback exists, but single-field intake understates multi-field supply.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Sufficiency consumes pasture | `pastureFeedKgPerHead` → `tick.pastureFeedKgByHerd` `livestock-tick.ts:949`, used in `herdSufficiency` `:1142+` | source-verified | pass |
| Reserve coverage | `reserveCoverageDays` `livestock-reserves.ts:272`, `reserveCoverageDaysForHerd` `:286` | source-verified | pass |
| Sequential share allocation | `allocateSequentialShares` `livestock-reserves.ts:526` called `:676` | source-verified | pass |
| Condition drift | `conditionDrift` `livestock-reserves.ts:136` called `livestock.ts:294` | source-verified | pass |
| Winter stored-forage fallback | `winterActive` branch `livestock-tick.ts:983-985` debits stored ration | source-verified | pass |
| No double count | paddock vs field state separate; verified | source-verified | pass |

## Complete trace
- **Tools**: `get_herd_status`, `get_welfare_report`, `get_observation` for condition/reserve reads.
- **Ledger/NAV**: grazing itself posts no feed cash; stored winter feed debits inventory; NAV via `scoreFarmRun`.
