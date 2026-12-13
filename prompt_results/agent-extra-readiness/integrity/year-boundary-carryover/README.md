# Year-boundary carryover farmer audit

Agentic-readiness audit of FarmBench through one lens: **paused-order TTL, bounded overdue priority bumps, machine holds and calendar-keyed lifecycle aging survive to and past day 365**. Source-only audit of the current `realism_v1` tree; fixed setup seed 1, 365-day horizon. Runtime was **not re-probed** (no dispatcher probe, no test suite, no model provider) per the overnight re-run rules; findings cite file/symbol pairs with live-caller chains.

## Overall verdict

**Functional.** Carryover aging is keyed to absolute run days (`absoluteRunDay` = `yearIndex * 365 + day - 1`, `calendar.ts:94-102`), the Night pass passes both the day and the year index into every aging helper, the paused-order TTL and machine hold are computed across the boundary, and the overdue bump stops at its cap. Remaining gaps are a legacy-order fallback that resets at the boundary, an alert view that assumes the current year for a legacy order, and the fact that a standard 365-day attempt can only just cross the boundary before the horizon holds the clock.

Counts: **Critical 0, High 0, Medium 0, Low 3** (see [findings-and-fixes.md](findings-and-fixes.md)).

## Stage documents

| Stage | Document | Result |
| --- | --- | --- |
| 1. Orientation | [01-orientation.md](01-orientation.md) | Functional |
| 2. Pause an order | [02-pause-an-order.md](02-pause-an-order.md) | Functional (`Y-01`) |
| 3. Machine hold | [03-machine-hold.md](03-machine-hold.md) | Functional |
| 4. Overdue bump | [04-overdue-bump.md](04-overdue-bump.md) | Functional |
| 5. Cross the boundary | [05-cross-the-boundary.md](05-cross-the-boundary.md) | Reachable only at the edge (`Y-02`) |
| 6. Resume decision | [06-resume-decision.md](06-resume-decision.md) | Functional |
| 7. Lifecycle aging | [07-lifecycle-aging.md](07-lifecycle-aging.md) | Functional |
| 8. Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Source-verified; runtime not re-probed |

Method and limits: [verification.md](verification.md).

## Key call graph (source-verified)

- `pausedDays`, `isStale`, `releaseStaleMachine`, `overdueDays`, `overdueCancelDue`, `resumeWindowOpen`, `autoResumeDecision` - `src/farmbench/engine/scheduler/carry-over.ts` (386-397, 403-420, 546-600, 665+).
- `autoResumeDecision` callers: Night scheduler (`scheduler/index.ts:1745,1848`) and scheduler tools (`tools/registry/scheduler.ts:391,1210,1373`); all pass `currentDay` **and** `currentYearIndex` (`resumeContextFor`, `scheduler.ts:1530-1548`).
- `absoluteRunDay` - `src/farmbench/core/calendar.ts:94-102`.
- `financialLifecyclesNight` - `src/farmbench/engine/finance/lifecycle-night.ts:13-42`, delegating to `advanceFinancialLifecycles` (`financial-lifecycle.ts`).
