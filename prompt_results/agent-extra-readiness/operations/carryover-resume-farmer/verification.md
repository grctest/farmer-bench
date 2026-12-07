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
