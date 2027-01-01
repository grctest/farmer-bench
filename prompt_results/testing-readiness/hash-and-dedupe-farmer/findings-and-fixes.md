# Findings and fixes

Re-derived on 2026-12-29 from the current tree for
`prompts/testing_prompts/50-hash-and-dedupe-farmer.md`. Evidence classes: `source-verified`
and `runtime-probed` (fixed seed `1`, no model provider).

Overall verdict: **Conditional pass** — the documented commit/dedupe/verify paths behave as
intended; two hardening findings concern out-of-contract in-place mutation and the absence
of a database unique constraint.

| Id | Severity | Finding | Evidence |
|---|---|---|---|
| F-01 | Medium | Snapshot identity is application-only: `(run_id, tick, state_hash)` has a plain index, not a `UNIQUE` constraint | `runtime-probed` + `source-verified` |
| F-02 | Medium | In-place state mutation leaves `cachedObservation`, `NAV_CACHE` and (by default) `canonicalHashCached` stale; the observation cache has no verification guard | `runtime-probed` |
| F-03 | Low | `canonicalHashCached` returns a stale digest by default; the safety net is opt-in and `@intentional-unwired` | `runtime-probed` + `source-verified` |
| F-04 | Info | `stateHash` (domain-prefixed canonical) and `state_snapshot.state_hash` (raw SHA-256) are different families; a test that compares them always mismatches | `source-verified` |
| F-05 | Info | Prompt anchor `runner/observability.ts` holds no cache; the live caches are in `engine/observe.ts`, `engine/facade.ts` and `runner/dispatcher-transcript.ts` | `source-verified` |

## F-01 — Enforce snapshot uniqueness in SQLite (Medium)

- **Where:** `src/farmbench/persistence/migrations.ts` v10 (lines 193-199),
  `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` (lines 62-105).
- **Observed:** `idx_state_snapshot_dedup` is `CREATE INDEX idx_state_snapshot_dedup ON
  state_snapshot (run_id, tick, state_hash)` — not `UNIQUE`. Through
  `commitPhase`/`writeSnapshotImpl` two identical commits dedupe correctly (snapshot id `2`,
  one row). A raw `INSERT` of the same tuple was accepted, producing two rows.
- **Risk:** a second connection/process in WAL mode can pass the `SELECT` concurrently and
  insert a duplicate; replay/list ordering then depends on row ids.
- **Fix:** add migration v12 that deduplicates any existing duplicates (keep
  `MIN(id)` per `(run_id, tick, state_hash)`) and replaces the index with
  `CREATE UNIQUE INDEX idx_state_snapshot_dedup ON state_snapshot (run_id, tick, state_hash)`;
  in `writeSnapshotImpl`, use `INSERT ... ON CONFLICT (run_id, tick, state_hash) DO NOTHING`
  and then select the row id instead of the pre-select (or catch the conflict).
- **Regression scenario (positive):** committing the same state at the same tick twice
  returns one snapshot id and leaves one row. **Negative:** a second connection inserting
  the same `(run_id, tick, state_hash)` is rejected with a unique-constraint error rather
  than creating a second row.

## F-02 — Do not serve stale observation/NAV on in-place mutation (Medium)

- **Where:** `src/farmbench/engine/observe.ts#cachedObservation` (line 1067),
  `src/farmbench/engine/facade.ts#navSnapshot` (line 409), and
  `src/farmbench/runner/dispatcher-transcript.ts#LAST_PROJECTED_OBSERVATION` (line 319).
- **Observed:** after `state.finance.cashCents += 1` on the same state object,
  `cachedObservation(state)` returned the identical object with the old `cashCents`
  (`10000000` vs live `10000001`), and `snapshot(run)` returned a fresh `stateHash` but the
  old `navCents` (`22137700`). A spread replacement produced a fresh observation (`555`).
- **Risk:** an agent bypassing the commit boundary (the exact scenario in this prompt) reads
  a stale observation/NAV; `cachedObservation` has no verification equivalent to
  `FARMBENCH_VERIFY_CACHE`.
- **Fix (smallest safe):** extend the existing verification gate so that, when
  `isCacheVerificationEnabled()` is true, `cachedObservation` compares the cached view's
  `date.tick`/`finance.cashCents`/NAV against a freshly built observation and throws
  `CanonicalCacheMutationError` on drift; and either deep-freeze state unconditionally in
  `createSession` (cheap at session boundaries) or document that callers must pass a new
  state object. Do not change default hash/canonical bytes.
- **Regression scenario (positive):** a replaced state object (spread) yields a new cached
  view; **negative:** an in-place mutation with verification enabled throws
  `CanonicalCacheMutationError` instead of silently returning the stale view.

## F-03 — Make the cached-hash contract explicit (Low)

- **Where:** `src/farmbench/core/canonical.ts#canonicalHashCached` (line 81);
  `src/farmbench/engine/facade.ts#stateHash` (line 447).
- **Observed:** with `FARMBENCH_VERIFY_CACHE` unset, `canonicalHashCached` returned the
  cached digest after an in-place edit; with the flag set it threw
  `CanonicalCacheMutationError` (`CANONICAL_CACHE_MUTATION`). `stateHash` always recomputed.
- **Fix:** no production caller exists (`@intentional-unwired`); keep the function for
  tests/benchmarks but add a JSDoc note that any caller observing mutation must enable
  `FARMBENCH_VERIFY_CACHE=1`, or route the benchmark comparison through `stateHash` when
  state ownership is uncertain. Optional: expose the verification flag through the same
  session entry so an agent-side run can opt in.
- **Regression scenario (positive):** unchanged immutable read returns the same digest;
  **negative:** in-place edit with verification enabled throws the typed cache-mutation
  error rather than returning a stale digest.

## F-04 — Record the two state-hash families in test assertions (Info)

- **Where:** `src/farmbench/validity/state-identity.ts#stateIdentity` (line 32) and
  `STATE_HASH_SURFACES`.
- **Observed:** for seed 1 the facade `stateHash` is
  `779448e9…f7b1517` (domain-prefixed SHA-256) while the stored snapshot `state_hash` is
  `b5d9a0e5…ac5b3d37` (raw SHA-256 of the same canonical string). Both are correct by design.
- **Fix:** test assertions must compare like with like (`stateIdentity(state).canonical` vs
  `stateHash`, `stateIdentity(state).rawSha256` vs snapshot rows). No source change needed.

## F-05 — Correct the cache anchor in the prompt/docs mapping (Info)

- **Where:** `src/farmbench/runner/observability.ts#applyAgentObservability` (line 434) is a
  stateless projection; caches live in `engine/observe.ts#cachedObservation`,
  `engine/facade.ts#NAV_CACHE`, and `runner/dispatcher-transcript.ts#LAST_PROJECTED_OBSERVATION`.
- **Fix:** update the prompt's "inspect" pointer to `engine/observe.ts#cachedObservation` (and
  mention the facade NAV cache), or add a note in `lat.md/runner-internals.md#Observation and
  result caching` that `observability.ts` is projection-only.

## Not findings (verified correct)

- Repeated `commitPhase` at the same `(run_id, tick, state_hash)` reuses one snapshot id and
  one day-log row; a session `end_phase` followed by an identical retry commit stays at one
  row per tick.
- The snapshot digest is computed from the same `canonicalStringify` output stored as
  `state_json`, so an in-place mutation produces a fresh digest (no stale `state_hash`).
- `verifyRunManifest` and `verifyRunArchiveManifest` return `true` after a deduplicated
  commit; `sealManifestContentHashes` is order-independent over the sorted attempt list.
- Replay from the deduplicated store reproduces the committed `stateHash`; two fixed-seed
  runs produce identical hashes.

Each finding needs a positive and a negative regression scenario in the source test suite;
the fixed-seed probe described in [verification.md](verification.md) exercises the current
behaviour end to end.


## Implementation status

Implemented and verified on 2026-12-31 against the current tree. All five findings are
closed in code; no finding remains blocked, and no golden hash or reference artifact was
regenerated.

| Id | Severity | Status | Files/symbols changed | Evidence |
|---|---|---|---|---|
| F-01 | Medium | Implemented and verified | `src/farmbench/persistence/migrations.ts` (v12 schema), `src/farmbench/persistence/run-store.ts#dedupeSnapshotRows`, `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` | `bun test tests/unit/persistence/phase-journal-replay.test.ts` → `snapshot dedupe uniqueness > writeSnapshot is idempotent and the dedupe index rejects duplicates` passes; probe `/tmp/probe-hash-dedupe.ts` → `dedupeSameId: true`, `rawDuplicateRejected: true` |
| F-02 | Medium | Implemented and verified | `src/farmbench/engine/observe.ts#cachedObservation` (verification gate), JSDoc; `lat.md/runner-internals.md#Observation and result caching`; `lat.md/design-decisions.md#Determinism first` | `bun test tests/unit/engine/observe-cache.test.ts` → `positive: a replaced state object yields a fresh view`, `negative: in-place mutation with verification enabled throws`; probe `/tmp/probe-obs-verify.ts` → `observationVerifyThrows: true`; existing `navSnapshot` gate already verified |
| F-03 | Low | Implemented and verified | `src/farmbench/core/canonical.ts#canonicalHashCached` JSDoc documents the `FARMBENCH_VERIFY_CACHE=1` opt-in | `bun test tests/unit/core/canonical.test.ts` → `canonicalHashCached mutation contract` (unchanged read stable, in-place edit with flag throws `CanonicalCacheMutationError`, default stale digest documented); probe `/tmp/probe-hash-dedupe.ts` → `canonicalCachedVerifyThrows: true` |
| F-04 | Info | Implemented and verified | New `tests/unit/validity/state-identity.test.ts` | `bun test tests/unit/validity/state-identity.test.ts` passes (`canonical` = facade `stateHash`, `rawSha256` = raw SHA-256 of canonical bytes, families distinct, surfaces declare families); probe `/tmp/probe-hash-dedupe.ts` → `identity.canonical==stateHash: true`, `identity.rawSha256!=canonical: true` |
| F-05 | Info | Implemented and verified | `lat.md/runner-internals.md#Observation and result caching` now names the live caches and states `observability.ts#applyAgentObservability` is a stateless projection | `bun run lat check` reports no error for the touched `lat.md` files (pre-existing repo-wide errors unchanged) |

### Intentional behavior changes

- F-02: `cachedObservation` cache hits now rebuild and compare tick/day/phase/cash/NAV when
  `FARMBENCH_VERIFY_CACHE=1`, throwing `CanonicalCacheMutationError` on in-place drift. Default
  (flag unset) behavior and all default hashes are unchanged.
- F-01: the `(run_id, tick, state_hash)` index is unique; migration v12 deletes duplicate rows
  (keeping `MIN(id)`) before creating the unique index so legacy stores upgrade cleanly.
  `writeSnapshotImpl` uses `INSERT ... ON CONFLICT DO NOTHING` and re-reads the existing id.
- F-03/F-04/F-05 are documentation/test-only; no runtime behavior change.
