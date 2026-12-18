# Stage 3 — Monotonic counters and the 3-strike lock

**Question:** do failure counts and locked calls stay monotonic so the 3-strike
lock survives a restore?

## Contract from the docs

`lat.md/runner-internals.md#Session snapshots and perturbation`:

> Restore deliberately makes failure counts and locked calls monotonic — a
> failed batch must not erase the strikes that just earned the 3-strike
> `LIMIT_REACHED` lock.

`lat.md/tools.md#Dispatcher sessions` describes the guard: a canonical-hash
failure key and three-strike lock on identical failing calls (`LIMIT_REACHED`
with `lockedUntilPhase: 'next phase'`), so object-key insertion order cannot evade
the lock.

## What works

1. **The merge is monotonic per key.** `restoreSessionMutable` walks the live
   `failureCounts`, raises the snapshot's value to the larger count, unions
   `lockedCalls` into the snapshot set, and only then assigns
   (`src/farmbench/runner/session-snapshot.ts:122-134`). A strike earned during
   the failing batch cannot be erased.
2. **The failure key is canonical.** `failureKey` is
   `` `${name}:${canonicalHash({ args: canonicalFailureArgs })}` ``
   (`src/farmbench/runner/dispatcher.ts:1145`), and the pre-handler guard checks
   `currentFailureCount >= 2` before admitting a third identical call
   (`1328-1344`). Unknown tools use the same key and increment before returning
   `UNKNOWN_TOOL` (`1149-1176`).
3. **Post-call accounting is symmetric.** A non-ok envelope increments the count
   and adds the lock at 3 (`1700-1704`); an ok envelope deletes the count
   (`1705-1707`).
4. **Locks are visible.** `sessionOperatorTelemetry` publishes
   `phaseLocks` with `clearingPhase`/`expectedRecoveryTick`
   (`src/farmbench/runner/dispatcher.ts:611-663`, `146-155`), and
   `get_observation` carries it (`1644-1649`).
5. **Phase advance clears both maps deliberately**
   (`src/farmbench/runner/dispatcher.ts:824-827`, `1504-1507`, `1660-1663`,
   `1687-1690`), so `lockedUntilPhase: 'next phase'` is truthful in the normal
   path.

## What is broken or missing

### 3.1 Restore can resurrect a lock from a previous phase

The monotonic merge is unconditional: it never compares the phase the snapshot
was taken in with the current phase. A batch may advance the phase (its last call
may be `end_phase`/`end_day`, `src/farmbench/runner/dispatcher.ts:1770-1784`), and
that advance clears `failureCounts`/`lockedCalls`. If the batch later fails and a
rollback runs, the pre-batch counts and locks are merged back into the *new*
phase:

- snapshot: `failureCounts = { "spray:f...": 2 }`, `lockedCalls = {}`;
- batch: `end_phase` clears both, then a later call fails once;
- restore: `max(2, 1) = 2` is restored, so the next identical call is rejected
  `LIMIT_REACHED` in a phase where only one failure occurred, and
  `phaseLockRecovery` (`src/farmbench/runner/dispatcher.ts:146-155`) reports a
  clearing phase derived from the *new* clock.

The documented contract says "monotonic within a phase" (comment at
`src/farmbench/runner/session-snapshot.ts:122-124`), but nothing enforces the
phase boundary. With a persistent store, a restore can also resurrect a lock
whose failure rows were committed in an earlier phase.

### 3.2 Snapshot maps are adopted, not copied

After restore, `session.failureCounts === snapshot.failureCounts` and
`session.lockedCalls === snapshot.lockedCalls` (`session-snapshot.ts:133-134`).
Further strikes mutate the stored snapshot, so a second restore of the same
snapshot is not a restore to the original state (it keeps the later strikes by
design, but it also cannot distinguish them).

### 3.3 `roundsByPhase` is restored exactly, not monotonically

`roundsByPhase` is captured with `new Map` (`session-snapshot.ts:75`) and
assigned back wholesale (`110`). That is correct for a rollback (rounds spent by
the failed batch should be forgotten), but it is inconsistent with the
monotonic treatment of the adjacent failure counters and with the fact that a
phase advance inside the batch already reset the live round counters. There is
no documented rule for which counters are monotonic (failure/lock) and which are
reverted (rounds).

## How to fix

1. Record the snapshot phase (`snapshotPhaseFor` already exists,
   `src/farmbench/runner/session-snapshot.ts:163-168`) in `SessionMutableSnapshot`,
   and in restore only apply the monotonic merge when
   `snapshotPhase === sessionPhase(session)`; otherwise clear the restored
   counts (the phase they belonged to is over).
2. Add an explicit assertion after restore: for every locked key,
   `failureCounts.get(key) >= 3` or document that a lock may exist at count 2
   (the guard adds the lock when it sees the third attempt).
3. Copy the maps on restore (`new Map(...)`, `new Set(...)`) and document the
   one-shot or reusable contract of a snapshot.
4. Add a table to `lat.md/runner-internals.md#Session snapshots and perturbation`
   naming each counter's policy: reverted (`roundsUsed`, `roundsByPhase`,
   `idempotency`), monotonic (`failureCounts`, `lockedCalls`,
   `reflectionTracker.nextRevision`), invalidated (`snapshotCache`).
