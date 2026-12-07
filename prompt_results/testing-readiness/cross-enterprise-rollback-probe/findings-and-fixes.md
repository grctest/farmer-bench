# Findings and fixes

Ranked by severity. No defects were found in the cross-enterprise rollback path.

**Finding counts: Critical 0, High 0, Medium 0, Low 0.**

## Observations (not findings)

These are intentional behaviors, documented in `lat.md/runner-internals.md#Session snapshots and perturbation`. They are recorded so a reviewer does not mistake them for rollback gaps.

### OBS-1: Guard counters are monotonic across rollback

- Severity: observation
- Evidence class: source-verified
- File/symbol: `src/farmbench/runner/session-snapshot.ts#restoreSessionMutable:122-134`
- Why: a failed batch must not erase the strikes that just earned the 3-strike
  `LIMIT_REACHED` lock.
- Not a fix: changing it would let repeated failing batches evade the lock.

### OBS-2: One round is charged after restore

- Severity: observation
- Evidence class: source-verified
- File/symbol: `src/farmbench/runner/dispatcher.ts#invokeBatch:1728-1735`
- Why: bounds retries by the phase round budget.
- Not a fix: removing it would make retry unbounded.

### OBS-3: `harnessErrors` is not part of the snapshot

- Severity: observation
- Evidence class: source-verified
- File/symbol: `src/farmbench/runner/session-snapshot.ts#SessionMutableSnapshot:11-35`
- Why: harness faults are diagnostic evidence (`core/errors.ts#appendHarnessFault`) and
  are deliberately retained for attempt classification rather than rolled back. They do
  not affect farm state, ledger, transcript or idempotency.
- Optional hardening (would be a Low if treated as a defect): include the bounded
  `harnessErrors` array in the snapshot if strict "no evidence from a failed batch"
  semantics are ever required.

## Positive regression scenario

A batch of two calls where the first mints inventory and the second is rejected:
the run state, transcript length and idempotency map equal the pre-batch values, the
returned first envelope is `VALIDATION_ERROR`/`ROLLED_BACK`, and a fresh-key retry
succeeds once.

## Negative regression scenario

A batch where every call succeeds must commit all calls and charge exactly one round;
the rollback path must not trigger. Additionally, three repeated failing batches must
still reach the `LIMIT_REACHED` lock despite per-batch rollback (guards are monotonic).
