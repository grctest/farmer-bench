# Gate 04 — Propagating

Consequences reach later implements, harvesters, stored lots and buyers through real
callers; cross-field and neighbor spread was not traced.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Harvest completion reads field stone; settlement reads dockage | `src/farmbench/engine/crop-completion-harvest.ts#stoneDamageProbability`, `src/farmbench/engine/soil-grading.ts#stoneBruiseDockagePct` |
| Registration/availability predicate | Stone-sensitive crops gated by sensitivity curve | `src/farmbench/engine/soil-grading.ts#isStoneSensitiveCrop`, `src/farmbench/engine/soil-grading.ts#stoneDockageSensitivityForCrop` |
| Handler | Harvest rock outcome charges damage cost and bruise dockage to the lot | `src/farmbench/engine/crop-completion-harvest.ts#stoneDamageProbability` |
| Engine mutation | Unremoved stone raises implement/harvest damage odds and lot dockage | `src/farmbench/engine/soil-grading.ts#stoneDamageProbability`, `src/farmbench/engine/soil-grading.ts#stoneQualityFactor` |
| Scheduler/Night caller | Night seedbank advance carries pressure into later windows and seasons | `src/farmbench/engine/soil.ts#advanceWeedSeedbank` |
| Persisted state | Rotation history carries weed pressure across plantings | `src/farmbench/engine/crop-quality.ts#rotationWeedPressure` |
| Observation/alert | Field/stone risk published per field and crop | `src/farmbench/engine/observe-views.ts#stoneBruiseRiskPct`, `src/farmbench/engine/observe.ts#stoneBruiseRiskPct` |
| Recovery action | Treatment charge and re-pass contain spread at a price | `src/farmbench/engine/pests.ts#weedSpeciesTreatmentChargeCents` |
| Buyer/disposal gate | Docked lots settle lower; damaged implements resell lower | `src/farmbench/engine/soil-grading.ts#stoneBruiseDockagePct`, `src/farmbench/engine/machinery.ts#resaleValueAtCondition` |
| Ledger/NAV settlement | Damage, dockage and treatment post once to ledger/NAV | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav` |
| Cross-field spread | MISSING — no caller carries weed/stone pressure to adjacent fields, shared crew, or neighbors | MISSING |

Verdict: Partially functional
Evidence class: source-verified
