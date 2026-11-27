# Stage 3 — Batch execute

## Question

Does `invokeBatch` apply each step through the tool path in order?

## Intended contract (docs)

`lat.md/tools.md#Dispatcher sessions:17` states `invokeTool` enforces round budgets, bankruptcy gates, validation, idempotency, and transcript recording per call, and `invokeBatch` runs multi-call rounds transactionally with rollback. `lat.md/error-model.md#Tool result codes:17` documents `BATCH_TOO_LARGE` and `PHASE_ADVANCEMENT_NOT_FINAL` as non-throwing, retriable batch rejections. `lat.md/runner-internals.md#Guards, limits, and validation:19-23` names per-call validation and hard limits.

## What works

- `src/farmbench/runner/dispatcher.ts#invokeBatch:1479-1570` first rejects batches larger than `MAX_TOOL_CALLS_PER_ROUND` with `BATCH_TOO_LARGE` (`:1483-1492`) and any `end_phase`/`end_day` not in the final slot with `PHASE_ADVANCEMENT_NOT_FINAL` (`:1493-1507`). Both are envelopes, not throws.
- Each call is dispatched through `invokeToolInternal(session, call.name, call.args, call.callId, false)` (`:1518-1525`) with `countRound: false`, so every step goes through the same validation, phase gating, idempotency lookup, handler invocation, owner-exposure resolution, transcript recording, and envelope construction as a single `invokeTool` call (`invokeToolInternal:828-869`, `invokeToolCore:881-1450`). There is no direct-handler shortcut.
- Order is preserved: results are pushed in call order (`:1526`) and returned by index (`:1551-1569`). The control probe (`probe-09-rollback.ts` scenario 3) submitted `[start_work_order, set_resume_conditions]` and committed both in order — final state had `WO-002` and `WO-001.resumeConditions = {min_soil_temp: 99}`.
- `preCached` (`:1511-1515`) detects already-idempotent calls via `idempotencyKey`, so an all-cached batch charges no round and does not close a phase — replay is stable.

## What is broken or missing for an AI agent

- The batch has no batch-level return type: `invokeBatch` returns `readonly ToolEnvelope[]`, so an agent cannot ask "did the whole batch commit?" without inspecting every element. The `results.every(item => item.ok)` check at `:1542` and `:1565` is internal to the dispatcher and never reaches the caller.
- A successful step's envelope keeps the `stateHash`/`navCents` computed at the moment that step ran (`envelope:587-620` via `snapshotCached:561-579`). If a later step fails, those hashes describe a state that no longer exists (stage 8).
- `get_work_orders`/`get_grid_status` are separate reads; no batch result includes a post-batch state digest, so an agent must spend another round to verify effects.

## Fix

1. Introduce a `BatchResult` discriminated union (`{ ok: true; results }` / `{ ok: false; failedIndex; code; rolledBack: true; results }`) returned by `invokeBatch`, and consume it in `providers/session.ts:821` and `runner/play.ts:97`.
2. Recompute `stateHash`/`navCents` for all returned envelopes from the final (post-restore) state, or tag them `stale: true` when a rollback occurred.
3. Include a compact `postBatchStateHash` in the batch result so the agent can confirm effects in one round.

## Evidence citations

`src/farmbench/runner/dispatcher.ts#invokeBatch:1479-1570` (guards `:1483-1507`, in-order loop `:1518-1526`, replay `:1551-1569`), `#invokeToolInternal:828-869`, `#invokeToolCore:881-1450`, `#envelope:587-620`; `--seed 1` probes: `probe-09-rollback.ts` `scenario3_control` (both mutations committed, `ordersRestored: false`), `probe-09-explore.ts` `failureUnknownTool: UNKNOWN_TOOL`, inline `skip.out` (`resultCount: 2` for a 3-call batch).
