# Availability, no-shows and reliability — flower cutting crew

**Verdict: Partially functional — generic reliability systems are live but not bound to a flower cut with hours (F-01).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| Availability | `workerAvailable` (`labor.ts`) | reads real worker state | source-verified |
| No-show | `noShowProbFor`, `reliabilityScoreFor` (`task-assignments.ts`) | live caller in task assignment | source-verified |
| Consequence | blocked order queues with activation path | generic work-order path live | source-verified |
| Discovery | observation lists available hands | pre-commit availability disclosed | source-verified |
| Cut binding | no per-cut hours to make reliability matter (F-01) | a no-show cannot change a zero-hour cut | source-verified |

## Trace

No-shows and reliability change generic work, but without a flower-specific quantified cut there is no per-cut availability decision to make. F-01 gates this stage.

## How to fix

Bind availability/no-show to the booked per-cut hours from F-01 so a no-show defers or reduces the cut.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `F-01`. No runtime provider or full suite was run.
