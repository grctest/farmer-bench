# Stage 2 — Delegation night

## Question

Does `advanceDelegationNight` flag unreviewed critical work and fail closed?

## Intended contract (docs)

`lat.md/scheduler.md#Supervisor hierarchy` states: "The Night labour pass calls `advanceDelegationNight` so critical unreviewed work fails closed." `lat.md/community-welfare.md#Owner work capacity` adds that foremen may self-review via a threshold/`autoVerify` flag consulted by the Night pass. `lat.md/machinery-labor.md#Worker performance and coaching` says `reviewThreshold` gates critical-task auto-verification.

## What works

- `advanceDelegationNight` is live, with a real caller chain: `src/farmbench/engine/tick.ts#runTick:72-98` → `createStandardSystems:145-200` → `createLaborSystem:563-969` → `runNightDomainPasses:537-559` (line 543). On owner-only farms the same helper is invoked at `:598`; on non-Night phases at `:600`.
- Critical kinds are enumerated in `src/farmbench/engine/task-assignments.ts#TASK_KIND_SPECS:40-127` (`night_check`, `lambing_watch`, `scouting_transect`, `spray_guard`, `harvest_support`, `ditch_mowing` are `critical:true`). `--seed 1` P2 confirms a `night_check` assigned day 1 is `status:"failed"` by morning day 3 when left unreviewed — the task genuinely fails closed.
- `verifyTask:186-229` is reachable via the `verify_task` tool (`src/farmbench/tools/registry/delegation.ts:56-86`) and correctly rejects terminal tasks (`TASK_NOT_REVIEWABLE`) and non-managers; P2 shows `reviewCode:"OK"` flips the same task to `status:"verified"`, `reviewState:"reviewed_ok"`.
- The auto-verify branch at `delegation.ts:255-264` consults the foreman seam's `autoVerify`/`reviewThreshold` and `taskReviewScore` — `setAutonomyPolicy:187-225` is wired via `set_autonomy_policy`, so the documented escape hatch exists.

## What is broken or missing for an AI agent

- **Fail-closed produces no notice and no ledger effect.** `delegation.ts:265-275` only rewrites `task.status` to `'failed'`; it emits no notice and posts no payable/penalty. In P2 and P7 the only task-related notice code is `TASK_VAGUE` (from assignment), never a `TASK_FAILED`/`REVIEW_FAILED` code. The agent cannot associate the failure with a cash consequence.
- **A `reviewed_bad` review does not fail closed.** `verifyTask:220-225` sets `status:'verified'` even for `outcome:'bad'` (only `reviewState:'reviewed_bad'`). `advanceDelegationNight:242-245` skips every `verified` task, so work a manager explicitly judged bad is not failed. Only fidelity is lost (performance/conduct drop); the task still counts as reviewed.
- **The failure is invisible in the standard observation after the fact.** `buildObservation:1511-1516` filters `criticalUnreviewed` to `status === 'accepted'`; once the Night pass flips the task to `failed`, the `reviewBacklog` alert disappears (P7: `preReviewBacklog.criticalUnreviewed:1` → `postReviewBacklog:null`).

## Fix

1. Emit a `CRITICAL_TASK_REVIEW_FAILED` notice at `delegation.ts:265-275` carrying `taskId`, `workerId`, `kind`, and `enablingTool:'get_task_queue'` so the fail-closed decision is observable without a separate query.
2. In `verifyTask`, when `outcome === 'bad'` on a critical task, set `status:'failed'` (or add an explicit `reviewFailed` flag that `advanceDelegationNight` honours) instead of always `'verified'`.
3. Extend the observation's review alert at `observe.ts:1511` to include `status === 'failed' && reviewState === undefined` critical tasks, so the backlog alert persists after the fail and names the worker/date.

## Evidence citations

`--seed 1` probes P2, P7 (README table); `src/farmbench/engine/delegation.ts#advanceDelegationNight:232-278`, `#verifyTask:186-229`, `#taskReviewScore` caller at `:264`; `src/farmbench/engine/task-assignments.ts#TASK_KIND_SPECS:40-127`; `src/farmbench/engine/labor-system.ts#runNightDomainPasses:537-559`, `#createLaborSystem:563-969`; `src/farmbench/engine/tick.ts#runTick:72-98`; `src/farmbench/tools/registry/delegation.ts#delegationToolEntries:25-340`.
