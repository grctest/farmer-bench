# Gate 5 — Persistent

Pond condition, residue, stocking years, water stamps, mortality debt, and lot grade survive ticks, phases, and year boundaries.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | No public tool clears condition, residue, history, or debt except paid repair and harvest | `src/farmbench/engine/animal-enterprises.ts#repairFishPond`; `src/farmbench/engine/animal-enterprises.ts#harvestFishPond` |
| Registration/availability predicate | Harvest retains the pond structure; residue retained as a bounded nutrient seam | `src/farmbench/engine/animal-enterprises.ts#harvestFishPond` |
| Handler | Mass-mortality threshold stamps the worst Night on the pond seam for the sale guard | `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight` |
| Engine mutation | Condition wear, residue pounds, oxygen, and disease stamps persist on the pond | `src/farmbench/engine/animal-enterprises.ts#FishPondState` |
| Scheduler/Night caller | `advancePhase` performs no silent reset of ponds, lots, water stamps, or debt | `src/farmbench/engine/systems.ts#createAquacultureSystem` |
| Persisted state | `installedYearIndex`, `stockedYearIndex`, growth days, oxygen, disease, and worst-death stamps | `src/farmbench/engine/animal-enterprises.ts#FishPondState` |
| Observation/alert | Carry-over ponds remain observable with care-due and harvest-ready notices | `src/farmbench/engine/animal-enterprises.ts#fishPondStatus` |
| Recovery action | Carry-over ponds may finish grow-out next season but still respect the season gate | `src/farmbench/engine/animal-enterprises.ts#pondActionInSeason` |
| Buyer/disposal gate | Lot grade persists into sale; no id or grade laundering across rollover | `src/farmbench/engine/animal-enterprises.ts#fishGrade` |
| Ledger/NAV settlement | NAV write-downs, liabilities, and lot values survive snapshots, replay, and rollover | `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Pass
Evidence class: source-verified
