# Stage 3 — Bounded coarsening

Question: does `decideLOD` only step `1 → 5 → 10`, never beyond the ladder, and always mark a degraded decision?

## What works

- **source-verified** `lod.ts#decideLOD` (:91-125) walks the fixed ladder `[1, 5, 10]` from the requested index, returns the first `cellM` whose estimate fits `maxGridMB` (or the last, 10 m), and sets `degraded = cellM !== requestedCellM` with a non-null warning string when degraded.
- **source-verified** it is downgrade-only: `startIdx = ladder.indexOf(requestedCellM)` and the loop only increments, so it can never refine a caller's request.
- **source-verified** `enforceLOD` (:77-88) throws if a degraded decision somehow has no warning, so "always warned" is enforced, not assumed.
- **source-verified** live caller: `grid-tick.ts:694-698` (strict mode uses `enforceLOD`, default uses `decideLOD`).

## Gaps

- At 10 m, a still-over-budget decision is accepted with a warning (documented), so the cap is soft at the end of the ladder.
- `requestedCellM` is the run's `cellM` (1 by default), so in practice the ladder starts at 1.

## Fix

- None required; the soft cap is documented. Optionally refuse allocation past a hard cap.
