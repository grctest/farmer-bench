# Year-boundary carryover farmer — agent-readiness audit

Lens: paused-order TTL, bounded overdue priority bumps, machine holds and calendar-keyed lifecycle aging survive to and past day 365. Persona: an AI agent that pauses an order, holds a machine, lets an order go overdue and sleeps across the boundary.

**Verdict: READY-WITH-GAPS.** Every live pause/overdue/hold comparison now goes through `absoluteRunDay(yearIndex, day)` with the clock's year index, and lifecycle expiry compares `(yearIndex, day)` pairs, so records age continuously across day 365. The gap is the legacy fallback in `pausedDays` for restored orders without `pausedYearIndex`, plus an end-date semantics mismatch between two expiry conventions.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | TTL 21, bump cap 7, hold 5, overdue cancel 21. |
| 2 | Pause an order | [02-pause-an-order.md](02-pause-an-order.md) | `pauseWorkOrder` stamps day and year index. |
| 3 | Machine hold | [03-machine-hold.md](03-machine-hold.md) | `isStale` uses absolute days; live at Night. |
| 4 | Overdue bump | [04-overdue-bump.md](04-overdue-bump.md) | Persisted `overdueBumps` counter stops at 7. |
| 5 | Cross the boundary | [05-cross-the-boundary.md](05-cross-the-boundary.md) | Multi-day sleep advances phases normally. |
| 6 | Resume decision | [06-resume-decision.md](06-resume-decision.md) | Tool and Night callers pass `currentYearIndex`. |
| 7 | Lifecycle aging | [07-lifecycle-aging.md](07-lifecycle-aging.md) | `financialLifecyclesNight` compares year/day pairs. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | No committed cross-boundary probe; Bun absent. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact; **runtime-probed** = executed here (none: no Bun runtime is installed); **historical** = CHANGELOG/lat.md past change.
