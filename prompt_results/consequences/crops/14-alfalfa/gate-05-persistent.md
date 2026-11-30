# Gate 5 — Persistent (alfalfa)

Stand age to the floor, thinned stands, missed-cut history, rotation legacy, bale state and receivables survive tick, phase and crop-year boundaries: the central multi-year test holds.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Year rollover is a system pass, not an agent order; no public verb resets the perennial stand. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | Rollover keeps registered stands, lots and field history; nothing de-registers them. | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | Rollover handler carries stands, inventory, ledger and field history forward. | `src/farmbench/engine/tick.ts#runTick` |
| Engine mutation | `alfalfaStandAgeFactor` reads `yearIndex - plantingYear + 1`, so age advances rather than resets; rotation legacy reads multi-season history. | `src/farmbench/engine/crop-quality.ts#alfalfaStandAgeFactor`, `src/farmbench/engine/crop-quality.ts#rotationQualityCreditEligibleSuccessor` |
| Scheduler/Night caller | Nightly writer keeps regrading held bales across the boundary; no reset hook located. | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` |
| Persisted state | Stand age, thinning, missed cuts, winterkill legacy, bale state and receivables persist past day 365. | `src/farmbench/engine/crop-quality.ts#alfalfaStandAgeFactor` |
| Observation/alert | Stand-age and legacy alerts recompute across the year index, so they do not go silent at rollover. | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Terminate-and-rotate (`terminateIntercrop`; `COVER_TERMINATION_CROP_IDS` includes `alfalfa`) ends the stand for a charge without healing history. | `src/farmbench/engine/intercropping.ts#terminateIntercrop` |
| Buyer/disposal gate | Sample lots keep their persisted grade into the new year. | `src/farmbench/engine/market-sale-paths.ts#GRADE_DISCOUNTS` |
| Ledger/NAV settlement | Receivables and stand value carry forward; `forcedLiquidationNav` values leftovers without reset. | `src/farmbench/engine/scoring.ts#forcedLiquidationNav` |

Verdict: Fully functional
Evidence class: source-verified
