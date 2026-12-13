# Gate 5 — Persistent

**Verdict: Met, with one year-boundary defect.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | Day-365 rollover; Night storage decay |
| Handler | `advancePhase` (`src/farmbench/engine/clock.ts`), `advanceFieldCrop` (`src/farmbench/engine/crop-completion.ts`), `flowerCutCycleForYear` (`src/farmbench/engine/phenology.ts`), `advanceStoredCropQuality` |
| Engine mutation | Flower cycle normalised to the new year at day-365 night; stored quality decays by absolute ordinal |
| Persistence proof | Cut counter, cull grade, vase life, settlements and cooler stamps are field/lot/extended-system state and are not cleared by the clock |
| Year-boundary defect | Stand expiry is gated on `stand.valuation?.kind === 'perennial'`; `sunflower_flowers` is a one-year annual and persists with `cutsThisYear` reset to 0 (OS-01) |
| Exact source symbol | `advanceFieldCrop`, `flowerCutCycleForYear` |
| Evidence class | source-verified |

No silent reset of cull grade, demand history or decay was found; the cut-counter reset without annual expiry is the defect.
