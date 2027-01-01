# Testing prompt: The hash-and-dedupe farmer

Audit of `prompts/testing_prompts/50-hash-and-dedupe-farmer.md`, re-derived from the
current tree on 2026-12-29. Fixed-seed (`--seed 1`) runtime probes drive the session,
snapshot store, archive and manifest paths directly; no model provider was invoked.

## Verdict

**Post-implementation verdict (2026-12-31): Pass** — every normal-path requirement holds
at runtime and all five audit findings (F-01–F-05) are implemented and verified. The
snapshot dedupe index is now `UNIQUE` with conflict-safe writes, the observation cache
re-validates on hit under `FARMBENCH_VERIFY_CACHE=1` and throws
`CanonicalCacheMutationError` on in-place drift, and the hash-family/cache-anchor
documentation and regression tests are in place. No finding is blocked. See
[findings-and-fixes.md](findings-and-fixes.md#implementation-status) and
[verification.md](verification.md#implementation-verification-2026-12-31).

Original audit verdict (2026-12-29, preserved as evidence): **Conditional pass** — every
normal-path requirement holds at runtime, with two hardening
findings that only matter when the immutability contract is broken by a non-session writer.

- Recompute on mutation: `stateHash` recomputes from current bytes (`pass`).
  `canonicalHashCached` is an identity-keyed cache: it returns the stale digest by default
  and throws `CanonicalCacheMutationError` (`CANONICAL_CACHE_MUTATION`) only under
  `FARMBENCH_VERIFY_CACHE=1` — documented contract, recorded as F-02/F-03.
- Snapshot identity: repeated `commitPhase` at the same `(run_id, tick, state_hash)` reuses
  one row and one day log (`pass`). The backing SQLite index is **not** `UNIQUE`, so a
  second writer can insert a duplicate row directly — recorded as F-01.
- Chain validity: manifest and archive still verify after a deduplicated commit (`pass`).
- Cache invalidation: observation and NAV caches invalidate on immutable state replacement,
  but **not** on in-place mutation of the same state object — recorded as F-02.
- Replay determinism: the stored deduplicated snapshot restores the exact same `stateHash`
  and replaying seed `1` reproduces the opening hash (`pass`).

## Evidence summary

| Check | Result | Evidence class |
|---|---|---|
| Source symbol anchors | 4 checked, 0 missing, 0 unexported | `source-verified` |
| Cited source files | 6 checked, 0 missing | `source-verified` |
| lat.md references | 5 checked, 0 unresolved (plus 12 supporting docs read) | `source-verified` |
| Runtime: recompute on mutation | `stateHash` changes; cached digest stale without verify flag | `runtime-probed` |
| Runtime: `(run_id, tick, state_hash)` dedupe | retry reuses snapshot id; 1 row; 1 day log | `runtime-probed` |
| Runtime: DB uniqueness | index is non-unique; raw duplicate insert accepted | `runtime-probed` |
| Runtime: manifest + archive chain | both verify after deduplicated commit | `runtime-probed` |
| Runtime: observation cache | stale after in-place mutation; fresh after replacement | `runtime-probed` |
| Runtime: replay | restored hash equals committed hash; two runs equal | `runtime-probed` |

## Report contents

- [verification.md](verification.md)
- [01-recompute-on-mutation.md](01-recompute-on-mutation.md)
- [02-snapshot-dedupe-and-chain.md](02-snapshot-dedupe-and-chain.md)
- [03-observation-cache.md](03-observation-cache.md)
- [04-replay-determinism.md](04-replay-determinism.md)
- [findings-and-fixes.md](findings-and-fixes.md)

## Method

- Design docs read first: `README.md` and the non-test `lat.md` docs, with emphasis on
  `lat.md/persistence.md#Canonical state and persistence`, `lat.md/persistence.md#Run store`,
  `lat.md/provenance-integrity.md#Canonical hashing`,
  `lat.md/provenance-integrity.md#Snapshot integrity`,
  `lat.md/provenance-integrity.md#Archive roots`,
  `lat.md/runner-internals.md#Observation and result caching`,
  `lat.md/simulation.md#Phase clock` and `lat.md/simulation.md#Tick ordering`.
- Evidence classes used: `source-verified` (symbol/line inspection), `doc-verified`
  (documentation statement matched against source), `runtime-probed` (fixed-seed Bun probe
  of facade, run store, archive, manifest and session commit paths).
- No files under `src/`, `tests/`, catalogs, configuration or `lat.md/` were modified.
  The probe script was run from `/tmp` and is not committed into this directory.

