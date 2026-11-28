# Stage 5 — Cross the boundary

Does a bounded multi-day sleep past day 365 keep TTL, holds and due dates keyed to run days?

**What works (`source-verified`).** All carryover comparators route through `src/farmbench/core/calendar.ts#absoluteRunDay` (`:94`) when given `clock.yearIndex`: `pausedDays` (`:272-276`), `overdueDays` (`:414-416`), `resumeWindowOpen` (`:445-447`). The Night path re-anchors `dueYearIndex` in `scheduler/index.ts` (live callers at `:1445,1526`), so crossing the boundary does not reset aging.

**What is broken/missing.** Legacy nullable year indices bypass the absolute-day path (F3); the agent has no observation of pre/post-boundary values to diff (F1). No `runtime-probed` result is claimed — `bun` is unavailable here (Node 26 only).

**Fix.** F1/F3 in `findings-and-fixes.md`; then re-run a fixed-seed `--seed 1` bounded-sleep probe with `bun` available.
