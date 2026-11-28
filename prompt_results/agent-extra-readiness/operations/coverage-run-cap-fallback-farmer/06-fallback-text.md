# 06 — Fallback text

## Question
Does `WORK_ORDER_MASK_FALLBACK_NOTE` state the permille deterministically, independent of resolution?

## Documented intent
`lat.md/scheduler.md:27`: stable fallback note via a caller sink, no global I/O.

## Source-verified trace
`src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_MASK_FALLBACK_NOTE:768-769` is fixed text: `'[work-orders] mask cap exceeded; falling back to permille bands'` — no `cellM`/resolution term. `#noteMaskFallback:781` appends a bounded reason (`N runs over cap` / `N cells over cap` / mask-disagreement). `permilleBandsForProgress` uses `COVERAGE_GRID_COLS = 100` (`:1061`), so the fallback is a per-mille band encoding independent of the true cell grid.

## Verdict
**WORKS** — the note is resolution-independent and permille-based. **Low gap:** it is free text with no structured `capTrigger`/counts, so an agent cannot reliably distinguish run-cap from cell-cap fallback programmatically.

## Fix
Add `capTrigger`, `runs`, `cells` fields to the emitted `WORK_ORDER_MASK_FALLBACK` effect data.

**Evidence:** source-verified (`work-orders.ts#WORK_ORDER_MASK_FALLBACK_NOTE:768-769`, `#noteMaskFallback:781`, `COVERAGE_GRID_COLS:1061`).
