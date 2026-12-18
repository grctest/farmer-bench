# Stage 5 — Evidence: restored state vs pre-batch state

**Question:** does a fixed-seed probe show restored state equal to pre-batch
state except for intentional monotonic counters, with no lost or duplicated
transcript lines?

## Method and operator constraints

No probe was executed. The runner brief for this audit forbids tests, benchmarks
and long simulations and asks for static evidence in place of a `--seed 1` probe;
no live model provider was invoked. This document therefore:

1. specifies the probe that would decide the question (so it is reproducible),
2. records the static prediction for each assertion from the live-caller chain,
3. lists the evidence chain behind each prediction.

## The persona and whether it is constructible

The persona is two provider sessions against one run at a fixed seed
(`--seed 1`). Managed runs cannot express it: `createManagedRun` takes an
exclusive `run.lock` (`src/farmbench/persistence/run-directory.ts:237-262`) and the
dashboard keeps one session per run
(`src/_elysia/app/src/sessions/manager.ts:480-600`). It is constructible
in-process through the public `createSession(run, capacity, persistence)`
(`src/farmbench/runner/dispatcher.ts:409-507`) by passing the same
`SessionPersistence { runId, store }` to two sessions. That is exactly the shape
that makes the shared-checkpoint problem (HI-5) observable.

## Probe design (not run)

```
seed = '1'
run  = createRun({ seed })
store = openRunStore(...); runId = ...
A = createSession(run, undefined, { runId, store })
B = createSession(run, undefined, { runId, store })
snapA = snapshotSessionMutable(A)          // not public today
snapB = snapshotSessionMutable(B)
checksumA = gridLiveChecksum(A.gridWorld)
// force a failing batch in A:
//   - call 1: a real mutation (e.g. a tool that posts a ledger entry)
//   - call 2: a call that makes invokeBatch throw (end_day cascade guard,
//     or a store commit error)
try { await invokeBatch(A, [okCall, throwingCall]) } catch {}
// force a competing commit in B:
await invokeBatch(B, [readCall, endPhaseCall])
restoreSessionMutable(A, snapA)           // not public today
assert A.run.state hash      == pre-batch hash
assert gridLiveChecksum(A.gridWorld) == checksumA
assert A.transcript deep-equals pre-batch transcript
assert A.callIdFingerprints == pre-batch fingerprints
assert A.failureCounts >= pre-batch (monotonic) and phase-scoped
assert store checkpoint rows == pre-batch checkpoint
```

The probe cannot be written against the public API alone:
`snapshotSessionMutable`/`restoreSessionMutable` are not exported from
`src/farmbench/public/ops-runner.ts:54-67`.

## Static predictions

| Assertion | Static prediction | Evidence chain |
|-----------|-------------------|----------------|
| State hash restored | Pass (the `run` object is held by reference and engine state is immutable) | `session-snapshot.ts:71,106`; `lat.md/design-decisions.md#Immutable state` |
| Round/reflection counters restored | Pass | `session-snapshot.ts:73-80,108-115` |
| Failure counts / locks survive | Pass, but can resurrect a previous phase's lock | `session-snapshot.ts:122-134`; clears at `dispatcher.ts:1504-1505,1660-1661,1687-1688` |
| Idempotency envelopes restored | Pass | `session-snapshot.ts:87,135` |
| Transcript identical | **Fail after any trim** (lost lines or holes) | `session-commit.ts:86-109`; `dispatcher-transcript.ts:101-114`; `session-snapshot.ts:136-140` |
| `callIdFingerprints` identical | **Fail** (not captured; retry becomes `CALL_ID_CONFLICT`) | `dispatcher.ts:294,1012-1037`; absent from `session-snapshot.ts:11-35,102-160` |
| Grid entries identical | Pass for the store itself; **fail after the next tick** for pending zone deltas | `session-snapshot.ts:38-63,141-147`; `grid-tick.ts:414-490`; `crop-zone-commit.ts:1565-1634` |
| Rollup cache | Entries cleared; counters/version stale | `session-snapshot.ts:147`; `rollup-cache.ts:23-32` |
| Durable store at checkpoint | Partial: day logs/snapshots/tasks/memory/grid/transcript truncated; ledger, events, provider turns and inference requests retained | `run-store.ts:1173-1219`; `snapshot-storage.ts:142-230` |
| Posting ids not reused | **Fail**: `nextPostingSequence` is restored with the run while ledger rows remain | `ledger.ts:53-54,215-263`; `snapshot-storage.ts:166-201` |
| Two-session isolation | **Fail**: `checkpointRun`/`truncateRunAfter` are run-scoped, so A's restore deletes B's rows committed after A's checkpoint | `run-store.ts:1139-1170,1173-1219`; `session-commit.ts:55-68` |

## What the existing test suite pins (read, not run)

`tests/unit/zz-todo-v3-contracts.test.ts:227-258` is the only test of this
subsystem. It asserts the exact snapshot key set (which omits
`callIdFingerprints`/`harnessErrors`), that a `get_observation` call appends a
transcript entry, that restore brings `transcript.length` back to 0 and
`roundsUsed` back to the snapshot value. It does not exercise:

- a front trim (transcript content loss),
- grid entries, rollup cache or pending zone deltas,
- the store checkpoint/truncate path,
- failure-count monotonicity or lock survival,
- `callIdFingerprints`,
- two sessions on one store.

## Verdict

The evidence required by the prompt cannot be produced as a passing probe:
the restore path is not reachable from production code
(`invokeBatch` never calls it), and the assertions that would fail are exactly
the ones the prompt names (transcript exactness, fingerprint restoration, grid
pending state, durable checkpoint coherence). The static chain is sufficient to
show the contract is not met today; a probe would add observed output but not a
different conclusion.
