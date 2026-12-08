# Findings and fixes

Ranked by severity. No Critical or High findings were confirmed: the snapshot hash path is uncached and the chain re-verifies.

## F-50-1 - Low - Documentation contradicts the hash path

- Evidence class: source-verified.
- File/symbol: `lat.md/persistence.md` (`## Canonical state and persistence`, line 33) vs `src/farmbench/engine/facade.ts#stateHash` (`facade.ts:447-448`), `lat.md/design-decisions.md:35`.
- Why: the doc says "`stateHash` delegates to `canonicalHashCached`", but the code calls uncached `canonicalHash`, and another doc section correctly says so. A reader could believe in-place mutations are covered by the cache when they are not.
- Exact fix: change the sentence to "`stateHash` delegates to uncached `canonicalHash`, deliberately bypassing the identity-keyed subtree cache so an in-place mutation cannot yield a stale digest."
- Positive regression scenario: `FARMBENCH_VERIFY_CACHE=1`, mutate a nested state object in place, call `stateHash`; the digest changes.
- Negative regression scenario: no mutation, call `stateHash` twice; the digest is identical.
- Re-verified: `src/farmbench/engine/facade.ts:447-448` returns `canonicalHash(state)`; `lat.md/persistence.md:33` still says it delegates to `canonicalHashCached` (source-verified).

## F-50-2 - Low - Dedupe index is not UNIQUE

- Evidence class: source-verified.
- File/symbol: `src/farmbench/persistence/migrations.ts` (`idx_state_snapshot_dedup`, lines 199-200), `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` (lines 77-82).
- Why: uniqueness of `(run_id, tick, state_hash)` is guaranteed only by a `SELECT` before `INSERT`. The index does not enforce it, so any second writer that bypassed the run lock could insert a duplicate and mint duplicate derived timeline ids.
- Exact fix: after a dedupe migration, `CREATE UNIQUE INDEX idx_state_snapshot_dedup ON state_snapshot (run_id, tick, state_hash);` (and make the insert `INSERT ... ON CONFLICT DO NOTHING` returning the existing id). If the run lock is the intended guarantee, state that explicitly in `lat.md/persistence.md`.
- Positive regression scenario: two concurrent commits of identical state at one tick yield one row and one timeline id.
- Negative regression scenario: two different states at the same tick still insert two rows.
- Correction (enhancement pass): the same non-unique pattern exists on `idx_day_log_dedup` (`migrations.ts:201-202`, `ON day_log (run_id, tick, phase, payload_json)`). The finding's scope was incomplete; the unique-index/`ON CONFLICT` fix should cover both dedupe indexes (source-verified).

## F-50-3 - Low - Prompt-body cache is outside cache verification

- Evidence class: source-verified.
- File/symbol: `src/farmbench/providers/prompt.ts#buildDayPrompt` (`OBSERVATION_BODY_CACHE`, lines 482, 587-618).
- Why: the cache is keyed by state object identity. It assumes immutable updates but is not checked by `FARMBENCH_VERIFY_CACHE=1`, unlike the canonical cache. An in-place mutation could reuse a stale rendered observation body.
- Exact fix: when `isCacheVerificationEnabled()` is true, either bypass `OBSERVATION_BODY_CACHE` or include `canonicalHash(observationForPrompt)` in `observationCacheKey`.
- Positive regression scenario: under the verify flag, mutate state in place and rebuild the prompt; the body reflects the mutation.
- Negative regression scenario: unchanged state rebuilds byte-identical prompt text.
- Re-verified: `OBSERVATION_BODY_CACHE` is `WeakMap<object, Map<string, string>>` (`prompt.ts:482`), keyed on `session.run.state` (`:609-613`), and `observationCacheKey` (`:587-603`) includes a content hash only when `options.promptContentHash === true`; the verify flag is not consulted in this path (source-verified).

## F-50-4 - Low - Dead cached-hash API

- Evidence class: source-verified.
- File/symbol: `src/farmbench/core/canonical.ts#canonicalHashCached` (line 72).
- Why: no caller in `src/farmbench` references it (only the definition matches). Per the stage gates, a helper with no live caller is not an implemented loop; it is also the exact function a future caller could mistake for mutation-safe.
- Exact fix: either wire it only into a genuinely immutable read path with a comment, or remove it and keep `canonicalStringifyCached` for callers that need cached encoding.
- Positive regression scenario: any future caller gets a compile error if removed, forcing an explicit choice.
- Negative regression scenario: no canonical digest changes.
- Re-verified: the only `canonicalHashCached` match is its definition at `canonical.ts:72` (source-verified). Note the fix's premise is slightly off: `canonicalStringifyCached` (`canonical.ts:39`) also has no internal caller - its only reference is inside the dead `canonicalHashCached` (`:74`) plus the public export (`public/core.ts:29`) - so the removal option should audit both helpers, not just one.

## Summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 0 |
| Low | 4 |

## Enhancement pass summary

- Re-verified against current source: F-50-1 (`facade.ts:447-448` vs
  `lat.md/persistence.md:33`), F-50-2 (`migrations.ts:199-202`,
  `snapshot-storage.ts:62-107`), F-50-3 (`prompt.ts:482,587-618`), F-50-4
  (`canonical.ts:39,72-76`, `public/core.ts:29`). Archive/manifest stage claims
  were also re-read: `archive.ts:137-157,250-257` and
  `manifests.ts:99-121` still match.
- Dispositions: F-50-1 **confirmed**; F-50-2 **corrected** (incomplete scope -
  `idx_day_log_dedup` shares the defect); F-50-3 **confirmed**; F-50-4
  **confirmed** (with a note that `canonicalStringifyCached` is also dead
  internally).
- Invalidated: 0. New findings: 0.
- Fix collision check: F-50-2's unique-index migration is a schema change that
  also touches the day-log dedupe key; no other assigned report proposes a
  conflicting migration. F-50-1 is a docs-only edit to
  `lat.md/persistence.md:33`.
- Counts: confirmed 3 / corrected 1 / invalidated 0 / new 0.
