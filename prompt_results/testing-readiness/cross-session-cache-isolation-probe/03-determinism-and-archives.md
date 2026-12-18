# Determinism and archives

## What the design promises

- `lat.md/design-decisions.md#Determinism first`: every stochastic path is
  seed-addressed; `uniform` keys draws by `(seed, stream, day, phase, index)` with no
  mutable generator state, and canonical serialization excludes key order.
- `lat.md/validity.md`: cross-run leakage breaks comparability; publication evidence is
  recomputed, not trusted.
- `lat.md/runner-internals.md#Observation and result caching`: caches are memo-only and
  bounded.

## What the code does (source-verified)

- `src/farmbench/core/rng.ts#uniform` hashes a length-framed
  domain/seed/stream prefix with the day/phase/index suffix. The prefix and uniform
  caches are keyed by the full coordinate, bounded to 1,024 entries and evict oldest
  first, so a hit returns identical bytes to a fresh computation.
- `src/farmbench/core/canonical.ts#canonicalHash` (68-70) serializes fresh every call.
  `#canonicalStringifyCached` (40-47) uses a `WeakMap` identity cache; under
  `FARMBENCH_VERIFY_CACHE=1` every hit is re-encoded with a fresh serializer and a
  mismatch throws `CanonicalCacheMutationError` (124-135). The facade deep-freezes
  state under the same flag (`src/farmbench/engine/facade.ts#finalizeRun`).
- `src/farmbench/engine/facade.ts#stateHash` uses the uncached `canonicalHash` through
  `envelopeStateHash` in the dispatcher (`src/farmbench/runner/dispatcher.ts`,
  665-672), so an in-place mutation cannot reuse a stale subtree.
- `src/farmbench/validity/bundles.ts#compareRunArchives` (29-75) compares archive
  manifests by path and hash without executing either run; `identical` requires the
  same run id, same root hash and zero differences. `#detectAdapterDrift` (86-113)
  forces a new leaderboard entry when provider/model/settings/rules/catalog/scoring
  differ.

## Runtime probe

- Two independent seed-1 runs in one process, each advanced one phase: identical
  `stateHash` `5ac4b658124fa85ed90ba4fa9185325f339b066e19285ec99b8826532a315aa9`. A
  seed-2 run: `e69b87ace0d165489b236670175d19c5f125fbda35ff4a68f31c8682c966110a`.
- `compareRunArchives(archive, archive)` -> `identical: true`. The same archive against
  one with a different run id/root and one changed entry hash -> `identical: false`
  with a single `changed` row for `run.sqlite`.

## Verdict

PASS for memoization and comparability: no audited memo cache changes a draw, a hash
or engine math. The shared mutable entries in
[02-process-global-maps.md](02-process-global-maps.md) are live state rather than memo
caches - which is exactly why F1/F2 are findings.
