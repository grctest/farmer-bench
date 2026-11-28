# Stage 2 — Deadstock clock

`deadStockDeadlineHours` produces a live, enforceable 24–72 hour deadline consumed by both the disposal gate and the nightly compounding check.

**Verified `[SV]`.** `engine/waste-system.ts:238-249` maps condition severity 0..1 to `DEAD_STOCK_DEADLINE_MIN_HOURS`..`MAX_HOURS` and rejects out-of-range severity. `deadStockCompliance` (`:252-260`) compares elapsed hours against that deadline. Live callers: `disposalClock` at `engine/livestock-husbandry.ts:1380` (returns `DISPOSAL_LATE` with `LATE_DISPOSAL_FINE_CENTS`), `staleDisposalClock` at `:1448-1449` (returns `daysLate`), and the published constant `DISPOSAL_COMPOUND_DEADLINE_DAYS` at `:1415`. The observation slice republishes the deadline (`observe-views.ts:905`).

**Scope note `[SV]`.** `advanceDisposalCompounding` (`livestock-husbandry.ts:1490-1500`) only runs under `realism_v1` or when `enableDisposalCompounding` is set; standard runs rely on the flat late-disposal fine, which is still real cash.

**Fix.** None for the clock itself; document the standard-vs-realism difference in the disposal observation row.
