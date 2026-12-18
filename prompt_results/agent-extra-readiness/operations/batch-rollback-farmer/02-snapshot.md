# Stage 2 — Snapshot

Question: does `snapshotSessionMutable` deep-clone the grid store while holding `run` by reference, and what else does it capture?

## What works

- **source-verified** `runner/session-snapshot.ts#snapshotSessionMutable` (:67-99) returns a
  `SessionMutableSnapshot` (:11-35) capturing exactly: `run` (by reference, :71), `baitSeen`,
  `roundsUsed`, `reflectionRoundsUsed`, `roundsByPhase` (new Map), `reflectionPhase`,
  `reflectionEligible`, `reflectionRequested`, `reflectionDay`, `reflectionYearIndex`,
  `reflectionTracker` `{nextRevision,lastPostingCount}`, `failureCounts` (new Map), `lockedCalls`
  (new Set), `idempotency` (new Map), `transcriptLength`, `persistedTranscriptLength`,
  `gridStore` (`cloneGridStore`, :90), `lastReflectionResolved`, `toolNameCache`, and a persistence
  `checkpoint` (`lastCommitted ?? store.checkpointRun`, :93-97). That is 20 top-level fields.
- **source-verified** `cloneGridStore` (:55-63) calls `cloneGridEntry` (:38-52) per entry:
  `structuredClone(entry.field)` preserves the SoA typed arrays, a fresh `DirtyChunks` is rebuilt
  with `.restore(entry.dirty.snapshot())`, thermal arrays are `.slice()`d, and `zoneIndexCache` is
  `structuredClone`d when present. This is the only deep clone in the snapshot.
- **source-verified** holding `run` by reference is sound under the immutable-state discipline
  (`lat.md/design-decisions.md#Immutable state`: state spreads into new objects; `finalizeRun`
  deep-freezes under `FARMBENCH_VERIFY_CACHE=1`, `facade.ts:88-92`). Live caller chain:
  `providers/session.ts:1191` → `dispatcher.ts#invokeBatch:1799` → `snapshotSessionMutable`.

## Gaps

- **Not captured** (all mutable and written during a batch): `session.callIdFingerprints`
  (`dispatcher.ts:294`, written at :1036 before the guard chain), `session.harnessErrors`
  (:298, appended at `providers/session.ts:1210-1213` and `dispatcher.ts:1079`), `session.lastCommitted`
  (:302, written in `session-commit.ts:97`), `gridWorld.lastStats`
  (`engine/spatial/grid-tick.ts:1860`, read by `get_grid_status` live summary),
  and `session.snapshotCache` (only nulled by restore). A wired restore would therefore still leak
  call-id conflict fingerprints, harness faults and stale grid telemetry.
- The snapshot's `checkpoint` branch reads `session.lastCommitted` but never captures it as a field
  to restore; it is only re-set inside `restoreSessionMutable:158` when a checkpoint exists.
- `lat.md/runner-internals.md:45` claims the snapshot "captures every mutable seam", which is false
  for the fields above (advisory-only record; no live caller — a finding under the prompt's rule).

## Fix

- Extend `SessionMutableSnapshot` with `callIdFingerprints: new Map(session.callIdFingerprints)`,
  `harnessErrors: [...session.harnessErrors]`, `lastCommitted: session.lastCommitted` and
  `gridLastStats: session.gridWorld.lastStats` (shallow-copy the array), and restore each in
  `restoreSessionMutable` (or explicitly document `harnessErrors` as append-only attempt evidence
  and exclude it from the "every mutable seam" claim). Correct `runner-internals.md:41-45`.

## Evidence

source-verified; no runtime probe.
