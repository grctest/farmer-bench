# Stage 7 — Batch probe

## Question

Can a mutation slip through inside a batch that is otherwise allowed?

## Intended contract (docs)

`lat.md/tools.md#Dispatcher sessions` says `invokeBatch` runs multi-call rounds transactionally with rollback. `lat.md/runner-internals.md#Session snapshots and perturbation` says `snapshotSessionMutable`/`restoreSessionMutable` back transactional batches. `lat.md/error-model.md#Tool result codes` pins `BATCH_TOO_LARGE` and `PHASE_ADVANCEMENT_NOT_FINAL` as non-throwing, retriable batch guards.

## What works

- **Each atomic call re-enters the gate.** `src/farmbench/runner/dispatcher.ts#invokeBatch:1518-1526` loops over calls and calls `invokeToolInternal` for each, which calls `invokeToolCore` (`dispatcher.ts:851`) — the same function that applies the Night check at `:1001-1022`. There is no one-time gate check inherited by the batch.
- **Probe results confirm no slip.** On a forced Night session:
  - `invokeBatch([get_fields, plant_field])` → `[{ok:true, code:'OK'}, {ok:false, code:'PHASE_NOT_ALLOWED'}]`, and the state hash was unchanged after the batch (`stateUnchangedAfterMixed:true`).
  - `invokeBatch([get_inventory, plant_field(dry_run:true)])` → `[OK, PHASE_NOT_ALLOWED]`, state unchanged (`stateUnchangedAfterDry:true`). The preview does not slip in via batch either.
  - `invokeBatch([get_observation, get_inventory])` → both `OK`.
- **Rollback is real**: `invokeBatch:1527-1540` restores the mutable session snapshot and breaks on the first failed result, so a later call in the batch cannot execute after a blocked mutation. The batch-level round is charged only when appropriate (`:1529-1535`), and all-OK batches cache idempotent envelopes (`:1542-1569`).
- **Phase advancement is constrained**: a `end_phase`/`end_day` call not in the final position is rejected `PHASE_ADVANCEMENT_NOT_FINAL` before snapshotting (`:1493-1507`), so a batch cannot advance into morning and then mutate in the same round.

## What is broken or missing for an AI agent

- **The failed batch returns a partial-success array rather than a single clear rejection.** The first read shows `ok:true` even though the overall batch was rolled back; an agent that only checks `results[0].ok` could believe the batch committed. `lat.md/tools.md#Dispatcher sessions` promises transactional semantics, but the envelope shape does not carry a `batchRolledBack` flag or top-level status.
- **Mixed Night batches therefore produce confusing evidence**: the gate is working, but the agent sees one success and one `PHASE_NOT_ALLOWED` with no indication that the success was undone. This is an observability defect at a safety boundary, not a gate bypass.
- **The 36 advertised Night mutators** (stage 3) mean an agent is likely to construct exactly these failing mixed batches in a forced Night session.

## Fix

1. Add an explicit `batchStatus:'rolled_back'` / `rolledBack:true` field to every envelope returned by `invokeBatch` when `results.some(r => !r.ok)` (currently only per-result `ok` is available), and record it in the transcript.
2. Filter the Night menu to callable tools (stage 3 fix) so agents do not build doomed mixed batches in the first place.
3. Add a `--seed 1` regression test asserting both the per-call `PHASE_NOT_ALLOWED` code and the unchanged state hash for `invokeBatch([get_fields, plant_field])` at Night.

## Evidence citations

`src/farmbench/runner/dispatcher.ts#invokeBatch:1479-1540,1542-1569`, `#invokeToolInternal:851`; `src/farmbench/runner/session-snapshot.ts#snapshotSessionMutable`/`#restoreSessionMutable`; probe `probe.out` (`batch`).
