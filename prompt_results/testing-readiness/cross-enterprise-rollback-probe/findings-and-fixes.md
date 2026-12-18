# Findings and fixes - cross-enterprise rollback probe

Severity-ranked. No guard weakened, no fixture edited, no source changed.

## F1 - HIGH (contract): fresh-key retry of a partially failed batch double-applies

- Evidence: runtime-probed (seed 1 play session), plus
  `src/farmbench/runner/dispatcher.ts#idempotencyKey` (922-940) and
  `#invokeBatch` (1766-1858).
- Where: `invokeBatch` applies each call independently and caches only
  successful envelopes under `content:<callId>:<digest>`; a retry with a new
  `callId` re-executes every call.
- Why it matters: the prompt's "guaranteed retry" criterion is not met. An agent
  that retries a failed batch with regenerated call ids repeats the already
  applied draws. Probe: `borrow_operating_line(100000)` applied twice across two
  batches, debt `0 -> 100,000c -> 200,000c`.
- Fix: on a batch containing a rejection, return the surviving successful
  envelopes with a stable receipt the caller can replay, or key retries by a
  batch id instead of per-call ids; alternatively reject a retry whose call set
  overlaps already-applied effects. Add a regression: one batch with a
  successful money call and a rejected call, retried with fresh call ids, must
  not increase debt twice.

## F2 - MEDIUM (documentation): `runner-internals` still promises transactional batches

- Evidence: source-verified (`dispatcher.ts` 1799 snapshot, 1812-1822 loop, no
  restore) + committed-artifact.
- Where: `lat.md/runner-internals.md#Session snapshots and perturbation`
  (41-45) says `snapshotSessionMutable`/`restoreSessionMutable` "implement
  transactional batches" and describes rollback semantics;
  `lat.md/tools.md#Dispatcher sessions` (21) and `CHANGELOG.md` (35) already say
  there is no batch-level rollback.
- Why it matters: two authoritative docs disagree about whether a failed batch
  undoes earlier calls. Operators and agents will design retries around the
  wrong contract.
- Fix: rewrite the `runner-internals` section to the independent-application
  contract, note that the snapshot is bookkeeping for cache/round accounting,
  and mark `restoreSessionMutable` as test-only or remove the re-export.

## F3 - LOW (latent): rollback helper misses mutable session seams

- Evidence: source-verified.
- Where: `src/farmbench/runner/session-snapshot.ts#snapshotSessionMutable`
  (11-35, 67-99) does not capture `callIdFingerprints`, `harnessErrors`,
  `gridWorld.lastStats` or `lastCommitted`; restore (102-160) leaves them at
  their post-failure values.
- Why it matters: if rollback is ever re-enabled, a retried `callId` with
  different arguments would be rejected as `CALL_ID_CONFLICT` after an undone
  attempt, harness faults from a rolled-back call would still fail the attempt,
  and the committed watermark could be stale.
- Fix: add those fields to `SessionMutableSnapshot` and restore them (keep
  `failureCounts`/`lockedCalls` monotonic deliberately). Regression: snapshot,
  mutate `callIdFingerprints`, restore, assert the map is back to the snapshot.

## F4 - INFO: dead failure metadata

- Evidence: source-verified.
- Where: `ToolFailureData` declares `rolledBack?: boolean` and
  `failedIndex?: number` (`dispatcher.ts` 369-370); nothing produces them.
- Fix: remove them, or populate them if a batch transaction is reintroduced.
