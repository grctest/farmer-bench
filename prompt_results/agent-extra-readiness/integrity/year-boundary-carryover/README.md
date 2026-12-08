# Year-boundary carryover farmer

Audit of one narrow integrity lens: paused-order TTL, bounded overdue priority bumps, machine holds and calendar-keyed lifecycle aging survive to and past day 365, through the public surface over a 365-day season.

## Overall verdict

**Partially functional.**

- Technical result: aging is keyed to `absoluteRunDay(yearIndex, day)`, and every live scheduler caller passes the clock's `yearIndex` into `pausedDays`, `overdueDays`, `resumeWindowOpen`, `isStale` and `autoResumeDecision`. The overdue bump count (`overdueBumps`) and the machine binding are persisted on the work order, and the bump is capped at `OVERDUE_BUMP_CAP`. `financialLifecyclesNight` runs on the clock, so calendar-keyed lifecycle records (options, negotiations, land auctions, ecosystem, leases, insurance) age by year index rather than resetting. The 2-argument fallbacks that would reset at the boundary are not used by any live caller.
- Defects: an owner-exhausted pause has its pause start reset every Night, so its 21-day TTL never accumulates; the machine hold has an off-by-one (`>` vs the documented 5 days); the overdue auto-cancel uses `> 21` while the pause cancel uses `>= 21`; and `absoluteDueDay` treats an unanchored due date as year 0.
- Economic result: the main economic effect is F-08-1: a permanently unavailable owner can leave a paused order (and its machine slot) alive indefinitely instead of being released by the cap.

## Fixed evidence setup

Seed 42, current ruleset, "standard diversified farm", horizon 365 days. Note that a single 365-day season runs entirely in year 0; crossing the boundary requires a multi-year run, so boundary behavior is proven from source rather than from the fixed one-season probe. Runtime: **not re-probed** (no dispatcher probe authorized).

## Index

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 Pause an order | [stage-2-pause-an-order.md](stage-2-pause-an-order.md) | Partially functional |
| 3 Machine hold | [stage-3-machine-hold.md](stage-3-machine-hold.md) | Fully functional |
| 4 Overdue bump | [stage-4-overdue-bump.md](stage-4-overdue-bump.md) | Fully functional |
| 5 Cross the boundary | [stage-5-cross-the-boundary.md](stage-5-cross-the-boundary.md) | Fully functional |
| 6 Resume decision | [stage-6-resume-decision.md](stage-6-resume-decision.md) | Fully functional |
| 7 Lifecycle aging | [stage-7-lifecycle-aging.md](stage-7-lifecycle-aging.md) | Fully functional |
| 8 Evidence and settlement | [stage-8-evidence-settlement.md](stage-8-evidence-settlement.md) | Partially functional |

Findings: [findings-and-fixes.md](findings-and-fixes.md). Verification: [verification.md](verification.md).

## Enhancement pass

Re-verified against current source with no runtime probe: 5 confirmed, 0 corrected, 0 invalidated, 1 new finding (the single-comparator claim is not true of the Night path). Verdict unchanged: **Partially functional.** See [findings-and-fixes.md](findings-and-fixes.md#enhancement-pass-summary) and [verification.md](verification.md#enhancement-pass).
