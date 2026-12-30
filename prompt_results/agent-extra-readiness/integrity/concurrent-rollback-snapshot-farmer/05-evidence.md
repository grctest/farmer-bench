# Stage 5 — Evidence, concurrency and invariants

Does a fixed-seed probe show restored state equal to pre-batch state except for intentional
monotonic counters, with no lost or duplicated transcript lines? Do two contending sessions
commit in a stable order and does the restored state pass the invariant hub?

## Contract

- `lat.md/runner-internals.md#Session snapshots and perturbation` — rollback restores every
  mutable seam, keeps strikes monotonic, clears the roll-up cache.
- `lat.md/runner-internals.md#Concurrency and commit helpers` — `ProviderSemaphore` grants slots
  FIFO and is abort-safe; `commitSessionPhase` trims the transcript tail to 5,000 entries and
  adjusts `persistedTranscriptLength` by the same drop (no lost/duplicated lines).
- `lat.md/invariants.md#Invariant hub` — `assertStateInvariants` is the gate state must pass
  after restore.

## Fixed-seed evidence (`--seed 1`, `probes/probe-rollback.seed1.out`)

Seed 1, realism defaults, one committed phase (`tick 1`, checksum `b657016d`), then a mixed batch
of `[file_log_entry, no_such_tool_xyz]`:

| Observation | Value |
|---|---|
| Batch results | `[true, false]`, codes `["OK","NOT_FOUND"]` |
| Log entry after batch | 1 — success **survived** the failing sibling (no rollback) |
| State hash changed by batch | `true` |
| `rolledBack` field on failure envelope | absent |
| After `restoreSessionMutable` | `stateHashMatchesPreBatch:true`, `logCountMatchesPreBatch:true` |
| Rounds | 2 after batch → 1 after restore (equal to snapshot) |
| Transcript | 3 before → 5 after batch → 3 after restore (no duplication) |
| `persistedTranscriptLength` | 1 → 1 (no drift) |
| Durable rows after commit + restore | day logs 2→1, snapshots 3→2, transcript 3→1, grid 2→1 |
| `assertStateInvariants(restoredState)` | passed (threw nothing) |
| Grid checksum after restore | equals pre-batch (`b657016d`) |
| Roll-up cache entries | 2 → 0 |

So the restore routine itself performs a near-exact rollback, with the intentional exception of
the monotonic strike counters (failure count stayed at 1 after restore). **However, no live code
path calls it**: the batch above returned `[true,false]` and the successful `file_log_entry`
remained in state, transcript and idempotency until the probe called
`restoreSessionMutable` manually.

## Semaphore and commit order (`runtime-probed`)

- `src/farmbench/runner/semaphore.ts#ProviderSemaphore` with limit 1: acquire A, queue B,
  release A → order `["A","B"]` (FIFO); held slot count consistent; `waiting` exposed.
- Two sessions created from the same seed get separate `gridWorld`, `store` and `rollupCache`
  instances (`separateGridWorlds/Stores/RollupCaches:true`), so contending sessions cannot leak
  raster state into each other.
- `commitSessionPhase` (`src/farmbench/runner/session-commit.ts:77`) slices from
  `persistedTranscriptLength`, commits, then trims over `MAX_TRANSCRIPT_ENTRIES` (5,000) and
  subtracts the same `drop` from `persistedTranscriptLength` — arithmetic verified by reading the
  function; the seed-1 probe confirms no duplication or loss at small lengths.
- The season creates one `ProviderSemaphore` per provider
  (`src/farmbench/season/orchestration.ts:294`), so the cap is per provider, not per run.

## What works

- Concurrency primitive is correct and abort-safe; session grid worlds are isolated.
- Invariant hub passes after a restore of seed-1 state.
- Durable checkpoint truncation is exact (`truncateRunAfter` returns the store to the pre-batch
  row counts).
- Transcript length arithmetic in `commitSessionPhase` preserves exactness.

## What is broken or missing

- **No live rollback**: the probe had to call `restoreSessionMutable` itself; a mixed failing
  batch kept the successful sibling's state mutation. The prompt's core contract ("a failing
  transactional batch must restore every mutable seam") is therefore not met.
- A batch that commits a phase can trim the transcript before restore; because restore only
  assigns `transcript.length`, dropped head entries cannot be restored (length-only restore).
- `harnessErrors` and `callIdFingerprints` from the failed batch survive restore (see
  [02-mutable-seam-coverage.md](02-mutable-seam-coverage.md)).

## Limitations

A full 365-day live dispatcher year (~9 s per simulated day) was not executed. Short
`--seed 1` probes plus source verification and the existing seed-1 reference tooling
(`scripts/reference-year.ts`, `realism/bench/bench.json`) were used instead. No claim about
year-length behaviour relies on an unrun long simulation.

