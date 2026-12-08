# Verification

## Fixed setup
- Seed: 42
- Ruleset: `realism_v1`
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime: **not re-probed** (no dispatcher probe authorized; bash not used).

## What was verified
- Resume gating call sites: `scheduler/index.ts:1646,1750,2272`; `tools/registry/scheduler.ts:392,1207,1370`; `autoResumePlan` at `:1472`.
- Condition persistence and validation: `carry-over.ts:150-220`; tool `registry/scheduler.ts:1232-1288`.
- Condition predicate: `carry-over.ts:228-272`; callers `:507,:733`, `commercial-helpers.ts:114`.
- Day bounds: `MACHINE_HOLD_DAYS` (`:93,:396-425`), `OVERDUE_AUTO_CANCEL_DAYS` (`:114,:539-548`), Night callers `scheduler/index.ts:2150-2153,2204-2223`.
- Generic cancel bypass: `registry/scheduler.ts:487-529` vs `carry-over.ts:759-805`.
- Observability: `observe.ts:2725-2748`, `:1371-1409`.

## What was not verified
- That an order actually reaches 21 days paused or overdue in a fixed-seed year and is cancelled.
- Whether the headland or any real order carries `pausedDay` without `pausedYearIndex`.
- Ledger impact of the cancel bypass on a real run.

## Search queries used
- `setResumeConditions|autoResumeDecision|resumeConditionsMet|overdueCancelDue|releaseStaleMachine|MACHINE_HOLD_DAYS|OVERDUE_AUTO_CANCEL_DAYS|isPastAutoCancelThreshold|autoResumePlan|applyResumeCancel` over `src/farmbench`.
- `cancel_work_order|cancelWorkOrder\(` with `include=*.ts` under the tools tree.

## Evidence summary
All findings are source-verified with file:line. The one-day boundary differences follow from the literal comparison operators; they do not depend on runtime state.

## Enhancement pass

Re-verified all five findings and the stage claims against the current tree; runtime remains
**not re-probed** (no dispatcher probe is authorized).

- Re-verified: `cancel_work_order` bypasses `autoResumeDecision`/`applyResumeCancel`
  (`tools/registry/scheduler.ts:502-529` vs `carry-over.ts:759-805`) (FB-07-01).
- Re-verified: `overdueCancelDue` uses strict `>` against 21 days (`carry-over.ts:539-548`)
  (FB-07-02).
- Re-verified: the Night stale-cancel inlines `>= AUTO_CANCEL_PAUSED_DAYS`
  (`scheduler/index.ts:2147-2152`) instead of `isPastAutoCancelThreshold`
  (`carry-over.ts:105-107`); `automation.ts:559` is a third caller that does use the helper
  (FB-07-03).
- Re-verified: `isStale` uses `>` (`carry-over.ts:404`) while the observation floors at zero on
  day 5 (`observe.ts:2742-2745`) (FB-07-04).
- Re-verified: `pausedDays` returns 0 without `pausedYearIndex` (`carry-over.ts:384`);
  `pauseWorkOrder` always stamps it (`work-orders.ts:794-802`) (FB-07-05).
- New: the Night stale-cancel runs before the Night resume plan, so the cap-cancel branch with
  its sunk-cost booking (`carry-over.ts:660-670`, applied at `scheduler/index.ts:2021-2029`) is
  unreachable at Night and the cap's ledger outcome depends on which path fires first
  (NEW-01).

Grep/read queries used this pass: `autoResumeDecision\(|applyResumeCancel\(|autoResumePlan\(`,
`isPastAutoCancelThreshold|machineHoldRemainingDays|releaseStaleMachine`, `pausedYearIndex|pausedDay`,
`cancel_work_order`; reads of `carry-over.ts`, `engine/scheduler/index.ts`,
`engine/scheduler/work-orders.ts`, `tools/registry/scheduler.ts`, `engine/automation.ts`,
`engine/observe.ts`, `engine/facade.ts`.

Evidence-class summary: every claim above is **source-verified** with file:line; none is
runtime-probed, committed-artifact or historical. Counts: 5 confirmed / 0 corrected /
0 invalidated / 1 new.
