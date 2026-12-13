# Verification

## What was verified (source-verified by direct file reads)

- `src/farmbench/engine/facade.ts:408-449` - `stateHash` is uncached `canonicalHash`; `snapshot` uses it; `navSnapshot` caches NAV by state identity and re-verifies only under `FARMBENCH_VERIFY_CACHE=1`.
- `src/farmbench/core/canonical.ts:1-215` - domain-prefixed `canonicalHash`; identity-keyed `canonicalStringifyCached`; `canonicalHashCached`; opt-in cache verification (`:120-131`).
- `src/farmbench/persistence/snapshot-storage.ts:62-107` - one uncached serialization for JSON and digest; `SELECT`-then-reuse on `(run_id, tick, state_hash)`; grid/task/memory writes skipped on reuse.
- `src/farmbench/persistence/snapshot-storage.ts:142-350` - ledger/event watermarks, per-row hash verification, `parseSnapshotRow` `STATE_HASH_MISMATCH`.
- `src/farmbench/persistence/migrations.ts:155-204` - `grid_snapshot` primary key; non-unique `idx_state_snapshot_dedup` / `idx_day_log_dedup`.
- `src/farmbench/persistence/run-store.ts:328-350, 362-395, 821-856, 903-1039, 1042-1237` - run creation writes the opening state and first snapshot; forward migrations and backfills; opening-state verification; phase commit and day-log dedupe.
- `src/farmbench/persistence/archive.ts:111-158, 226-301, 304-371, 485-528` - WAL checkpoint, sorted root hash, rebuild-and-compare verification, bundle export/import checks, root-hash validation.
- `src/farmbench/season/manifests.ts:80-121, 123-160, 186-321` - content hash, sorted seal, seal verification, lenient missing-`contentHash` read.
- `src/farmbench/engine/observe.ts:647-760` - opportunity selection; identity-keyed observation cache and its content-rich secondary key.
- `src/farmbench/providers/prompt.ts:450-682` - prompt-body cache and its length-only secondary key.
- `src/farmbench/runner/dispatcher.ts:549-557, 630-729, 1632-1653` - verified snapshot cache, envelope hash framing, verified tool-name cache.
- `src/farmbench/cli/commands/replay.ts:189-287, 290-394` - resume path, target selection, dead advance loop, hash-domain mismatch; frames path.
- `src/farmbench/runner/session-commit.ts:62-117`, `src/farmbench/runner/session-snapshot.ts:101-160`, `src/farmbench/runner/phase-advance.ts:107-226` - commit and rollback seams.
- Tests read for coverage: `tests/unit/p0-canonical-persistence.test.ts:41-176`, `tests/unit/persistence/integrity.test.ts:60-179`, `tests/unit/persistence/run-store.test.ts:60-90, 330-360`, `tests/unit/zz-todo-v3-contracts.test.ts:1059-1084`, `tests/unit/cli.test.ts:59-83`.

## What was not verified

- Runtime behavior: no test suite, full check chain, dispatcher probe, CLI run or live model provider was executed. **Runtime not re-probed.**
- Actual duplicate-row rejection under concurrency (requires a live store and two writers).
- Replay hash equality on a real sealed run directory (the source trace shows the command cannot produce a meaningful equality result).
- Grid-only mutation reachability for F-50-4.

## Environment notes

- `/workspace/farmer-bench/lat.md/remediation-state.md`, named by this prompt, does not exist on disk (only a stale parsed-cache entry under `lat.md/.cache/parsed/`). Its `Canonical state and persistence` content was read from `lat.md/persistence.md:27-35` and `lat.md/provenance-integrity.md:9-23` instead.
- `lat check` was **not** run: the batch rules forbid the full check chain, and no `lat.md/` file was edited.
- No EIO or unreadable path was encountered; no path was skipped for environment reasons.
- Fixed setup for any future probe: seed `1`, current ruleset, standard opening scenario, 365-day horizon.

## Queries used

- `stateHash|canonicalHash|navSnapshot` over `src/farmbench/engine/facade.ts` -> 447-449, 408-432, 435-443.
- `canonicalHashCached` over `src/` and `tests/` -> definition `canonical.ts:72`; tests `zz-todo-v3-contracts.test.ts:17, 1060, 1066, 1084`; no `src/` caller.
- `canonicalStringifyCached` over `src/` -> `canonical.ts:39, 74`, `public/core.ts:29`, `reflection.ts:2, 59`.
- `writeSnapshotImpl|state_hash|state_snapshot` over `src/farmbench/persistence/` -> snapshot-storage, run-store, migrations, grid-snapshots.
- `OBSERVATION_BODY_CACHE|observationCacheKey` over `src/farmbench/providers/prompt.ts` -> 484, 520, 589-620.
- `OBSERVATION_CACHE|observationCacheKey|cachedObservation` over `src/farmbench/engine/observe.ts` -> 701-760.
- `snapshotCached|verifySnapshotCache|envelopeStateHash|toolNameCache` over `src/farmbench/runner/dispatcher.ts` -> 549-557, 648-681, 1632-1653.
- `runReplayResume|--until-day|run_replay_resume` over `src/` and `tests/` -> only `replay.ts` and argument-validation tests.

## Evidence summary

| Finding | Evidence class | Confirmed by |
| --- | --- | --- |
| F-50-1 replay equality can never verify | source-verified | `replay.ts:215-252` vs `snapshot-storage.ts:72-73` |
| F-50-2 observation caches escape verify flag | source-verified | `observe.ts:701-760`, `prompt.ts:484,589-620` |
| F-50-3 non-unique dedupe indexes | source-verified | `migrations.ts:199-202` |
| F-50-4 dedupe skips grid writes | source-verified | `snapshot-storage.ts:77-105`, `migrations.ts:155-190` |
| F-50-5 doc drift | source-verified | `lat.md/persistence.md:35` vs `facade.ts:447-449` |
| F-50-6 dead cached hash / duplicate framing | source-verified | `canonical.ts:72-76`, `dispatcher.ts:648-652` |
| F-50-7 missing contentHash accepted | source-verified | `manifests.ts:118, 272, 306-316` |
