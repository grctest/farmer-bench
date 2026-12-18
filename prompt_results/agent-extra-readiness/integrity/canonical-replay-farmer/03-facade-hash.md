# Stage 3 - Facade hash: does `stateHash` delegate to the canonical hash?

## Contract (docs)

- `lat.md/provenance-integrity.md#Canonical hashing`: "`[[src/farmbench/engine/facade.ts#stateHash]]` hashes whole farm state".
- `lat.md/design-decisions.md#Immutable state`: "The snapshot's `stateHash` comes from `stateHash`, which uses uncached `canonicalHash` so an in-place mutation is always detected".
- `lat.md/persistence.md#Canonical state and persistence` (line 35): "`stateHash` delegates to `canonicalHashCached`, which serializes through the identity-keyed `canonicalStringifyCached` subtree cache."

## Code trace

`src/farmbench/engine/facade.ts`:

- `stateHash(state)` (line 443) is exactly `return canonicalHash(state);`.
- `snapshot(run)` (line 431) returns `stateHash: stateHash(run.state)` alongside `navSnapshot`.
- `navSnapshot` caches NAV by state identity (`NAV_CACHE`) and, under `FARMBENCH_VERIFY_CACHE=1`, re-hashes to detect cache mutation (`NAV_VERIFICATION_HASHES`, lines 405-429).
- `finalizeRun` deep-freezes only under `FARMBENCH_VERIFY_CACHE=1` (lines 88-93).

Callers of `stateHash` include `src/farmbench/runner/scripted.ts` (lines 426, 973), `src/farmbench/runner/lifecycle-drivers.ts` (lines 1623, 1725), `src/farmbench/season/attempt.ts` (line 661), `src/farmbench/cli/commands/replay.ts` (lines 261-263), `src/farmbench/validity/nightly-harness.ts` (lines 194, 212), `src/farmbench/validity/performance.ts` (lines 463-465) and `src/farmbench/runner/runtime-reprobe.ts` (lines 72, 75).

The dispatcher does **not** call `stateHash`; it defines the identical formula locally as `envelopeStateHash` (dispatcher.ts line 670).

## What works

- `stateHash` is a direct delegation with no parallel serialization: the stage-2 answer is "yes".
- Every consumer listed above gets the same digest for the same state object, and `snapshot(run).stateHash === canonicalHash(run.state)` is pinned by `tests/unit/runner/manifest-reproducibility.test.ts`.
- `navSnapshot` deliberately avoids hashing, and its verification mode re-hashes on cache hits, which is the right shape for an identity-keyed cache.

## What is broken or missing

### F-16 (Low) `canonicalHashCached` is test-only, and one doc says `stateHash` uses it

`canonicalHashCached` (canonical.ts line 78) has no production caller; the only callers are `tests/unit/zz-todo-v3-contracts.test.ts` and `tests/unit/runner/manifest-reproducibility.test.ts`. `canonicalStringifyCached` has exactly one production caller, `src/farmbench/runner/reflection.ts#collectionRevision` (line 55). `lat.md/persistence.md` line 35 asserts `stateHash` delegates to `canonicalHashCached`, which contradicts both the code and `lat.md/design-decisions.md#Immutable state`. Fix: correct the persistence doc; keep `canonicalHashCached` only if a caller is intended, otherwise delete it (or mark it `@intentional-unwired`).

### F-19 (Low) `envelopeStateHash` duplicates `stateHash`

`src/farmbench/runner/dispatcher.ts#envelopeStateHash` (line 670) re-implements `canonicalHash(state)` rather than importing `stateHash`. They are identical today, but the duplication is exactly how a "facade hash" and an "envelope hash" could drift. Fix: call `stateHash` from `engine/facade.ts` (already a legal runner -> engine import).

(For the identity-cached after-hash in the dispatcher, see F-14 in [01-orientation.md](01-orientation.md).)

## Evidence

| Claim | Citation |
| --- | --- |
| Facade delegates | `src/farmbench/engine/facade.ts#stateHash` (lines 443-445) |
| Snapshot uses it | `src/farmbench/engine/facade.ts#snapshot` (line 435) |
| No divergent envelope path | `src/farmbench/runner/dispatcher.ts#envelopeStateHash` (lines 665-672) |
| Cached hash is test-only | `tests/unit/zz-todo-v3-contracts.test.ts`, `tests/unit/runner/manifest-reproducibility.test.ts` |
| Doc contradiction | `lat.md/persistence.md` line 35 vs `lat.md/design-decisions.md#Immutable state` |
