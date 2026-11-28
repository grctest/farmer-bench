# 7. Invariants — sorted, non-overlapping runs

**Verdict: PASS (source-verified).**

## Contract / docs

`lat.md/scheduler.md#Coverage encoding and zone commits` — `assertCoverageInvariants` checks runs are sorted and non-overlapping on both permille and cell-mask paths.

## Evidence

- **source-verified** — `src/farmbench/engine/scheduler/work-orders.ts#assertCoverageInvariants:1143-1192` validates integer coordinates, positive rectangles, `c1 <= MAX_COVERAGE_COLS`, lexicographic ordering (`r0`, then `c0`) and same-row non-overlap (`run.c0 >= prevC1`).
- **source-verified** — `prevR1` is tracked but discarded with `void prevR1` (1187), and `r1` has no explicit bound (SR-05, Low); current producers keep it in range.

## What works

Sorted, non-overlapping runs are rejected loudly on both paths; `doneAcres`/`progressPct` consistency is also checked.

## What is broken / missing

A dead `prevR1` row-overlap guard (SR-05): multi-row merged runs are not checked for row-span overlap or an `r1` bound.

## Fix

Remove the dead guard or implement the intended multi-row overlap check, and bound `r1` consistently with `c1`.
