# Stage 5: Stocking — pasture and grazing-lease farmer

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are historical leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain or model provider was run — runtime behavior is **not re-probed**. Design horizon: 365 days / four phases; no seed, ruleset or opening scenario is claimed as run evidence.

## Verdict
Technical support: **Partially functional** — overstocking is enforced and observable, but intake reads only the first field while density sums all.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| AU conversion | `AU_PER_HEAD_BY_SPECIES` `housing-grazing.ts:39`; `stockingDensityAuHa` `:98`, called `livestock-tick.ts:958` | source-verified | pass |
| Sustainable density penalty | `overstockingConditionPenalty` `housing-grazing.ts:113` used `livestock-tick.ts:970` | source-verified | pass |
| Mortality uplift | `overstockingMortalityUplift` `housing-grazing.ts:130` used `livestock-tick.ts:974` | source-verified | pass |
| Aggregate pasture acres | `livestock-tick.ts:950-953` sums all `field.pastureAcres` | source-verified | pass |
| Intake uses first field only | `pastureIntake` `livestock-tick-helpers.ts:139-142` `findIndex` first eligible field | source-verified | **gap (F1)** |
| Tiered rent scale | `lease_pasture` clamps rates `registry/leases.ts:964-971` | source-verified | pass |

## Complete trace
- **Tick**: intake debits one field; density uses all fields; penalty/mortality feed `herdSufficiency` (`livestock-tick.ts:1142+`).
- **Invariants**: `assertStateInvariants` `state/invariants.ts`.
