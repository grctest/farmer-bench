# 03 — Batch execute

## Question

Does `invokeBatch` apply each step through the tool path in order?

## What works

`invokeBatch` (`src/farmbench/runner/dispatcher.ts#invokeBatch`, line 1806) is
the live round runner:

1. **Batch shape guards** — before any call runs it refuses a batch where
   `end_phase`/`end_day` is not last (`PHASE_ADVANCEMENT_NOT_FINAL`) and a batch
   that mixes a certification exam (`manage_workforce action=certify` or
   `train_worker` with a certification) with other calls (`VALIDATION_ERROR`,
   `isolatedCallRequired: true`). Both paths return one rejection envelope per
   submitted call.
2. **Snapshot** — `snapshotSessionMutable(session)` (line 1849) captures the
   pre-batch state; the snapshot is used only for `idempotency` lookups,
   `roundsUsed` and `snapshotPhaseFor`.
3. **Ordered execution** — the loop calls
   `invokeToolInternal(session, call.name, call.args, call.callId, false)` for
   every call in array order, awaiting each one. `invokeToolInternal` reaches
   `invokeToolDispatch` → `invokeToolCore` (guard chain and handler) and records
   a transcript entry plus the idempotency envelope.
4. **Round accounting** — one round is charged after the batch if any call was
   uncached and the clock did not advance; `closePhaseAtRoundLimit` can close
   the phase; results are tagged `dedupe: 'fresh' | 'cached' | 'conflict'`.

The guard chain inside each step is the shared `invokeToolCore` order
(`ROUND_BUDGET → PAYLOAD_TOO_LARGE → UNKNOWN_TOOL → TOOL_NOT_AVAILABLE →
BANKRUPT → PHASE_NOT_ALLOWED → LIMIT_REACHED`), matching
`lat.md/tools.md#Dispatcher sessions`.

## Live callers

- `src/farmbench/providers/session.ts` (line 1208): the LLM round loop calls
  `invokeBatch(session, canonicalCalls)` for each model turn.
- `src/farmbench/runner/play.ts` (line 225): manual play submits through
  `invokeBatch`.
- `src/farmbench/season/human-baseline.ts` (line 225): human baseline submits
  one call through `invokeBatch`.
- `src/_elysia/app/tests/autoplay.test.ts`: dashboard read/advance batches.

## What the seed-1 probe shows

`probes/probe-intra-batch-rollback.seed1.out` submits three calls:

| # | call | result |
|---|---|---|
| 1 | `start_work_order {operation:'till', fieldId:'F-001'}` | `OK` — `WO-001` created |
| 2 | `plant_field {fieldId:'F-001'}` (no seed) | `VALIDATION_ERROR` |
| 3 | `start_work_order {operation:'mulch', fieldId:'F-001'}` | `OK` — `WO-002` created |

All three went through the normal tool path in order, got one envelope each,
and the batch charged one round (`roundsUsed 1 → 2`, `transcript 1 → 4`). An
earlier reservation was visible to the later calls, as documented.

## What is broken or missing

- **No batch-level transaction.** `invokeBatch` never calls
  `restoreSessionMutable`; `lat.md/runner-internals.md#Session snapshots and
  perturbation` says the pair implements transactional batches, while
  `lat.md/tools.md#Dispatcher sessions` explicitly says there is no
  batch-level rollback. The code agrees with the latter.
- `snapshotSessionMutable` is paid for on every batch (including successful
  ones) and its deep-cloned grid store is thrown away.

## Status

- Evidence class: `source-verified` + `runtime-probed (dispatcher)`.
- Outcome: ordered independent execution **works**; transactional batch
  execution **does not exist**. See findings F1 and F6 in
  [findings-and-fixes.md](findings-and-fixes.md).

