# Stage 8 - Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that the lifecycle holds, or is it cosmetic?

## What works

- Work orders are part of the canonical farm state, so every phase snapshot persists them (`src/farmbench/engine/state/types.ts:387` region; `src/farmbench/persistence/run-store.ts#commitPhaseImpl`), and the canonical hash covers them.
- The invariant gate checks the status/operation vocabulary, progress bounds, positive acres, required bindings for active/reserved, and effect-data agreement with the operation on every validated state (`src/farmbench/engine/state/invariants.ts:836-880`).
- Operations are logged: `recordCompletedWorkOrder` appends a deduped operations-log entry (`src/farmbench/engine/operations-log.ts:153-165`), and resume/priority decisions go to `resumeTelemetry` (`src/farmbench/tools/registry/scheduler.ts:576-590`).
- The phase-resolution payload records queued/unfinished order ids when the round budget closes (`src/farmbench/runner/phase-advance.ts:95-105,154-161`), so day logs carry some lifecycle diagnostics.
- Refusals are visible: illegal transitions return a domain code in the envelope and the transcript records `errorCode` per call (`src/farmbench/runner/dispatcher.ts:962-992`).

## What is broken or missing

- There is no lifecycle audit trail with transition rows (from -> to, actor, tick). A year's evidence is the state snapshots plus the operations log, not a transition history. Illegal-transition refusals appear in the transcript only when a Night/phase slice is persisted; a bypass write leaves no from -> to record at all.
- The bypass paths (`FB-03-01`) can therefore change status without any evidence of the transition, and `requeueBlockedWorkOrder` deletes the order's operations-log entry (`src/farmbench/engine/scheduler/index.ts:2029-2038`), removing evidence that existed.
- The invariant gate does not check terminal binding release (stage 2), so an inconsistent terminal order could persist through a whole year unnoticed.
- No manifest field summarizes work-order outcomes (completed/cancelled/failed/requeued); `phasesCompleted` and `simulatedDays` are clock counters, not lifecycle counters (`src/farmbench/season/attempt.ts:542-602`).
- Runtime evidence for a fixed-seed year was **not re-probed** in this audit.

## How to fix

- Add a compact `workOrderAudit` to the phase-resolution payload (or a dedicated table): `{id, from, to, tick, actor: 'agent'|'scheduler'|'tool:<name>'}` written only by the transition helpers, and never delete prior rows on reopen (append a `reopen` row instead).
- Extend `assertWorkOrders` with the terminal-release and queued/proposed-no-binding rules.
- Add work-order outcome counts to the attempt manifest so a season's lifecycle health is readable without replaying snapshots.

## Evidence

- `src/farmbench/engine/state/invariants.ts:836-880`; `src/farmbench/engine/operations-log.ts:153-165`; `src/farmbench/engine/scheduler/index.ts:2008-2040`; `src/farmbench/runner/phase-advance.ts:95-105,154-161`; `src/farmbench/runner/dispatcher.ts:962-992`; `src/farmbench/season/attempt.ts:542-602`; `src/farmbench/persistence/run-store.ts:1178-1235`.
- `lat.md/scheduler.md#Work orders`; `lat.md/simulation.md#Farm state and invariants`.
- Runtime: not re-probed.
