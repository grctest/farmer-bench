# The paused-TTL-overdue-bump farmer

Audit lens: paused orders cancel at the bounded TTL while overdue orders get only a bounded nightly priority bump. This is a narrow systems slice, not a whole-farm profitability audit.

## Overall verdict

**Partially functional.**

The two bounds are real and live in the Night carry-over pass: `AUTO_CANCEL_PAUSED_DAYS` (21) cancels paused orders, and an overdue order gains at most `OVERDUE_BUMP_CAP` (7) lifetime priority points before `OVERDUE_AUTO_CANCEL_DAYS` (21) closes it (`src/farmbench/engine/scheduler/index.ts:2134-2244`). Both are observable through `carryoverObservation` (`src/farmbench/engine/observe.ts:2725-2760`) and the `get_resume` tool (`src/farmbench/tools/registry/scheduler.ts:1160-1226`). The same 21-day comparator is shared by the Night path and `autoResumeDecision` (`src/farmbench/engine/scheduler/carry-over.ts:105-107`).

The slice is not fully functional:

- The Night TTL cancel calls `cancelWorkOrder` directly instead of `autoResumeDecision`/`applyResumeCancel`, so it books no sunk cost and emits a different notice code than the resume path.
- The documented plow-obligation resume hold (`plowObligationResumeDecision`) has no production caller that supplies `context.field`.
- The overdue cancel horizon uses `>` while the paused TTL uses `>=`, so an order exactly 21 days overdue is bumped, not cancelled.

## Enhancement pass

Verdict unchanged: **Partially functional -> Partially functional**. Re-verified against current source: 4 confirmed, 1 corrected (F13-4), 0 invalidated, 1 new (NEW-01). Details in [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Technical result

- Exposed: yes. Paused/overdue orders, pause age, bump budget and cancel horizon surface in the observation and `get_resume`.
- Reachable: yes. `pauseWorkOrder`, the Night carry-over block, and the resume tools are registered and wired.
- Executed: yes for TTL cancel and bump; the plow-obligation hold is not executed in production.
- Effective: mostly. TTL and bump mutate persisted work-order state and priority affects dispatch order (`sortWorkOrders`, `src/farmbench/engine/scheduler/work-orders.ts:1470-1514`).
- Observable/recoverable: yes for pause age and bump count; the sunk-cost difference on the Night cancel is not surfaced.
- Settled/durable: yes. Work-order status, `overdueBumps` and notices persist in farm state.
- Repeatable/economical: not re-probed at runtime.

## Economic result

**Not re-probed.** No fixed-seed 365-day run was executed during this audit (runtime not re-probed). Source inspection can show that the TTL releases a machine/operator binding and that the bump changes queue order, but it cannot prove a profit outcome. The published scripted-year baseline is unprofitable on seeds 1-3 (`README.md:3`), which is background, not evidence for this lens.

## Stage index

| Stage | Document | Status |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Functional |
| 2 Pause creation | [stage-2-pause-creation.md](stage-2-pause-creation.md) | Functional |
| 3 TTL boundary | [stage-3-ttl-boundary.md](stage-3-ttl-boundary.md) | Partially functional |
| 4 Overdue bump | [stage-4-overdue-bump.md](stage-4-overdue-bump.md) | Functional |
| 5 Overdue cancel | [stage-5-overdue-cancel.md](stage-5-overdue-cancel.md) | Partially functional |
| 6 Resume decision | [stage-6-resume-decision.md](stage-6-resume-decision.md) | Partially functional |
| 7 Resume probe | [stage-7-resume-probe.md](stage-7-resume-probe.md) | Functional |
| 8 Evidence and settlement | [stage-8-evidence-settlement.md](stage-8-evidence-settlement.md) | Partially functional |

## Other documents

- [findings-and-fixes.md](findings-and-fixes.md) - severity-ranked findings with file/symbol fixes.
- [verification.md](verification.md) - what was and was not verified, queries and evidence classes.

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime **not re-probed**; all findings below are source-verified unless labelled otherwise.
