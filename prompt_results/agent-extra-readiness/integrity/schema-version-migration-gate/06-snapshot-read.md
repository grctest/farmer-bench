# Stage 6 — Snapshot read

## Question

Trace loading snapshots: does every read entry point call the migration/assert gate first, and does the assembled state's `schemaVersion` gate reject a legacy or future version before the state is used?

## Intended contract (docs)

`lat.md/simulation.md#Farm state and invariants` (line 29): `[[src/farmbench/engine/state/invariants.ts#assertStateInvariants]]` "runs on every tick and snapshot read, with per-domain checks split into focused modules." `lat.md/invariants.md#Invariant hub` (line 5): "Invariants run on every validated tick and on every persisted read, making corruption fail fast." Line 11 adds that the hub enforces `schemaVersion === 1`. `lat.md/provenance-integrity.md#Snapshot integrity` (lines 13–17): snapshots re-verify their stored hash on read and raise `PersistedDataError` on mismatch.

## What works

- **Hash tamper detection is live on every read.** `parseSnapshotRow` (`snapshot-storage.ts:242-258`) recomputes `sha256HexUtf8(canonicalStringifyCached(state))` and throws `STATE_HASH_MISMATCH` when the stored digest differs. `tests/unit/persistence/integrity.test.ts:61-95` confirms a JSON-only cash edit is rejected; the probe suite remained green (21 pass / 0 fail).
- **Structural validation is live.** `parsePersistedState` (`persisted-json.ts:76-132`) checks clock/finance/ledger/collections and the phase enum before returning `FarmState`. `integrity.test.ts:97-125` proves malformed JSON fails.
- **Every public read flows through one row parser.** `readRun` (`:371`), `readLatestSnapshot` (`:566`), `readSnapshotStates` (`:590`), `readOpeningStateImpl` (`:878`) all call `readSnapshotImpl`/`parseSnapshotRow`, so hash and shape checks are uniform.
- **One CLI read does run the invariants.** `src/farmbench/cli/commands/verify-run.ts#runVerifyRun:28` calls `assertStateInvariants(run.state)` on the persisted state, matching `lat.md/cli-and-operations.md#Verification depth`.

## What is broken or missing for an AI agent

- **The documented `assertStateInvariants`-on-every-persisted-read guarantee is false.** The store read methods contain no `assertStateInvariants` call; `parsePersistedState` does not check `schemaVersion` at all. Probe: a snapshot whose `state_json` had `schemaVersion: 2` and a recomputed matching `state_hash` was loaded by `store.readRun` successfully with `loadedSchemaVersion: 2`; only an explicit `assertStateInvariants(...)` call threw `state schemaVersion must be 1`. So a state with an unsupported `schemaVersion` passes replay/score/scoring reads and fails only in `verify-run` or the next tick.
- **No schema gate on the read entry points.** None of `readRun`, `readLatestSnapshot`, `readSnapshotStates`, `listSnapshots`, `readOpeningState`, or `scoreRunAtStop` calls `readSchemaVersion` or `assertCurrentSchema` (see stage 2). Probe: after setting `user_version` to `999` or `1`, `readRun` still returned the run on both.
- **Consequence for settlement:** `scoreRunAtStop` scores opening and terminal states returned by these ungated reads, so a state carrying `schemaVersion: 2` (hash-valid) can be scored without the invariant hub ever running. The seed-1 probe scored `completed`, but that path would not catch the tampered version.

## Fix

1. Call `assertStateInvariants` on every `parseSnapshotRow` result (or immediately after `parsePersistedState`) so the documented "invariants on every persisted read" is true; this makes `schemaVersion !== 1` fail closed before any consumer sees the state.
2. Add `assertSupportedSchema(db)` at the top of each read entry point (stage 2) and return a typed error for a future/legacy `user_version`.
3. Add a regression test asserting that a hash-valid snapshot with `schemaVersion: 2` is rejected by `store.readRun` and cannot be scored.

## Evidence citations

`src/farmbench/engine/state/invariants.ts#assertStateInvariants:89-92`; `src/farmbench/persistence/persisted-json.ts#parsePersistedState:76-132`; `src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow:242-258`; `src/farmbench/persistence/run-store.ts#readRun:352-385`, `#readSnapshotStates:573-598`, `#scoreRunAtStop:387-458`; `src/farmbench/cli/commands/verify-run.ts:28`; `tests/unit/persistence/integrity.test.ts:61-125`; `--seed 1` probe fields `readResult`, `loadedSchemaVersion`, `invariantResult`, `readWhileFuture`, `readWhileLegacy`.
