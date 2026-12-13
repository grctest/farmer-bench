# Gate 5 — Persistent

**Verdict: Met.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | Day-365 rollover; second-season harvest |
| Handler | `advancePhase` (`src/farmbench/engine/clock.ts`) changes time only |
| Engine mutation | None to block state at rollover |
| Persistence proof | Block, load, history, disease, injury, year marks, structure resale and the provisional constant id on lots persist; skipped bearing years are backfilled at the next harvest |
| Year-boundary check | A second season bears again; no counter reset; the provisional id is carried to the sale |
| Exact source symbol | `backfillSkippedYears`, `sellPerennialFruitLot` |
| Evidence class | source-verified |
