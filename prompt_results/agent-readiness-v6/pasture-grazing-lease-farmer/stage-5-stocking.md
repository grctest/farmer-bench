# Stage 5 — Stocking

Verdict: **partially functional**
Evidence: source-verified.

## Question
Do animal-unit conversion, aggregate pasture acres, sustainable density, condition penalty and mortality uplift reach the livestock tick, and is overstocking enforceable and observable rather than caller-labelled?

## Trace

| Element | Value |
|---|---|
| Engine | `src/farmbench/engine/housing-grazing.ts#AU_PER_HEAD_BY_SPECIES` (37), `#stockingDensityAuHa` (138), `#overstockingConditionPenalty` (153), `#overstockingMortalityUplift` (170); `src/farmbench/engine/livestock-tick-helpers.ts#pastureIntake` |
| Intake | `pastureIntake` iterates fields in order, takes `min(available, remaining)` per field, and stops once the herd's demand is met (`livestock-tick-helpers.ts:140-176`) |
| Density | `stockingDensityAuHa` aggregates all grazeable `pastureAcres`, regardless of whether each field actually fed the herd |
| Penalty | overstocking lowers condition and raises mortality in the tick
| Caller labels | none accepted; density is state-derived
| Persisted state | field forage, herd condition
| Ledger/NAV | via condition/mortality
| Invariant | `assertLivestock`
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective **partial**; Observable pass; Settled pass; Repeatable pass.

## Gap (PG-1)
Because intake is sequential and demand-limited, a herd can consume only the first field while density is averaged over every assigned pasture acre, so adding a low-forage field reduces the apparent stocking pressure without adding feed. Fix in [findings-and-fixes.md](findings-and-fixes.md).
