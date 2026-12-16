# Stage 2 — Snapshot

Question: does `snapshotSessionMutable` deep-clone the grid store while holding `run` by reference, and what else does it capture?

## What works

- **source-verified** `runner/session-snapshot.ts#snapshotSessionMutable` (:67-99) captures:
  `run` (by reference), `baitSeen`, `roundsUsed`, `reflectionRoundsUsed`,
  `roundsByPhase` (new Map), reflection flags/day/yearIndex, `reflectionTracker`,
  `failureCounts` (new Map), `lockedCalls` (new Set), `idempotency` (new Map),
  `transcriptLength`, `persistedTranscriptLength`, `gridStore` (deep clone),
  `lastReflectionResolved`, `toolNameCache`, and a persistence `checkpoint`.
- **source-verified** `cloneGridStore` (:51-64) deep-clones each `GridFieldEntry`:
  `structuredClone(field)` preserves the SoA typed arrays, `DirtyChunks` is rebuilt with its
  prototype and restored bits, thermal arrays are sliced and the zone index cache cloned.
- **source-verified** `run` is stored by reference, which is sound under the immutable-state
  discipline (`lat.md/design-decisions.md#Immutable state`): every tick replaces `session.run`
  with a new object, so the old reference is a complete reversion point for `run.state`.

## Gaps

- Not captured: `session.callIdFingerprints`, `session.harnessErrors`,
  `session.lastCommitted`, `session.snapshotCache` (only nulled by restore),
  `session.horizonEndAbsoluteDay` (readonly), and `session.telemetryId` (readonly). The first
  three are mutable and written during a batch.

## Fix

- Add `callIdFingerprints: new Map(...)`, `harnessErrors: [...session.harnessErrors]` and
  `lastCommitted: session.lastCommitted` to `SessionMutableSnapshot` and restore them (or
  document them as monotonic evidence).
