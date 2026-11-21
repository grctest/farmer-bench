# Stage 5 — Task lifecycle: review, two-way communication and Night fail-closed

**Agent goal:** review delegated work, handle blocker/clarification/refusal messages, re-instruct safely, and ensure critical unreviewed work does not silently pass at Night.

**Intent:** `lat.md/scheduler.md#Supervisor hierarchy`, `#Standing night automations`; `lat.md/machinery-labor.md#Worker performance and coaching`; `lat.md/simulation.md#Phase clock`. The published contract: terminal (`done`/`verified`/`failed`/`refused`) tasks cannot be re-reviewed; `reinstruct_task` applies only to non-terminal tickets; `report_task_blocker`, `request_task_clarification` and `refuse_task` append bounded messages; the Night labour pass calls `advanceDelegationNight` so critical unreviewed work fails closed; `set_autonomy_policy` lets a foreman self-review critical work subject to the review floor (`lat.md/scheduler.md:53-55`).

## What works now (verified)

- `verifyTask` requires a known lifecycle task and a supervising reviewer, and rejects non-owner reviewers who do not own the task's `managerId` (`src/farmbench/engine/delegation.ts:186-228`). Terminal tasks return `TASK_NOT_REVIEWABLE` (`:198-205`); success writes `status: 'verified'` plus `reviewState: 'reviewed_ok'|'reviewed_bad'` (`:216-227`).
- `reportTaskBlocker`, `requestTaskClarification` and `refuseTask` append bounded (max 8 messages, 200 chars each) records; refusal sets `status: 'refused'` (`delegation.ts:303-373`). `reinstructTask` re-runs `scoreTaskInstruction`, appends a new `instructionAudit`, clears blockers/refusal/clarification and returns the ticket to `accepted` (`:375-432`); it rejects terminal tasks with `TASK_NOT_REINSTRUCTABLE` (`:391-397`).
- **`advanceDelegationNight` now honours the review floor (v1 CF-3 FIXED).** It advances overdue tasks once; a critical task fails closed unless the manager seam has `autoVerify === true` **and** `taskReviewScore(seeded, task) >= reviewThreshold` (`delegation.ts:230-275`, with `reviewFloor` at `:257` and the gate at `:258-263`). `taskReviewScore` is the minimum of farm delegation quality and the assigned hand's performance, excluding the task under review (`src/farmbench/engine/worker-performance.ts:78-92`). Seed-1 probe: a critical `ditch_mowing` chore under foreman W-1 configured `reviewThreshold: 0.9, autoVerify: true` finished the Night as `failed`, not `verified` — direct proof the floor binds. Regression test: `tests/unit/tools/wave-c-crew.test.ts:93`.
- `advanceStandingDuties` is called first inside `advanceDelegationNight` so the Night roster result is preserved (`delegation.ts:235`); the whole pass is invoked from a single Night branch via `runNightDomainPasses` (`src/farmbench/engine/labor-system.ts:535-542,926-928`), with no duplicate. `advanceWorkerPerformanceNight` then folds finished tasks into each hand's rolling score once, keyed by `lastScoredTaskId` (`worker-performance.ts:225-286`).
- Invariants enforce task status vocabulary, review state, non-negative progress/wasted hours and message bounds on every tick (`src/farmbench/engine/state/invariants-extra.ts#assertDelegationState`).
- **Review backlog is now visible (v1 CF-7, observation half FIXED).** `buildObservation` emits a `crew:review_backlog` alert naming `get_task_queue` and `verify_task` (`src/farmbench/engine/observe.ts:667-677`) and a `reviewBacklog: { criticalUnreviewed, taskIds }` readout (`:874-881`). Regression test: `tests/unit/tools/wave-c-crew.test.ts:208` ("observation exposes crew hierarchy, morale, performance and review backlog").

## What is broken or missing now

**CF-7 (Medium, still-open for reflection) — no in-round review at reflection.** Although the backlog alert exists, `availableToolsForSession` blocks `get_task_queue`, `verify_task` and `get_org_chart` during reflection (`src/farmbench/runner/dispatcher.ts:388-397`; seed-1 probe returned `PHASE_NOT_ALLOWED` for `get_org_chart`/`get_task_queue` in reflection). An agent that falls behind on review sees the alert but cannot act on it until the next interactive phase. **Fix:** allow `tool.readOnly === true || tool.name.startsWith('get_')` during reflection; keep `verify_task` phase-gated as a mutation.

**CF-10 (Medium, still-open) — malformed task ids crash dispatch.** A `verify_task` call built with an `undefined` id throws in `idempotencyKey → canonicalHash` before reaching `UNKNOWN_TASK` (`src/farmbench/runner/dispatcher.ts:635-652`; `src/farmbench/core/canonical.ts:89-92`). A seed-1 probe with `{ workerId: undefined }` reproduced the `Canonical JSON does not allow values of type undefined` throw. Normal JSON callers pass strings; generated callers can hit this. **Fix:** strip `undefined` values before hashing.

**CF-9 (Medium, still-open) — what "reviewed well" means is entangled with work quality.** `delegationQuality` and `advanceWorkerPerformanceNight` both derive partial credit from `workQuality` for unreviewed `done` tasks (`worker-performance.ts:60-67,258-264`), which is itself produced by `gradeTaskWork` (stage 3). The scores are separate fields but conceptually coupled. **Fix:** constant partial credit for unreviewed work; distinct `workQualityPct` if quality reporting is wanted.

**Info — Night has no agent rounds.** The Evening prompt must commit pre-Night tools before `end_phase` (`lat.md/scheduler.md:43-49`; `lat.md/simulation.md:9-11`); the seed-1 probe's third `end_phase` in a day is correctly rejected and `end_day` advances to the next morning.

## How to fix (summary)

1. Unblock read-only `get_*` tools during reflection; keep `verify_task` interactive-only. [CF-7]
2. Normalize `undefined` args before hashing. [CF-10]
3. Decouple unreviewed-work credit from `workQuality`. [CF-9]
