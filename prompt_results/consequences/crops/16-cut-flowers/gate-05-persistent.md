# Gate 5 — Persistent

**Verdict: Met, with one year-boundary defect.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | `end_day`/phase rollover; Night storage decay |
| Handler | `advancePhase` (`src/farmbench/engine/clock.ts`), `advanceFieldCrop` (`src/farmbench/engine/crop-completion.ts`), `flowerCutCycleForYear` (`src/farmbench/engine/phenology.ts`), `advanceStoredCropQuality` (`src/farmbench/engine/crop-quality.ts`) |
| Engine mutation | Clock year increments; flower cut allowance is normalised to the new year at day-365 night; stored flower quality continues decaying by ordinal |
| Persistence proof | Cut counter is persisted on the stand (`flowerCutting`), cull grade and vase life on the lot (`storageQuality.flowerQuality`, `grade`), demand settlements in `extendedSystems.flowerDemand.settlements`, cooler stamps on `storageStructureId`/`holdingTempC`. None is cleared by the clock rollover. |
| Year-boundary defect | `advanceFieldCrop` expires a stand only when `stand.valuation?.kind === 'perennial'`; a `cut_flowers` stand (`stand_life_years: 1`) that was not final-cut survives, and `flowerCutCycleForYear` resets `cutsThisYear` to 0 for the new year (CF-01) |
| Exact source symbol | `advanceFieldCrop`, `flowerCutCycleForYear` |
| Evidence class | source-verified |

No silent reset of cull grade, settlements or decay history was found. The cut counter reset is deliberate for replay but is not paired with an annual stand expiry, so a one-year stand can be cut in a second year.
