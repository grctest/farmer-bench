# Stage 5 — Task lifecycle (v4)

## Intended behavior

`prompts/05-large-crew-multi-foreman-farmer.md` §3.5 require `verify_task`, `report_task_blocker`, `request_task_clarification`, `refuse_task`, `reinstruct_task`, terminal-task guards, and Night fail-closed via `advanceDelegationNight`, with a review floor that a manager can configure.

## Current state

**Works.** `src/farmbench/engine/delegation.ts` implements verify/blocker/clarify/refuse/reinstruct, terminal-task guards and per-task performance scoring (`:186-228`, `:327-432`). `advanceDelegationNight` reads `reviewThreshold` via `taskReviewScore` (CF-3 fixed), so a critical unreviewed task fails closed at Night. Read-only tools work during reflection (`src/farmbench/runner/dispatcher.ts:482-497`), with mutations still blocked by the availability/night guards (CF-7 fixed). **Landed-change caveat (new):** failed critical reviews now withhold pay and emit notices — `src/farmbench/engine/labor-system.ts:799` uses `failedReviewWithholdingCents` (`src/farmbench/engine/labor.ts:170-188`), and `src/farmbench/tools/registry/labor-performance.ts:130-134` reports `failedReviewTaskIds` and `reviewWithheldCents` with a `verify_task` hint. `get_worker_performance` therefore surfaces exactly which reviews to clear before payroll.

**Broken/missing — NEW-V3-2 (Info, still-open).** Successful read-only `get_*` reflection calls still charge a round (`chargeSessionRound` on success in `dispatcher.ts`), and `MAX_REFLECTION_ROUNDS = 3` (`src/farmbench/engine/clock.ts:52`). Rejection-path reads are exempt (`dispatcher.ts:640-641`) but successful ones are not, so inspecting `get_org_chart`, `get_task_queue` and `get_delegation_status` can auto-close reflection. Source-verified, runtime not re-probed.

## Fix

Exempt successful `get_*` reads from `chargeSessionRound` in `dispatcher.ts`, matching the rejection-path exemption, and add a regression that three informational reads do not close reflection.

## Verdict

Task lifecycle and fail-closed review are solid; only the reflection-read budget caveat remains.
