# Stage 2 — Snapshot

## Question

Does `snapshotSessionMutable` deep-clone the grid store while holding `run` by reference, and what else does it capture?

## Intended contract (docs)

`lat.md/runner-internals.md#Session snapshots and perturbation:31-35` states that "batch rollback snapshots every mutable seam" and names `snapshotSessionMutable` and `restoreSessionMutable` as the transactional-batch implementation. `lat.md/design-decisions.md#Immutable state:19-23` states engine state is treated as immutable and `FarmState` spreads into new objects instead of mutating — the premise that makes a by-reference `run` snapshot safe.

## What works

- `src/farmbench/runner/session-snapshot.ts#snapshotSessionMutable:67-99` returns a `SessionMutableSnapshot` capturing: `run` by reference (`:71`), `baitSeen`, `roundsUsed`, `reflectionRoundsUsed`, a copied `roundsByPhase` Map (`:75`), all reflection flags/day/year, a copied `reflectionTracker` pair (`:81-84`), a copied `failureCounts` Map and `lockedCalls` Set (`:85-86`), a copied `idempotency` Map (`:87`), `transcriptLength` and `persistedTranscriptLength` (`:88-89`), `gridStore: cloneGridStore(session.gridWorld.store)` (`:90`), `lastReflectionResolved`, `toolNameCache`, and a `checkpoint` from `lastCommitted ?? store.checkpointRun(runId)` (`:93-97`).
- `cloneGridEntry` (`:38-52`) preserves the `DirtyChunks` prototype, `structuredClone`s `field` and `zoneIndexCache`, and `.slice()`s both thermal arrays; `cloneGridStore` (`:55-63`) maps every key. A direct corruption probe showed all four mutated surfaces (`checksum`, `lodWarned`, `thermalUnweighted[0]`, raster digest) were restored exactly (`probe-09-full.ts`, `gridHelper`).
- `FarmRun` is an immutable record (`facade.ts#FarmRun:61-68`): `invokeToolCore:1388` builds `{...session.run, state: nextState}` on every successful step, so the snapshot's `run` reference keeps the pre-batch state even though `session.run` is reassigned. This is why work-order carry-over in `run.state` does revert (stage 7).
- The by-reference `run` is not a silent loss on the current tree: a `src/farmbench/tools/**` scan found no assignment to `state.<field>`; all handlers return new state objects.

## What is broken or missing for an AI agent

- The snapshot omits `session.harnessErrors` (declared at `dispatcher.ts:274`), even though `pushHarnessError:871-878` appends to it from `invokeToolInternal:1322` on a harness-classified failure. A harness fault produced inside a failed batch survives restore.
- The snapshot omits the scalar rollup-cache counters `version`, `hits`, `misses`, `bumps`, `lastBumpReason` (`engine/spatial/parallel/rollup-cache.ts#RollupCache:36-43`); restore clears only `entries` (`session-snapshot.ts:136`). `sessionOperatorTelemetry:524-553` reports those counters, so post-rollback telemetry can include phantom work.
- `capacityResources`, `systems`, and `expectedSystems` are session fields not present in the snapshot. No tool mutates them today, so this is a latent gap rather than an observed residue.
- `reflectionTracker.nextRevision` is deliberately restored with `Math.max` (`:116-119`), so a failed batch leaves the revision counter advanced — intentional monotonicity, but another seam that is not literally restored.

## Fix

1. Add `harnessErrorsLength` to `SessionMutableSnapshot` and truncate `session.harnessErrors` in `restoreSessionMutable`, or mark surviving faults `batchRolledBack: true` so attempt-level classification does not misread them.
2. Snapshot and restore the five `RollupCache` scalars alongside the `entries.clear()` in `restoreSessionMutable`.
3. Add a dev-only `deepFreeze(session.run.state)` before `tool.invoke` in `invokeToolCore:1308`, or capture `structuredClone(run.state)` in the snapshot, so future in-place handler mutations cannot defeat the by-reference `run` guarantee.

## Evidence citations

`src/farmbench/runner/session-snapshot.ts#snapshotSessionMutable:67-99`, `#cloneGridEntry:38-52`, `#cloneGridStore:55-63`, `#restoreSessionMutable:102-149`; `src/farmbench/runner/dispatcher.ts#invokeToolCore:1308,1388`, `#ToolSession.harnessErrors:274`, `#pushHarnessError:871-878`; `src/farmbench/engine/facade.ts#FarmRun:61-68`; `--seed 1` probe `gridHelper` (`before`/`mutated`/`restored`, `checksumRestored: "72709aeb"`, `thermalRestored: 3`).
