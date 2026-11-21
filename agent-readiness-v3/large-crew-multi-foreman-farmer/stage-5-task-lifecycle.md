# Stage 5 — Task lifecycle

Intended behavior: managers review delegated work, workers can report blockers/clarifications/refusals, managers re-instruct, terminal tickets cannot be re-reviewed, and critical unreviewed work fails closed at Night using the foreman's review floor (`lat.md/scheduler.md#Supervisor hierarchy`, `lat.md/machinery-labor.md#Worker performance and coaching`).

## What works now

- **All five lifecycle tools are registered and functional.** `src/farmbench/tools/registry/delegation.ts:56-242` registers `verify_task`, `report_task_blocker`, `request_task_clarification`, `refuse_task` and `reinstruct_task`; engine implementations are `verifyTask` (`src/farmbench/engine/delegation.ts:186-228`), `reportTaskBlocker` (`:327-338`), `requestTaskClarification` (`:341-355`), `refuseTask` (`:358-373`) and `reinstructTask` (`:376-432`). Messages are bounded by `MAX_TASK_MESSAGES = 8` (`:304`).
- **Terminal-task guards are complete.** `verifyTask` rejects `done`/`verified`/`failed`/`refused` with `TASK_NOT_REVIEWABLE` (`:198-205`) and `reinstructTask` rejects done/verified/failed with `TASK_NOT_REINSTRUCTABLE` (`:391-397`). Only the owner or the assigned task manager may review/re-instruct (`:209-215`, `:398-404`).
- **Review floor is genuinely read (CF-3 fixed).** `advanceDelegationNight` (`src/farmbench/engine/delegation.ts:231-275`) reads `managerSeam?.reviewThreshold` (`:257`) and requires `taskReviewScore(seeded, task) >= reviewFloor` before auto-verifying critical work (`:258-263`). `taskReviewScore` (`src/farmbench/engine/worker-performance.ts:72-86`) is the minimum of prior-task `delegationQuality` and the worker's `performanceScore`, excluding the task under review. **Seed-1 probe:** a critical `ditch_mowing` chore left unreviewed under `{reviewThreshold:0.9, autoVerify:true}` moved from `status: 'accepted'` to `status: 'failed'` at Night.
- **Fail-closed is wired into the Night cascade.** `runNightDomainPasses` calls `advanceDelegationNight` then `advanceWorkerPerformanceNight` in order (`src/farmbench/engine/labor-system.ts:534-556`); both hired-crew and owner-only farms run the same passes (`:585-605`). Failed/refused work feeds the rolling score once via `lastScoredTaskId` (`worker-performance.ts:219-280`).
- **Two-way communication and re-instruction are real.** Blockers/clarifications/refusals append bounded notes; `reinstructTask` re-scores the wording, writes an instruction audit, clears the refusal/clarification markers and returns the ticket to `accepted` (`delegation.ts:405-431`). Instruction quality is scored by `scoreTaskInstruction` (`src/farmbench/engine/task-assignments.ts:335-363`); vague wording costs 1.5× hours (`:717`).

## What is broken or missing now

- No functional defect remains in this stage. Residual observations:
  - `delegationQuality` now awards constant 0.6 to unreviewed `done`/`verified` work (`worker-performance.ts:57-63`), so CF-9 is fixed; review discipline no longer moves with `workQuality`. The three score fields remain separate.
  - A critical task auto-verifies only when its manager has `autoVerify: true` **and** a standing manager id on the ticket (`delegation.ts:253-263`); an owner-managed critical task therefore fails closed rather than self-verifying. This matches the docs and is intentional.
  - Reflection mutations are blocked while reads are allowed (`src/farmbench/runner/dispatcher.ts:482-497,1098-1127`); probe: `verify_task` → `PHASE_NOT_ALLOWED` in reflection, `get_task_queue` → OK. Because `MAX_REFLECTION_ROUNDS = 3` (`src/farmbench/engine/clock.ts:52`) and successful reads charge a round (`dispatcher.ts:1431`), inspection can close reflection after ~3 calls (NEW-V3-2, Informational — the window is deliberately bounded).

## Exact fixes

- No required fix. If reflection inspection should be less brittle, exempt successful `get_*` reads from `chargeSessionRound` in `dispatcher.ts:1431` (the rejection path already has a read-only exemption at `:625-640`), and add a test that three reads do not auto-close reflection. This is an ergonomics improvement, not a blocker.

**Stage verdict:** exposed, reachable, functional. Review, two-way messaging, re-instruction, terminal guards and Night fail-closed with a real review floor all work.
