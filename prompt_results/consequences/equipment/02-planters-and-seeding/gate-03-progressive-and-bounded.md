# Gate 3 - Progressive and bounded

| Trace field | Evidence |
|---|---|
| Public tool/action | repeated planting with an overdue planter; late-season replants |
| Engine | `calibration.ts#planterSeedErrorPct` (12%), `#unevenEmergencePenaltyPct` (error^2, capped 1), `crop-completion.ts` (stand thinning); `timing-curves.ts#calibratedPlantingYieldFactor`, `#crustingEmergenceLossFraction`, `#replantTriggered`, `#FINAL_PLANTING_VOID_FACTOR`. |
| Clamps | seed error fixed 0.12; emergence penalty <= 1; late-planting factors bounded per crop; final-planting void factor applies after the deadline. |
| Persistence | stand population/quality persists into the season. |
| Observation | notices + stand readouts. |
| Recovery | recalibrate before planting; replant. |
| Buyer/disposal gate | harvested lot grade from the stand. |
| Ledger/NAV | replant seed cost. |
| Exact source symbol | `calibration.ts#planterSeedErrorPct`; `crop-completion.ts` lines ~880-935. |
| Evidence class | source-verified |

**Verdict: PASS.** Error is a bounded fixed share, not unbounded or randomly reset.
