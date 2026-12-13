# Verification

How this audit was produced, what was checked, and what was not.

## Scope and setup

- Prompt: `prompts/extra-prompts/operations/07-carryover-resume-farmer.md`.
- Target: `prompt_results/agent-extra-readiness/operations/carryover-resume-farmer/`.
- Declared setup: seed `1`, ruleset `realism_v1`, standard diversified opening, 365-day horizon.

## Method

- Read the permitted design docs (all non-test `lat.md` docs plus `README.md`), with emphasis on `lat.md/scheduler.md#Carry-over and resume`.
- Traced source: `engine/scheduler/carry-over.ts` in full (constants, comparators, pause-age math, stale-machine hold, resume gates, `autoResumeDecision`, `applyResumeCancel`, `autoResumePlan`, telemetry), `engine/scheduler/index.ts` (Night carry-over block, resume loops, repaired-machine recovery, overdue policy, plan preview), `engine/observe.ts#carryoverObservation`, `engine/observe-views.ts` work-order slice, `tools/registry/scheduler.ts` (`pause`, `cancel`, `set_resume_conditions`, `get_work_order_resume`, `resume_work_order`, `resumeContextFor`, Night plan), `engine/automation.ts` (`isPastAutoCancelThreshold` caller), `tools/tool-codes.ts#classifyToolError`, `engine/scheduler/work-orders.ts` (`isPaused`, hold statuses).
- Checked live callers for every named helper with source greps (`setResumeConditions`, `clearResumeConditions`, `resumeConditionsMet`, `autoResumeDecision`, `isPastAutoCancelThreshold`, `overdueCancelDue`, `releaseStaleMachine`, `reassignStaleMachine`, `applyResumeCancel`, `autoResumePlan`, `sunkCostPerAcre`).

## What was NOT done (and why)

- **No runtime probes** (no fixed-seed dispatcher probe), per the batch rules; behavior is source-derived and marked not re-probed.
- **No test suite or check chain** was run.
- **No edits** to source, tests, catalogs, configuration or `lat.md/`; only this target folder was written.

## Environment

- The workspace mount was fully readable; no EIO errors were encountered on any path used here.

## Confirmation summary

| Guarantee | Status |
| --- | --- |
| Paused orders, conditions, age visible | Verified in source (`FB-07-03` readout caveat) |
| Resume conditions persist and validate | Verified in source (`FB-07-04` terminal-order gap) |
| Conditions gate auto-resume on real state | Verified in source (fail-open for smoke/lightning defaults) |
| Every resume path consults `autoResumeDecision` | Verified in source |
| Machine hold enforced | Verified as retention bound (`FB-07-03` off-by-one readout) |
| Overdue cancel horizon enforced | Verified in source (boundary asymmetry noted) |
| Night path shares the single comparator | **False** - `FB-07-01` |
| Priced cancel settlement | **Inert** - `FB-07-02` |
| Operator pauses never auto-resumed | **False** - `FB-07-05` |
| Per-decision evidence | Missing (stage 8) |

## Limits

Source reading cannot prove runtime behavior. The Night pass ordering (cancel at cap before resume) was derived from the code layout in `createSchedulerSystem`; a fixed-seed dispatcher probe would be the next step if the batch rules allowed one.
