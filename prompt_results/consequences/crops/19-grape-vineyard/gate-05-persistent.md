# Gate 5 — Persistent

**Verdict: Met.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | Day-365 rollover |
| Handler | `advancePhase` (`src/farmbench/engine/clock.ts`) changes time only |
| Engine mutation | None on block state at rollover |
| Persistence proof | Block, training, load, history, disease, injury, harvest/removal marks and structure resale persist; a skipped bearing year is backfilled at the next harvest |
| Year-boundary check | A block keeps bearing after rollover; no counter is reset |
| Exact source symbol | `backfillSkippedYears`, `perennialBlockFactor` |
| Evidence class | source-verified |
