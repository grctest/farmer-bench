# 07 — Invariant check

## Question
Does `assertCoverageInvariants` hold after each zone commit?

## Documented intent
`lat.md/scheduler.md:27`: `assertCoverageInvariants` checks runs sorted/non-overlapping and acres-exact progress.

## Source-verified trace
`src/farmbench/engine/scheduler/work-orders.ts#assertCoverageInvariants:1143-1184` checks `doneAcres ∈ [0, acres]`, `progressPct = doneAcres/acres*100`, integer non-empty runs and lexicographic non-overlap (bounded by `MAX_COVERAGE_COLS`). It is called inside `advanceWorkOrder` at `:966` and `:1056`. **Now fixed:** `src/farmbench/engine/state/invariants.ts:154-163` now calls `assertCoverageInvariants` for every order with coverage on each `assertStateInvariants`, and `src/farmbench/engine/tick.ts#runTick:102-104` invokes `assertStateInvariants` at the end of every tick. Since zone commits occur inside the scheduler tick, coverage invariants are checked after each tick that contains commits — the stale "no assertion after commit" finding is resolved at the tick level.

## Verdict
**WORKS (source-verified).** The literal per-commit call site still does not exist (`scheduler/index.ts:974-1013` has no direct assertion), but the invariant is enforced on the same tick through the global check.

## Fix
Optional: add an explicit `assertCoverageInvariants(committed)` in the commit loop for locality; otherwise document the tick-level guarantee.

**Evidence:** source-verified (`work-orders.ts#assertCoverageInvariants:1143-1184`, `invariants.ts:154-163`, `tick.ts#runTick:102-104`).
