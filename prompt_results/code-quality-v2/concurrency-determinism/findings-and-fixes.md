# Findings and fixes — concurrency determinism

Severity-ranked; all fixes are prose proposals, none applied. **[S]** source-verified, **[R]** runtime-probed.

## F1 — High **[S][R]** `createSession` mutates shared run state outside the semaphore

**Location**: `src/farmbench/runner/dispatcher.ts#createSession` (lines 374-385) writes `run.state.extendedSystems.marketRhythm` in place; semaphore admission lives in `src/farmbench/season/orchestration.ts:222-228` and covers provider calls only.

Runtime probe: `createSession mutates run.state: true` (canonicalHash changes). Two sessions built from the same `FarmRun` therefore share a mutated object; a canonical hash taken before the mutation can disagree with one taken after. This is the concrete way a scheduling decision can leak into a hash.

**Fix**: make `createSession` clone `run` and `run.state` before applying defaults (e.g. `const sessionRun = { ...run, state: { ...run.state, extendedSystems: { ...extended, marketRhythm: ... } } }`) so each session owns its seam. Keep the default values identical. Re-run seed-1 determinism probes and `tests/unit/zz-todo-v3-contracts.test.ts`. Do not enable `canonicalHashCached`'s subtree cache (see hot-path audit F2) until this lands.

## F2 — Medium **[S][R]** "Bit-identical" wording does not hold across worker counts ≥2

**Location**: `src/farmbench/engine/spatial/parallel/kernels.ts#referenceNightClose` comment (lines 58-61) says the fallback is bit-identical to the sharded path's sorted merge; `tests/unit/parallel-determinism.test.ts:52-66` compares only `checksumScalar` (6 dp); `lat.md/validity.md#Performance profile evidence` repeats the bit-identical claim for the 0/1 pair.

Runtime probe: 0 vs 1 workers raw-equal; 2/4/8 workers differ by ~1e-16 while 6-dp checksums agree. Under `lat.md/testing.md#Determinism and parallelism`'s 6-dp contract this is acceptable — the finding is about the unqualified wording, not a hash failure.

**Fix**: scope the claim in `kernels.ts`, `lat.md/spatial-internals.md#Parallel determinism and caching`, and `lat.md/validity.md#Performance profile evidence` to the 0/1 pair; state that ≥2 workers are held to 6-dp checksum parity. Optionally add a raw-equality assertion for `nightCloseSync` vs `nightCloseShardedInline`. No engine math change.

## F3 — Low **[S]** `snapshotSessionGrid` iterates the grid store unsorted

**Location**: `src/farmbench/runner/session-commit.ts#snapshotSessionGrid` (lines 28-43) iterates `session.gridWorld.store.values()` in Map insertion order.

`gridLiveChecksum` sorts keys before hashing (source-verified), so telemetry is order-independent, but the snapshot *record array* order follows insertion. No consumer was found that hashes the array directly; flagged so a future seal over that array does not inherit scheduling order.

**Fix**: sort `[...store.entries()]` by key before building `records`. Pure ordering change with no value change; add a test that two insertion orders produce the same array.

## F4 — Info **[S]** Semaphore, checkpoint arithmetic, and snapshots are correct

FIFO wake, idempotent release, abort-splice, `Math.max` checkpoint merge, exact transcript slice/drop arithmetic, and full mutable-seam snapshot/restore all match `lat.md/runner-internals.md`. No fix. `node_modules/.bin/lat check` passed; full gates were blocked by unrelated parallel-work issues (see `step-5-validation.md`).
