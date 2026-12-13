# Gate 5 — Persistent

**Verdict: Met.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | Day-365 rollover; block removal |
| Handler | `advancePhase` (`src/farmbench/engine/clock.ts`) only moves time; `establishBlock`/`removeBlock` are the only block writers |
| Engine mutation | Block, structure condition/resale wear, yield history, harvest/removal year marks and field history persist across years |
| Persistence proof | `perennialBlock` is field state and is not cleared by the clock; `lastPerennialHarvestYearIndex` survives block removal (field-level guard); history is trimmed to four seasons but not reset |
| Year-boundary check | A bearing block keeps bearing; a skipped year is backfilled as a `skipped` marker at the next harvest so the gap is not read as a phantom average |
| Exact source symbol | `backfillSkippedYears`, `removeBlock` |
| Evidence class | source-verified |

No silent reset of bearing age, history, disease or structure value was found at rollover.
