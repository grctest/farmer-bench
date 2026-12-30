# 03 — Facade hash: does `stateHash` delegate to canonical hashing?

## Contract

`lat.md/provenance-integrity.md#Canonical hashing`: "`src/farmbench/engine/facade.ts#stateHash` hashes whole farm state". `lat.md/persistence.md#Canonical state and persistence`: "`stateHash` calls `canonicalHash` directly (the uncached path)".

## Source trace

- `src/farmbench/engine/facade.ts#stateHash` (`facade.ts:447-449`) is one line: `return canonicalHash(state);`.
- `snapshot(run)` (`facade.ts:436-443`) puts `stateHash: stateHash(run.state)` on the `RunSnapshot`.
- The dispatcher's `envelopeStateHash` (`dispatcher.ts:682-684`) delegates to `stateHash`; `snapshotCached` (`dispatcher.ts:687-712`) re-hashes the live state on cache hits so an in-place mutation cannot serve a stale digest.
- `get_observation` imports and calls the same `stateHash` (`tools/registry/observe.ts:23,362`).
- Other callers of `stateHash`: `runner/scripted.ts:140` (`finalHash`), `runner/delegation.ts`, `runner/lifecycle-drivers.ts:1623,1725`.
- No production caller uses a parallel serialization; `canonicalHashCached` is `@intentional-unwired`.

## Probe evidence (`runtime-probed`, seed 1)

- `stateHash(state) === canonicalHash(state)` → `true`.
- `snapshot(run).stateHash === stateHash(state)` → `true`.
- `observation envelope stateHash === canonicalHash(state)` → `true`.
- `stateIdentity(state).canonical === stateHash(state)` → `true`.
- After `end_phase`, `snapshot`/envelope/facade digests all move to the same `2fd19c9d…`.

## What works / what is broken

- **Works:** single delegation, single digest, no divergent path; the SHA-256 raw family is only used by persistence rows/cursors by design.
- **No defect found** for delegation.

## Fix

None.

