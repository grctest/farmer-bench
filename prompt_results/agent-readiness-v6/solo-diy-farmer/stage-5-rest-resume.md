# Stage 5 - Rest and resume

Question: after sleep/Night settlement, do orders carry over and resume (or cancel with honest sunk costs) without hiring, with operator pauses not auto-resumed and stale orders cleaned up?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Resume decision | scheduler | `autoResumeDecision` | `src/farmbench/engine/scheduler/carry-over.ts:665-775` |
| Weather holds | decision | `SMOKE_RESTRICTED`, `LIGHTNING_WINDOW`, `TRAFFICABILITY` with enabling tool and restart delay | `carry-over.ts:702-722` |
| Agronomic window | decision | cancel when closed | `carry-over.ts:723-730` |
| Operator pause | decision | never auto-resumed | `carry-over.ts:739-747` |
| Resume conditions | decision | observed conditions required and met | `carry-over.ts:748-758` |
| Cancel application | scheduler | `applyResumeCancel` (notice, sunk cost posting) | `carry-over.ts:784-830`; `scheduler/index.ts:2148-2157` |
| Auto-cancel cap | constant | `AUTO_CANCEL_PAUSED_DAYS` | `carry-over.ts:685-695` |
| Sunk cost input | context | `sunkCostPerAcre` - **never supplied** | `carry-over.ts:641`, `:672-675` |
| Resume plan application | scheduler | `applyResumeDecisionPlan` | `scheduler/index.ts:2410-2450` |
| Resume telemetry | scheduler | `recordResume`, `recordIdlePausedHours` | `scheduler/index.ts:2426-2448` |

## What works

- The resume decision is specific: weather holds name an enabling tool and restart delay, a closed agronomic window cancels, an operator pause is never auto-resumed, resume conditions must be observed and met, and an unavailable operator holds.
- Cancellation writes a notice and a terminal order state; resume decisions are recorded in telemetry.
- The scheduler runs the plan at Night, so a paused order survives a rest day when conditions permit.

## What is broken or missing

- **Sunk costs are never booked.** `applyResumeCancel` prices `sunkCostCents` as `acres x sunkCostPerAcre`, but no caller ever sets `sunkCostPerAcre` (grep: only the type and the read), so every cancellation books zero. The documented "honest sunk costs" are not implemented.
- **If a rate were supplied, the posting would charge cash a second time** for cost already spent (`losses` debit / `cash` credit, `carry-over.ts:800-820`); a sunk cost is not a new outflow.
- **Owner-pause recovery** relies on the agent calling `activate_work_order`/`resume_work_order` after the pause clears; there is no automatic owner-pause resume by design, but the alert is only the generic pause notice.
- Stale-order reassignment of machine/operator was not traced.

## Verdict for this stage

Partially functional: resume/cancel decisions are well-specified, but sunk-cost accounting is a dead input and would be double-charged if fed.

## Fixes

1. Decide whether abandonment should post a penalty: if yes, rename it (`abandonPenaltyPerAcre`) and feed it; if no, remove `sunkCostPerAcre` and the cash posting.
2. Surface a per-order resume alert with the enabling tool after an owner pause.
3. Trace/verify stale machine reassignment.

## Regression scenarios

- Positive: a weather-paused order resumes when the window reopens and completes.
- Negative: an operator-paused order does not auto-resume; a stale order past the cap cancels with exactly one notice and no double cash charge.
