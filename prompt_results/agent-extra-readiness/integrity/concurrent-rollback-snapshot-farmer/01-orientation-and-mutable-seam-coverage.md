# Stages 1-2 - Orientation and mutable seam coverage

Lens: do status tools disclose session limits and failing-batch risk, and does
`restoreSessionMutable` restore every mutable seam?

## Stage 1 - Orientation

**What the agent sees.** `sessionOperatorTelemetry`
(`src/farmbench/runner/dispatcher.ts:572-645`) is attached to observations and reports
`phase`, `roundsUsed`, `roundsLeft`, `toolCallCounts`, `errorCodeCounts`, queued/unfinished
work-order ids, `capacityResources`, `transcriptLength`, active/impending `phaseLocks` with
their clearing phase and tick, plus spatial/roll-up evidence. `phaseLocks` is the failing-batch
risk view: it lists the tools with accumulated failures and the recovery metadata from
`phaseLockRecovery`.

**Verdict.** Works: a failing batch's risk (three-strike locks) and the session limits are
disclosed before more calls.

## Stage 2 - Mutable seam coverage

`SessionMutableSnapshot` (`session-snapshot.ts:11-35`) captures:
`run`, `baitSeen`, `roundsUsed`, `reflectionRoundsUsed`, `roundsByPhase`, the reflection flags
and day/index, `reflectionTracker`, `failureCounts`, `lockedCalls`, `idempotency`,
`transcriptLength`, `persistedTranscriptLength`, `gridStore`, `lastReflectionResolved`,
`toolNameCache` and `checkpoint`.

`restoreSessionMutable` (`:101-160`) reassigns each of those, max-merges the guard counters,
truncates the transcript and restores the grid and store checkpoint.

**Fields checked and found non-mutable or intentionally retained:**

- `capacityResources` - only read after construction (no assignment in `src/farmbench`;
  `phaseCapacity` is pure, `engine/scheduler/capacity.ts:476-...`). Not a missing seam.
- `harnessErrors` - intentionally retained across rollback (see CR-03).
- `snapshotCache` - reset to null on restore (`:149`), correct.
- `systems` / `expectedSystems` / `horizonEndAbsoluteDay` / provenance fields - immutable.

**Gap (CR-01).** `run` is stored by reference (`:71`) and restored by reference (`:106`). The
rollback is exact only while `FarmState` is immutable; a handler that mutated a nested state
object in place would already be reflected in the snapshot. The dispatcher and handlers traced
return new objects, so this is a latent precondition, not a live bug - but it is not documented
or enforced in the snapshot contract.

**Verdict.** Coverage is complete for the documented mutable seams.
