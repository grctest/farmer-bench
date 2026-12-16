# Stage 6 - Breeding and lifecycle timing: too early, too late

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `manage_poultry` (`src/farmbench/tools/registry/poultry.ts#poultryToolEntries`) | source-verified | pass |
| Reachable | `src/farmbench/engine/poultry.ts#registerPoultryCycle` opts a layer herd in; `setIncubatorEggs` books eggs | source-verified | pass |
| Executed | `INCUBATION_DAYS = 21`, `PULLET_REARING_DAYS = 126`, `BROILER_GROWOUT_DAYS = 63`, `MOLT_RECOVERY_DAYS = 45`; `advanceHatcheryNight` consults the incubation ordinal before hatching | source-verified | pass |
| Effective | `placeChicks` is capacity-checked by `src/farmbench/engine/housing.ts#checkHousingCapacity`; `advanceLayerProgramNight` moves pullets to lay | source-verified | pass |
| Observable | `src/farmbench/engine/poultry.ts#poultryNextActions` merges into observation alerts and `poultryFlockObservation` publishes molt state | source-verified | pass |
| Settled | Batch egg cost 120c/egg, forced molt 2,500c | source-verified | pass |
| Repeatable | Terminal batches compact so lifetime batches cannot lock the incubator | source-verified | pass |

**Trace.** `manage_poultry incubate` -> `setIncubatorEggs` -> Night `advanceHatcheryNight` (21 d) -> `placeChicks` -> `advanceLayerProgramNight` -> `layerProductionFactor` (photoperiod 8 h minimum, 14 h stimulatory; molt multiplier). Growth curves: layer market 2.0 kg at 126 d (`src/farmbench/engine/livestock-growth.ts#SPECIES_GROWTH_CURVES`), while `src/farmbench/engine/calibrated-livestock.ts#SPECIES_LIFECYCLE_BASELINES.layer` uses a separate 540-day productive horizon. `survivorsAfterDays` is a re-export with no live settlement caller.

**Verdict.** Pass at source for the hatchery seam. Whether the whole incubate-to-lay path fits one 365-day horizon for a mid-year start is arithmetic only and was not re-probed.
