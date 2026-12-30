# Determinism, canonical hashing and archive comparison

## Scope

Caching must not change canonical state; two runs with the same seed must reproduce bit-identical hashes; independently seeded archive manifests must remain comparable.

Design anchors: `lat.md/design-decisions.md` ("Immutable state", "Comparability contracts", "Hash order"), `lat.md/validity.md` ("Publication gates"), `lat.md/validity-evidence.md` ("Archive and drift comparison"), `lat.md/runner-internals.md` ("Session snapshots and perturbation").

## Source verified

- `src/farmbench/core/canonical.ts#canonicalHash` (line 60) always uses the uncached `canonicalStringify`; `canonicalHashCached` (line 81) is documented as unwired in production. `src/farmbench/engine/facade.ts#stateHash` (line 447) and `dispatcher.ts#envelopeStateHash` both delegate to the uncached path.
- `src/farmbench/runner/dispatcher.ts#snapshotCached` (line 687) re-hashes the live state on every cache hit (`verifySnapshotCache`, line 585) and drops `snapshotCache` if the bytes no longer match, so a shared or mutated state cannot serve a stale digest. `toolNameCache` (line 1759) is per-session and also re-verified under `FARMBENCH_VERIFY_CACHE=1`.
- `src/farmbench/engine/facade.ts#NAV_CACHE` is a `WeakMap` keyed by state identity; `SYSTEM_SET_CACHE` (line 42) is keyed by `farmbench-system-set-v1:<catalogHash>:<assemblyOptionsDigest>` and stores a frozen array.
- `src/farmbench/validity/bundles.ts#compareRunArchives` (line 29) diffs two `RunArchive` manifests purely by path/hash/size, emits sorted `added`/`removed`/`changed`, and requires matching `runId`, matching `rootHash` and zero differences for `identical`.

## Runtime probe (fixed seeds, 2026-12-29)

Script: `/tmp/cache-isolation-probe.ts`.

| Observation | Value |
|---|---|
| Seed `1` session A (4 phases) `stateHash` | `23f7d9e4a419afeeb3e2624f28ee5b35f0a024a96b73e7a80f78ea0e76ddcb05` |
| Seed `1` session B (same seed, fresh session, freshly warmed cache) `stateHash` | `23f7d9e4a419afeeb3e2624f28ee5b35f0a024a96b73e7a80f78ea0e76ddcb05` |
| Seed `2` session `stateHash` | `b55ed34b9ee30d546911415167224ed9fbd7e2b528648a04457375536f7cdcaf` |
| Same-seed `gridLiveChecksum` | identical (`sameSeedChecksumsIdentical: true`) |
| Different-seed `gridLiveChecksum` | differs (`differentSeedChecksumsDiffer: true`) |
| `get_grid_status` twice | `stateHash` unchanged; only cache `hits` increased (0 -> 2) |
| Cache state after 4-phase sessions | `version=4`, `bumps=4`, `entries=0`; no cache enters `FarmState` |

All calls returned `code: "OK"`. Rejection codes unrelated to the cache appeared only at the reflection boundary (`PHASE_NOT_ALLOWED`, expected).

## Archive comparability

`compareRunArchives` has no production caller (`src/` or `scripts/`); only `tests/unit/validity/scoring-validity.test.ts:408` exercises it. It is a pure manifest comparator, so two independently seeded runs compare without re-execution, but `identical` is false whenever run ids or root hashes differ — which is the expected verdict for different seeds. Recorded as finding F-06 (low): the prompt's "independently seeded runs remain comparable" anchor is only source/test-verified, not wired into a live command.

## Score effect

None: caching cannot reach `stateHash`, `navCents` or archive roots. The four-phase probe confirms identical hashes for identical seeds.

## Status

- Evidence class: `runtime-probed` (determinism, state hash) and `source-verified` (canonical path, archive comparator)
- Outcome: **Pass on determinism; archive comparator unwired (F-06)**

