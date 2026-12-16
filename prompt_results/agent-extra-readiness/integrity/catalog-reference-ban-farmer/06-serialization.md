# Stage 6 — Serialization

Question: confirm a serialized/reloaded snapshot contains ids, not embedded catalog objects.

## What works

- `src/farmbench/engine/facade.ts#snapshot` asserts the guard before returning, and `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` serializes with `canonicalStringify`, which rejects non-plain prototypes, accessors, symbol keys and cycles - a catalog class instance or aliased object graph cannot be encoded as-is (`core/canonical.ts`).
- `parsePersistedState` narrows the decoded shape and `assertStateInvariants` runs on read, so a reloaded snapshot is plain JSON with ids.
- `canonicalStringify` sorts keys, so the serialized bytes are stable independent of insertion order.

## What is broken or missing

- Nothing; JSON round-tripping breaks identity by construction.

## Evidence

- Source-verified: `facade.ts#snapshot`; `snapshot-storage.ts#writeSnapshotImpl`; `core/canonical.ts#canonicalStringify`.
