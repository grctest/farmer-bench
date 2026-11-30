# Gate 2 — Immediate and stateful

The first material effect changes persisted field water/soil moisture, crop, livestock water, pivot/well/pump/structure condition or liability.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Irrigation run applies metered volume to the field | `src/farmbench/engine/water-rights.ts#irrigationVolumeLitres` |
| Registration/availability | Parcel support and window advice gate the run | `src/farmbench/engine/water-rights.ts#parcelSupportsIrrigation` |
| Handler | Energy use and cost derived from applied volume | `src/farmbench/engine/water-rights.ts#irrigationEnergyCostCents` |
| Engine mutation | Burst applied to field with repair cost/debit | `src/farmbench/engine/water-rights.ts#applyBurstToField` |
| Scheduler/Night caller | Variable-rate settlement writes persisted water | `src/farmbench/engine/variable-irrigation.ts#settleVariableIrrigation` |
| Persisted state | Well capacity and flow bound the run | `src/farmbench/engine/water-rights.ts#wellCapacityMm` |
| Observation/alert | Water-system status discloses supply/freeze state | `src/farmbench/engine/water-operations.ts#waterSystemStatus` |
| Recovery | Burst cleared from field after paid repair | `src/farmbench/engine/water-rights.ts#clearBurstFromField` |
| Buyer/disposal | Stock-water check gates livestock-facing supply | `src/farmbench/engine/water-operations.ts#checkStockWater` |
| Ledger/NAV settlement | Energy, repair and fine postings settle once | `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Pass
Evidence class: source-verified
