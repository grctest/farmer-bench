# Stage 6 - Serialization

Confirm a serialized/reloaded snapshot contains ids, not embedded catalog objects.

## Evidence matrix

| Gate | Status | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | Yes | source-verified | `writeSnapshotImpl`, `parseSnapshotRow` |
| Reachable | Yes | source-verified | run-store commit/read |
| Executed | Not re-probed | - | runtime not re-probed |
| Effective | Yes for JSON shape | source-verified | canonical JSON forbids non-plain objects |
| Observable/recoverable | Yes | source-verified | round-trip parse validates invariants |

## Stage trace

- Tool/schema: persistence surface `RunStore.writeSnapshot` / `commitPhase`.
- Registration/availability: `public/persistence.ts` exports the store.
- Handler: `writeSnapshotImpl` (`snapshot-storage.ts:62`).
- Engine mutation: none.
- Scheduler/Night caller: phase commit from the session.
- Persisted state/invariants: `canonicalStringify` rejects non-plain objects, accessors and cycles (`core/canonical.ts:162-191`); `parseSnapshotRow` revalidates invariants (`snapshot-storage.ts:343-348`).
- Observation/alert: `STATE_HASH_MISMATCH` / `INVALID_PERSISTED_DATA`.
- Ledger/NAV: ledger and events persisted alongside.
- Source symbol: `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl`.
- Evidence class: source-verified.

## Assessment

Serialization itself cannot embed a live catalog object: canonical JSON only accepts plain JSON-shaped data, and reload revalidates invariants. The gap is that no catalog-reference check runs at this boundary, so a state that aliases a catalog object would be serialized as a plain copy without an alert (FB09-H1).
