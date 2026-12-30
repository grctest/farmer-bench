# Persisted read boundary

## Scope

Does a reloaded snapshot get checked before the agent can act on it?

## What works

- **Every snapshot read passes hash and hub checks.** `src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow` (lines 355-386) does: decode JSON -> `parsePersistedState` shape check -> recompute `sha256HexUtf8(canonicalStringify(state))` -> compare with the stored `state_hash` (`STATE_HASH_MISMATCH`) -> `assertStateInvariants(state)` (wrapped as `PersistedDataError` with `INVALID_PERSISTED_DATA`).
- **All read paths funnel through it.** `readLatestSnapshotImpl`, `readSnapshotImpl`, `readOpeningStateImpl` (`run-store.ts:1025`), `RunStore.readRun` (`run-store.ts:439 -> readLatestSnapshotImpl`), and `readSnapshotStates`/`listSnapshots` (`run-store.ts:679`) call `parseSnapshotRow`. Manifest verification calls the hub directly (`run-manifest.ts:119`) and returns `false` on failure.
- **Legacy migration is version-pinned.** `run-store.ts:1108-1135` maps schema version 1 to `assertStateInvariants` and fails closed for unknown versions instead of falling back to the current hub.
- **Seed-1 probe P4:**
  - Clean snapshot read: `present: true`, day 1, morning.
  - Tampered `state_json` (cash + 1, old digest): `PersistedDataError` / `STATE_HASH_MISMATCH`, `"snapshot state hash does not match its stored digest"`.
  - Tampered deep invariant + recomputed digest: `PersistedDataError` / `INVALID_PERSISTED_DATA`, `"weed seedbank on F-001 is out of bounds"`.
- **The hub runs before a session is created.** `createSession` (`dispatcher.ts:416-424`) calls `assertNoCatalogReferences` (not the hub), and session creation is normally preceded by `readLatestSnapshot`/`createRun` which gate the state.

## What is broken or missing for an AI agent

- **Migration/backfill helpers bypass the hub in some paths (informational).** `run-store.ts` migration code calls `parsePersistedState` directly at lines 1061, 1095, 1150 and 1227 without a hub check (the legacy set is deliberately pinned for old schema versions). Because those are migration/backfill paths that run before user-readable state is exposed, this is not an agent-reachable hole, but it means not every `parsePersistedState` call is hub-gated.
- **Read-only tool calls on already-loaded state are not re-checked (F3).** A state that is valid on read can drift in memory and still be served to the agent by read-only tools; see `02-tool-commit-boundary.md`.
- **No persisted read of the `stateInvariantVerdicts` is exposed to the agent.** The hub throws on failure, but there is no read-only `get_invariant_status` tool an agent could call to self-check; only the web/game integrity desk uses `stateInvariantVerdicts` (`_elysia/app/src/routes/runs.ts:942`, `_elysia/app/src/sessions/observation.ts:9499`). This is a nice-to-have, not a fail-fast requirement.

## Fix

- Keep `parseSnapshotRow` as the single read gate; ensure any new persisted read helper delegates to it rather than calling `parsePersistedState` directly.
- Optional: expose a read-only invariant-verdict reader to agents for self-diagnosis.

## Status

- Evidence: `source-verified`, `runtime-probed` (P4), `lat.md/persistence.md#Canonical state and persistence`.
- Outcome: **pass**.
