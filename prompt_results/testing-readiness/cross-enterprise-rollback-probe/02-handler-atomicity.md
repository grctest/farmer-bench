# 02 - Handler atomicity and snapshot seams

Prompt criterion: atomic undo of state, ledger, transcript and idempotency keys,
including grid-map seams.

## Per-handler atomicity holds

`invokeToolCore` (`src/farmbench/runner/dispatcher.ts` 1084-1524) invokes the
handler once (`tool.invoke`, 1556) and receives a complete replacement state.
Before the state is adopted:

- handler exceptions are classified (`classifyToolError`, 1558-1574) and the
  session keeps its old state;
- for non-read-only calls, `assertStateInvariants(nextState)` and
  `assertNoCatalogReferences(nextState, catalog)` run (1620-1625); a failure
  returns `VALIDATION_ERROR` with reason `INVARIANT_VIOLATION` and drops the
  candidate state;
- `session.run` is assigned only afterwards (1695).

Ledger postings live inside the returned `FarmState`, so a rejected handler
cannot leave a ledger half-posting. The runtime probe confirmed this: the failed
`plant_field` returned `VALIDATION_ERROR` and did not change cash or NAV; the
earlier successful call in the same batch did.

One residual contract gap: the dispatcher commits `result.state` even when
`result.code` is a rejection. It relies on every handler returning the input
state unchanged on rejection, which is a convention, not an enforced check.

## Snapshot seam audit

`SessionMutableSnapshot` (`session-snapshot.ts` 11-35) captures:

| Seam | Captured | Restored |
|---|---|---|
| `run` (state + catalog identity) | yes | yes (object reference) |
| `baitSeen`, round counters, `roundsByPhase` | yes | yes |
| reflection phase/day/year/flags, tracker revisions | yes | yes (revision is monotonic) |
| `failureCounts`, `lockedCalls` | yes | yes (monotonic by design) |
| `idempotency` map | shallow copy | yes |
| transcript length, persisted length | yes | yes |
| grid store (deep clone incl. `DirtyChunks`) | yes | yes |
| roll-up cache | no (cleared on restore) | cleared |
| `lastReflectionResolved`, `toolNameCache` | yes | yes |
| durable checkpoint | yes (`lastCommitted` or `checkpointRun`) | yes (`truncateRunAfter`) |

Missing from the snapshot even though calls mutate them:

- `callIdFingerprints` - written by `rememberRawCallId`/`invokeToolDispatch`
  (`dispatcher.ts` 1012-1038). After a rollback a retried `callId` with different
  arguments would be rejected as `CALL_ID_CONFLICT` although the first use was
  undone.
- `harnessErrors` - appended by `pushHarnessError` (1074-1080); a rolled-back
  harness fault would remain as attempt evidence.
- `gridWorld.lastStats` - mutable diagnostics on `GridWorld`
  (`grid-tick.ts` 340-346).
- `lastCommitted` - restore overwrites it only when the snapshot has a
  checkpoint; otherwise the post-failure value can survive.
- `snapshotCache` - restore sets it to `null`, which is safe but forces a
  recompute.

These are latent while `restoreSessionMutable` has no production caller, but
they matter if rollback is re-enabled.
