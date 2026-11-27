# Stage 10 — Byproducts and manure (broiler)

Intent: 0.03 kg/head/day manure via tick, distinct from bedding, persists across phase boundary.

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| 0.03 kg/head/day | source-verified | `animals.json broiler.daily_manure_kg_per_head=0.03`; `calibrated-livestock.ts:68` same. |
| Tick accumulation | source-verified | `advanceHerdForTick:663` updates manure; nutrient accounting in `nutrient-herd-detail` consumers. |
| Distinct from bedding | source-verified | bedding is care-ledger state; manure is a quantity flow. |
| Cross-phase persistence | not re-probed | no dispatcher run. |

## Fix / regression
Add seeded tick assertion of `head × 0.03` per day and `endPhase` persistence; stale bedding must not convert to saleable manure.
