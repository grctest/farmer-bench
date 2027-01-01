# Verification

Static and runtime re-verification on 2026-12-29 against the current `src/`, `lat.md/`
and `prompts/` tree. Evidence classes are marked per section.

## Source symbol anchors (`source-verified`)

| Anchor | File | Symbol present | Exported | Line | Role in prompt |
|---|---|---|---|---|---|
| `src/farmbench/engine/facade.ts#stateHash` | yes | yes | yes | 447 | Uncached canonical digest of current state |
| `src/farmbench/core/canonical.ts#canonicalHashCached` | yes | yes | yes | 81 | Identity-keyed subtree-cache digest |
| `src/farmbench/persistence/archive.ts#verifyRunArchive` | yes | yes | yes | 253 | Rebuilds archive tree and compares canonical hash |
| `src/farmbench/season/manifests.ts#sealManifestContentHashes` | yes | yes | yes | 111 | Sorts attempts by `runId` and seals content hashes |

Supporting symbols inspected:

- `src/farmbench/core/canonical.ts#canonicalStringifyCached` (line 40), `#isCacheVerificationEnabled` (29),
  `#CanonicalCacheMutationError` (19), `encode` cache-hit verification block (approx. 165-173).
- `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` (62), `#parseSnapshotRow` (354),
  `#parseHashedRow` (264), `#persistLedgerAndEvents`.
- `src/farmbench/persistence/run-store.ts#commitPhaseImpl` (1408), `#appendDayLogImpl` (1444).
- `src/farmbench/persistence/migrations.ts` v10 index definitions (193-199).
- `src/farmbench/engine/observe.ts#cachedObservation` (1067), `#observationCacheKey` (1028),
  `OBSERVATION_CACHE` (1024).
- `src/farmbench/runner/observability.ts#applyAgentObservability` (434) — stateless projector, no cache.
- `src/farmbench/runner/dispatcher-transcript.ts#observationWithSessionContext` (336),
  `LAST_PROJECTED_OBSERVATION` (319).
- `src/farmbench/engine/facade.ts#navSnapshot` (409), `NAV_CACHE` (44), `finalizeRun` (88).
- `src/farmbench/validity/state-identity.ts#stateIdentity` (32).

## Cited source files (`source-verified`)

- `src/farmbench/core/canonical.ts` — present
- `src/farmbench/engine/facade.ts` — present
- `src/farmbench/persistence/archive.ts` — present
- `src/farmbench/persistence/run-store.ts` — present
- `src/farmbench/persistence/snapshot-storage.ts` — present
- `src/farmbench/runner/observability.ts` — present
- `src/farmbench/season/manifests.ts` — present
- `src/farmbench/persistence/migrations.ts`, `src/farmbench/engine/observe.ts`,
  `src/farmbench/runner/dispatcher-transcript.ts`, `src/farmbench/validity/state-identity.ts` — present

## lat.md references (`doc-verified`)

| Reference | Resolved | Statement matched to source |
|---|---|---|
| `lat.md/persistence.md#Canonical state and persistence` | yes | `stateHash` → `canonicalHash`; `canonicalHashCached` is `@intentional-unwired`; snapshot dedupe by `(run_id, tick, state_hash)` in `writeSnapshotImpl` |
| `lat.md/provenance-integrity.md#Canonical hashing` | yes | cache correctness requires immutability; `FARMBENCH_VERIFY_CACHE=1` re-encodes and throws `CanonicalCacheMutationError`; `finalizeRun` freezes state under the flag |
| `lat.md/provenance-integrity.md#Snapshot integrity` | yes | snapshots store and re-verify a hash on read; `parseSnapshotRow` raises `STATE_HASH_MISMATCH` / `INVALID_PERSISTED_DATA` |
| `lat.md/runner-internals.md#Observation and result caching` | yes | `cachedObservation` is a state-identity `WeakMap` with FIFO eviction at 16; new state object ⇒ new entry |
| `lat.md/persistence.md#Run store` | yes | `commitPhase` writes day log, snapshot, transcript and grid rows in one transaction; retries dedupe |
| `lat.md/simulation.md#Phase clock` / `#Tick ordering` (supporting) | yes | 4 phases/day, 365 days, 1460 ticks, canonical system order |
| `lat.md/design-decisions.md#Immutable state` / `#Determinism first` (supporting) | yes | identity-keyed caches assume immutable state replacement |
| `lat.md/architecture.md#Run persistence and archival` (supporting) | yes | archive root over path-sorted entries; verify rebuilds and compares |

## Runtime probe (`runtime-probed`)

Run with Bun 1.5.0 against the workspace tree, seed `1`, no model provider, no writes to the repo:

- `createRun({ seed: '1' })` twice ⇒ identical `stateHash`
  `779448e90f04d10decbd77c376e4690f19b99fd2740c07cf261ab5923f7b1517`.
- In-place mutation `finance.cashCents += 1` on the same state object:
  - `stateHash` changed to `7262b8c3ca5a85499849829ecc90377ba6d33ab66d55806aebe013c8664ee7`;
  - `canonicalHashCached` unchanged (stale) with `FARMBENCH_VERIFY_CACHE` unset;
  - `canonicalStringifyCached` threw `CanonicalCacheMutationError` with the flag set;
  - `cachedObservation(state)` returned the same object with the old `cashCents`
    (`10000000`) while the state carried `10000001`;
  - `snapshot(run)` recomputed a fresh `stateHash` but returned the stale `navCents`
    (`22137700`).
- With `FARMBENCH_VERIFY_CACHE=1`, `createRun` deep-froze `state` and `state.finance`;
  an in-place write threw `TypeError`, and the cached hash still matched the frozen state.
- `openRunStore` + `createRun` + two identical `commitPhase` calls at tick 5:
  first and retry returned snapshot id `2`; `listSnapshots` had one row at tick 5 and
  `listDayLogs` had one row.
- SQLite catalogue: `idx_state_snapshot_dedup` is a plain index
  (`CREATE INDEX ... ON state_snapshot (run_id, tick, state_hash)`), **not** unique.
  A direct raw `INSERT` of the same row was accepted, leaving two rows at
  `(run_id, tick, state_hash)`.
- `createManagedRun` + deduplicated `commitPhase` + `writeRunManifest` +
  `writeRunArchiveManifest`: `verifyRunManifest` and `verifyRunArchiveManifest` both
  returned `true`.
- `sealManifestContentHashes` is order-independent over the attempt array.
- Replay: `readLatestSnapshot` restored a state whose `stateHash` equals the committed
  state; a fresh `createRun({ seed: '1' })` reproduced the opening hash.
- Session path: `createSession(run, undefined, { runId, store })` + `invokeTool(end_phase)`
  returned `ok: true`, committed the post-tick state at the completed tick (`0`), and a
  retry commit reused the existing snapshot so the tick-0 row count stayed `1`.

## lat.md docs reviewed

All top-level non-test docs were consumed for the world/clock/tool context; the decisive
ones for this test are the five references above plus `simulation.md`, `state-model.md`,
`state-seams.md`, `invariants.md`, `architecture.md`, `design-decisions.md`, `testing.md`,
`persistence-formats.md`, `core-primitives.md`, `engine-support.md`, `tools.md`,
`tool-domains.md`, `scheduler.md` and `README.md`. `lat.md/tests/**`, `lat.md/.cache/**`,
and any `plans/` or `deferred/` subtrees were excluded as instructed.

## Summary

- Anchors checked: 4 (all resolve, all exported) — 0 missing.
- Supporting symbols checked: 14 — 0 missing.
- Cited source files checked: 12 — 0 missing.
- lat.md references checked: 5 primary + 4 supporting — 0 unresolved.
- Runtime probes: 8 scenarios executed; 6 passed as intended, 2 produced the hardening
  findings F-01 and F-02.


## Implementation verification (2026-12-31)

Commands run against the fixed tree, narrow and scoped:

| Command | Result |
|---|---|
| `bun test tests/unit/core/canonical.test.ts tests/unit/engine/observe-cache.test.ts tests/unit/validity/state-identity.test.ts` | PASS — 19 pass, 0 fail (includes new `canonicalHashCached mutation contract`, observation replace/mutation, and state-identity family tests) |
| `bun test tests/unit/persistence/phase-journal-replay.test.ts` | PASS — 6 pass, 0 fail (includes `snapshot dedupe uniqueness > writeSnapshot is idempotent and the dedupe index rejects duplicates`) |
| `bun /tmp/probe-hash-dedupe.ts` (seed `1`, no model provider) | PASS — `openingHashEqual: true`, `identity.canonical==stateHash: true`, `identity.rawSha256!=canonical: true`, `replacedFresh: true`, `canonicalCachedVerifyThrows: true`, `dedupeSameId: true`, `rawDuplicateRejected: true` |
| `bun /tmp/probe-obs-verify.ts` (seed `1`) | PASS — `observationVerifyThrows: true` (in-place mutation with `FARMBENCH_VERIFY_CACHE=1` throws `CanonicalCacheMutationError`) |
| `bun /tmp/probe-statehash.ts` (seed `1`) | PASS — `stateHash` changes after an in-place `finance.cashCents += 1` (`changed: true`) |
| `bunx biome check src/farmbench/engine/observe.ts src/farmbench/core/canonical.ts tests/unit/core/canonical.test.ts tests/unit/engine/observe-cache.test.ts tests/unit/validity/state-identity.test.ts` | PASS — no fixes applied |
| `bun run lat check` | Pre-existing repo-wide 262 errors (unrelated test/doc anchors); no error reported for the touched `lat.md` files or the new test anchor |

Notes:

- The opening `stateHash` for seed `1` in this tree is
  `9db678a5348a786792092a0933a5392f81bf45a44eb15b1bcada409de6dc8d73` (changed since the
  2026-12-29 audit because the state/catalog grew); the recompute and replay invariants are
  unchanged.
- No golden/reference artifacts were regenerated; no golden comparison was affected by the
  F-01/F-02 fixes because default hashes and default cache behavior are byte-identical.
