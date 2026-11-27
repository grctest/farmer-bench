# Year-boundary carryover farmer — audit index

**Lens:** paused-order TTL, bounded overdue priority bumps, machine holds and calendar-keyed lifecycle aging survive to and past day 365.
**Persona:** an AI agent running a fixed-seed (`--seed 1`) season; near day 365 it leaves a work order paused, holds a machine, lets lifecycle ages partly elapse, then uses a bounded multi-day sleep to cross the boundary and diffs persisted work-order/lifecycle state.
**Evidence policy:** all claims **source-verified** from current `src/` and cited docs/tests. No runtime probe was executed — `bun` is unavailable in the audit shell; no `--seed 1` dispatcher run or `bun test` invocation is claimed.

## Documents (one per stage)

| Stage | File | Verdict |
|---|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) | Works — constants and keys identified |
| 2. Pause an order | [02-pause-an-order.md](02-pause-an-order.md) | Works — TTL keyed to absolute run day |
| 3. Machine hold | [03-machine-hold.md](03-machine-hold.md) | Works — `MACHINE_HOLD_DAYS` survives boundary |
| 4. Overdue bump | [04-overdue-bump.md](04-overdue-bump.md) | Works — `OVERDUE_BUMP_CAP` enforced nightly |
| 5. Cross the boundary | [05-cross-the-boundary.md](05-cross-the-boundary.md) | Works — sleep bounded, clock monotonic |
| 6. Resume decision | [06-resume-decision.md](06-resume-decision.md) | Works — scheduler tools pass absolute day |
| 7. Lens 7 lifecycle aging | [07-lifecycle-aging.md](07-lifecycle-aging.md) | Works — calendar-keyed expiry compares year+day |
| 8. Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Works in source; observability gap |

**Ranked findings:** [findings-and-fixes.md](findings-and-fixes.md).

## Design docs consulted (non-test `lat.md` only)

`lat.md/scheduler.md#Carry-over and resume`, `lat.md/finance-night.md#Lifecycle and household` and `#Transfers and compliance`, `lat.md/core-primitives.md#Calendar`, plus root `README.md` and the remaining non-test design docs. `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**` not read.

## Headline conclusion

The suspected "TTL keyed to crop-year day resets at the boundary, so caps are not honored" seam is **not** present. `pausedDays`, `overdueDays`, `resumeWindowOpen` and `isStale` all accept an optional `currentYearIndex` and switch to `absoluteRunDay`; both live caller families (scheduler tools and the Night scheduler) pass `clock.yearIndex`. `autoResumeDecision` is **not** orphaned — it has three scheduler-tool callers plus the Night auto-resume plan. The real gap is agent visibility: `buildObservation` surfaces no remaining paused TTL, hold days, bump budget or lifecycle age, so the persona cannot diff carryover state through the public tool surface.
