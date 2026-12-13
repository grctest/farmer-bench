# Findings and fixes

Ranked by severity. Evidence class for every finding: **source-verified** (direct reads of the cited files). Runtime not re-probed. No finding changes NAV or the score formula.

Summary: Critical 0 / High 1 / Medium 1 / Low 5.

## F-50-1 - High - `replay --resume` equality check can never verify replay determinism

- File/symbol: `src/farmbench/cli/commands/replay.ts#runReplayResume` (lines 189-287; compare at 249-252, target at 234-240, resume at 215-220).
- Why:
  1. **Hash-domain mismatch.** `resumedStateHash` is facade `stateHash` = `canonicalHash` (domain prefix `farmbench-canonical-json-v1\0`, `src/farmbench/core/canonical.ts:56-64`), while `uninterruptedStateHash` is the snapshot row's `state_hash`, written as bare `sha256HexUtf8(canonicalStringify(state))` (`src/farmbench/persistence/snapshot-storage.ts:72-73`, re-derived in `parseSnapshotRow` at `:335-349`). With `--until-day`, `equal` is always `false`; `--strict` always exits 1.
  2. **Dead advance loop.** The session resumes at `snapshots.at(-1)` (the newest snapshot) but the target is the newest snapshot at or before `--until-day`, so `targetTick <= resumeAt.tick` and the `while` at `:242-248` never runs. Without `--until-day` both sides hash the same state, so `equal` is always `true`. Neither case can detect divergence.
- Exact fixes:
  - Compare like-for-like: either `sha256HexUtf8(canonicalStringify(session.run.state))` against `target.stateHash`, or `stateHash(session.run.state)` against `stateHash(target.state)` (the target state is available from `readSnapshotStates`).
  - Resume from the snapshot at or before the target (or from the opening state via `readOpeningState`) before advancing to `targetTick`, so the loop actually replays phases.
  - Add a regression test: a run with two snapshots, resume to the earlier day, assert `equal: true`; then perturb the replay input and assert `equal: false` with exit 1 under `--strict`. No such test exists (`tests/unit/cli.test.ts:59-83` covers only argument validation).
- Positive scenario: identical replay to a prior snapshot reports `equal: true`.
- Negative scenario: a changed replay input reports `equal: false` and strict exits 1.

## F-50-2 - Medium - Observation caches are identity-keyed and escape `FARMBENCH_VERIFY_CACHE`

- Files/symbols: `src/farmbench/engine/observe.ts#cachedObservation` (`OBSERVATION_CACHE`, 701-760) and `src/farmbench/providers/prompt.ts#buildDayPrompt` (`OBSERVATION_BODY_CACHE`, 484, key at 589-605, render at 606-620).
- Why: both caches are keyed by the state object identity (plus a secondary key) and assume immutable updates. Unlike the canonical cache (`canonical.ts:120-131`), NAV cache (`facade.ts:408-432`), dispatch snapshot cache (`dispatcher.ts:549-557`, `:655-681`) and tool-name cache (`dispatcher.ts:1632-1653`), they never consult `isCacheVerificationEnabled()`. An in-place mutation of the same state object therefore returns a stale observation or prompt body with no error - exactly the adversarial case this prompt specifies. The prompt-body key also omits `rounds`, `navCents`, transcript content (lengths only) and the observability seed, all of which feed the rendered view.
- Exact fix: in `cachedObservation`, when `isCacheVerificationEnabled()` is true, either bypass the cache or add a `canonicalHash(state)` component to `observationCacheKey`. In `buildDayPrompt`, make the content-hash branch of `observationCacheKey` mandatory under the verify flag (it already exists behind `options.promptContentHash === true`, `:594-604`), or set `useCache = false` under the flag. Add a regression: under `FARMBENCH_VERIFY_CACHE=1`, mutate a nested field in place and assert the rebuilt observation/prompt reflects it.
- Positive scenario: mutated state yields a different observation body.
- Negative scenario: unchanged state yields byte-identical prompt text.

## F-50-3 - Low - Dedupe indexes are not `UNIQUE`; uniqueness is application-level only

- Files/symbols: `src/farmbench/persistence/migrations.ts` (`idx_state_snapshot_dedup`, 199-200; `idx_day_log_dedup`, 201-202), `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` (77-82), `src/farmbench/persistence/run-store.ts#appendDayLogImpl` (1221-1236).
- Why: both dedupe paths are a `SELECT` followed by an `INSERT` with no database constraint. Two writers that bypass the run-directory lock (or a future writer that forgets it) can insert duplicates and mint duplicate derived timeline ids. The single-writer run directory is the only real guarantee, and it is not stated as the invariant in the schema.
- Exact fix: add migration v11 that first removes existing duplicates (`DELETE FROM state_snapshot WHERE id NOT IN (SELECT MIN(id) FROM state_snapshot GROUP BY run_id, tick, state_hash)`, analogous for `day_log`) and then creates `UNIQUE INDEX idx_state_snapshot_dedup ON state_snapshot (run_id, tick, state_hash)` and `UNIQUE INDEX idx_day_log_dedup ON day_log (run_id, tick, phase, payload_json)`; change both inserts to `INSERT ... ON CONFLICT DO NOTHING` and read the surviving id. If the run lock is the intended guarantee, document that explicitly in `lat.md/persistence.md`.
- Positive scenario: two concurrent identical commits yield one row and one timeline id.
- Negative scenario: two different states at the same tick still insert two rows.

## F-50-4 - Low - Snapshot dedupe identity excludes grid truth and skips grid/task/memory writes on reuse

- Files/symbols: `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` (77-82 early return before 102-105), `src/farmbench/persistence/migrations.ts` v9 `grid_snapshot` `PRIMARY KEY (snapshot_id, field_id)` (155-190).
- Why: `(run_id, tick, state_hash)` identifies a `FarmState`, but grid truth deliberately lives outside `FarmState` ("Grid truth lives outside FarmState", `migrations.ts:161-163`; `lat.md/persistence-formats.md#Grid snapshots`). If the same state is re-committed at the same tick with newer grid snapshots, the reused row keeps the old grid rows and the new ones are silently dropped (a re-insert would instead hit the `(snapshot_id, field_id)` primary key). Reachability requires a grid change without a `FarmState` change at one tick; the grid tick normally returns a new state (`src/farmbench/engine/spatial/grid-tick.ts:1361-1362`), so this is a structural gap rather than a demonstrated live path.
- Exact fix: include a grid digest (e.g. `gridLiveChecksum`) in the dedupe identity, or when reusing a row upsert `grid_snapshot` rows with `ON CONFLICT (snapshot_id, field_id) DO UPDATE`. Tasks/memory are state-derived and can stay write-once.
- Positive scenario: a re-commit with changed grid updates the grid rows for the same snapshot id.
- Negative scenario: an identical re-commit writes nothing new.

## F-50-5 - Low - `lat.md/persistence.md` contradicts the implemented `stateHash`

- File: `lat.md/persistence.md:35` ("`stateHash` delegates to `canonicalHashCached`") versus `src/farmbench/engine/facade.ts:447-449` (`canonicalHash`) and `lat.md/design-decisions.md:35` (correct statement). `lat.md/provenance-integrity.md:13` also frames `canonicalHashCached` as an active immutable-path API, though the only production consumer of the cached serializer is `src/farmbench/runner/reflection.ts:59`.
- Why: a reader could believe in-place mutation is covered by the subtree cache when the primary hash path deliberately bypasses it.
- Exact fix: replace the sentence with "`stateHash` uses the uncached `canonicalHash`, deliberately bypassing the identity-keyed subtree cache so an in-place mutation cannot yield a stale digest; `canonicalHashCached` has no production caller."

## F-50-6 - Low - Dead cached-hash API plus a duplicated hash framing

- Files/symbols: `src/farmbench/core/canonical.ts#canonicalHashCached` (72-76), `src/farmbench/runner/dispatcher.ts#envelopeStateHash` (648-652).
- Why: `canonicalHashCached` has no caller in `src/farmbench` (only `tests/unit/zz-todo-v3-contracts.test.ts:1059-1067` imports it directly; it is not in `src/farmbench/public/core.ts`). Separately, `envelopeStateHash` re-implements the `canonicalHash` framing by hand (`farmbench-canonical-json-v${CANONICAL_VERSION}\0...`); it is byte-identical today but silently diverges if the domain framing changes. (Correction to the previous run: `canonicalStringifyCached` is not dead - `src/farmbench/runner/reflection.ts:59` calls it.)
- Exact fix: remove `canonicalHashCached` (and the test import) or document it as test-only; replace the body of `envelopeStateHash` with `canonicalHash(state)` (same bytes, one source of truth).
- Positive scenario: any new caller of the removed helper fails to compile, forcing an explicit choice.
- Negative scenario: no canonical digest changes.

## F-50-7 - Low - Season manifest read accepts attempts with no `contentHash`, and the seal falls back

- Files/symbols: `src/farmbench/season/manifests.ts#readSeasonManifest` (line 272 `continue`), `#sealManifestContentHashes` (line 118 fallback), `#readPublicationSeasonManifest` (323-334).
- Why: when an attempt has no `contentHash`, the read path skips verification instead of rejecting it, and the seal check recomputes the missing hash via `attemptContentHash`, so a bundle with a missing per-attempt hash can still read as `sealed` and pass publication. The writer (`createSeasonManifestBundle:146-152`, `writeSeasonManifest:211-221`) only seals when every hash is present, so this is a hand-forged/legacy artifact path, not a writer bug.
- Exact fix: in `readSeasonManifest`, when `archiveSeal` is present, throw if any attempt has `contentHash === undefined`; and make `sealManifestContentHashes` require `contentHash` instead of falling back.
- Positive scenario: a bundle with one missing content hash is rejected as unsealed.
- Negative scenario: a fully hashed bundle still reads as sealed with the same seal value.

## Summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 1 |
| Medium | 1 |
| Low | 5 |

No fix collision: F-50-1 touches only the replay CLI command and its tests; F-50-2 touches two cache key builders; F-50-3 is a new migration; F-50-4 touches the snapshot writer; F-50-5 is docs-only; F-50-6 touches `canonical.ts`, `dispatcher.ts` and one test; F-50-7 touches `manifests.ts`.
