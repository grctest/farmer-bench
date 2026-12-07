# Findings and fixes

Ranked by severity. No Critical or High findings were confirmed: the snapshot hash path is uncached and the chain re-verifies.

## F-50-1 - Low - Documentation contradicts the hash path

- Evidence class: source-verified.
- File/symbol: `lat.md/persistence.md` (`## Canonical state and persistence`, line 33) vs `src/farmbench/engine/facade.ts#stateHash` (`facade.ts:447-448`), `lat.md/design-decisions.md:35`.
- Why: the doc says "`stateHash` delegates to `canonicalHashCached`", but the code calls uncached `canonicalHash`, and another doc section correctly says so. A reader could believe in-place mutations are covered by the cache when they are not.
- Exact fix: change the sentence to "`stateHash` delegates to uncached `canonicalHash`, deliberately bypassing the identity-keyed subtree cache so an in-place mutation cannot yield a stale digest."
- Positive regression scenario: `FARMBENCH_VERIFY_CACHE=1`, mutate a nested state object in place, call `stateHash`; the digest changes.
- Negative regression scenario: no mutation, call `stateHash` twice; the digest is identical.

## F-50-2 - Low - Dedupe index is not UNIQUE

- Evidence class: source-verified.
- File/symbol: `src/farmbench/persistence/migrations.ts` (`idx_state_snapshot_dedup`, lines 199-200), `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` (lines 77-82).
- Why: uniqueness of `(run_id, tick, state_hash)` is guaranteed only by a `SELECT` before `INSERT`. The index does not enforce it, so any second writer that bypassed the run lock could insert a duplicate and mint duplicate derived timeline ids.
- Exact fix: after a dedupe migration, `CREATE UNIQUE INDEX idx_state_snapshot_dedup ON state_snapshot (run_id, tick, state_hash);` (and make the insert `INSERT ... ON CONFLICT DO NOTHING` returning the existing id). If the run lock is the intended guarantee, state that explicitly in `lat.md/persistence.md`.
- Positive regression scenario: two concurrent commits of identical state at one tick yield one row and one timeline id.
- Negative regression scenario: two different states at the same tick still insert two rows.

## F-50-3 - Low - Prompt-body cache is outside cache verification

- Evidence class: source-verified.
- File/symbol: `src/farmbench/providers/prompt.ts#buildDayPrompt` (`OBSERVATION_BODY_CACHE`, lines 482, 587-618).
- Why: the cache is keyed by state object identity. It assumes immutable updates but is not checked by `FARMBENCH_VERIFY_CACHE=1`, unlike the canonical cache. An in-place mutation could reuse a stale rendered observation body.
- Exact fix: when `isCacheVerificationEnabled()` is true, either bypass `OBSERVATION_BODY_CACHE` or include `canonicalHash(observationForPrompt)` in `observationCacheKey`.
- Positive regression scenario: under the verify flag, mutate state in place and rebuild the prompt; the body reflects the mutation.
- Negative regression scenario: unchanged state rebuilds byte-identical prompt text.

## F-50-4 - Low - Dead cached-hash API

- Evidence class: source-verified.
- File/symbol: `src/farmbench/core/canonical.ts#canonicalHashCached` (line 72).
- Why: no caller in `src/farmbench` references it (only the definition matches). Per the stage gates, a helper with no live caller is not an implemented loop; it is also the exact function a future caller could mistake for mutation-safe.
- Exact fix: either wire it only into a genuinely immutable read path with a comment, or remove it and keep `canonicalStringifyCached` for callers that need cached encoding.
- Positive regression scenario: any future caller gets a compile error if removed, forcing an explicit choice.
- Negative regression scenario: no canonical digest changes.

## Summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 0 |
| Low | 4 |
