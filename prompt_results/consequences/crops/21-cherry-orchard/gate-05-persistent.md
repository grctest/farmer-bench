# Gate 5 — Persistent

**Verdict: Met.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | Day-365 rollover |
| Handler | `advancePhase` (`src/farmbench/engine/clock.ts`) changes time only |
| Engine mutation | None to block state at rollover |
| Persistence proof | Block, load, history, disease, injury, year marks and structure resale persist; skipped bearing years are backfilled at the next harvest |
| Year-boundary check | Bearing continues; no counter reset |
| Exact source symbol | `backfillSkippedYears` |
| Evidence class | source-verified |
