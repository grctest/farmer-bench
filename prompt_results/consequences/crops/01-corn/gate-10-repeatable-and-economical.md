# Gate 10 - Repeatable and economical

A second season must reach a terminal state without harness faults; guard paths must
fail safely; support cost must be separate from viability.

## Complete trace tuple

| Element | Value |
|---|---|
| Public tool/action and schema | Plant a second season, harvest, store, sell |
| Registration/availability predicate | Field free of a standing crop (or terminated) |
| Handler | `applyPlantCompletion`, `applyHarvestCompletion` |
| Engine mutation | New stand over field history; continuous-corn penalty from history |
| Scheduler/Night caller | Agronomy system |
| Persisted state | Field history, soil, seedbank |
| Observation/alert | Rotation/carryover alerts
| Recovery action | Rotation, cover crop, tillage |
| Buyer/disposal gate | As gate 8
| Ledger/NAV settlement | As gate 9
| Exact source symbol | `src/farmbench/engine/yield.ts#consecutiveCornSeasons` (:46-59), `#continuousCornFactorForHistory` (:62-68) |
| Evidence class | source-verified (no runtime)

## Assessment

**Not verifiable without runtime; source support partial.** A second season is reachable once the prior stand is harvested or terminated, and the continuous-corn factor is applied at harvest. But the second-season economics are distorted by the unharvested-year blind spot (C-01/C-04): a skipped harvest year neither carries a marker nor counts toward the corn streak, so "neglect then rotate" is artificially cheap. Support cost (seed, fuel, spray, drying) is separate from the catalog's low-confidence margin.
