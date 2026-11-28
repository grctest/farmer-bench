# Stage 5 — Persistence

## Contract

Sections, entries and the archive must survive a session persist/restore.

## Implementation and live-caller chain

`persistTasksAndMemory` (`persistence/snapshot-storage.ts:291-319`) INSERTs `canonicalStringify(state.memory)` into `memory_snapshot`. Restore actually reads `state_json`: `parseSnapshotRow:328-350` → `parsePersistedState` → `assertStateInvariants:344`; no SELECT of `memory_json` exists in `src/`.

## Evidence

- **source-verified:** write chain `run-store.ts:971 → persistTasksAndMemory`; read chain above.
- **committed-artifact:** `lat.md/engine-support.md#Memory and physics` calls the normalized tables authoritative.

## Verdict

**Partial — [M1, M2](findings-and-fixes.md):** memory survives via `state_json`; the normalized table is write-only and the hub has no memory validator.

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.
