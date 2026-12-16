# Gate 3 - Progressive and bounded

| Trace field | Evidence |
|---|---|
| Public tool/action | over/under-water, miss winterisation, run in drought |
| Engine | `water-rights.ts#wellCapacityMm` (drought discount 25%), `#droughtSeverityForState`, `#irrigationStageWeight` (0.5-1.5), `#pivotUniformityFactor` (floor 0.5), `#rootFrostExposure`-style caps in crop modules; `waterFreezeFraction`; `sensor-irrigation.ts#SENSOR_DRIFT_ACCRUAL_PER_DAY`. |
| Clamps | depth clamped to available water/rights; saturation and wilting point bounds; drift bounded. |
| Persistence | moisture, right usage, burst, drift persist. |
| Observation | water budget view, drift alerts. |
| Recovery | recalibrate, repair, winterise. |
| Buyer/disposal gate | drought outlet block. |
| Ledger/NAV | energy cost and crop loss. |
| Exact source symbol | `water-rights.ts#wellCapacityMm` |
| Evidence class | source-verified |

**Verdict: PASS.**
