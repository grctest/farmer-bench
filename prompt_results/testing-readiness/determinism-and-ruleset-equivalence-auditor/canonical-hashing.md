# Canonical hashing

Checks that state/prompt/catalog/result hashes are identical across processes and locales and stay stable under mutation.

## Documented intent
- `lat.md/state-model.md`, `lat.md/provenance-integrity.md#Canonical hashing`: canonical key-order hashing with a version domain.

## Current source / runtime
- `canonicalHash` uses `canonicalStringify` (no identity cache); `canonicalHashCached` uses a WeakMap subtree cache but produces byte-identical output. `[source-verified]` (`core/canonical.ts:11–57`).
- `stateHash` uses `canonicalHashCached`; `createSession` builds a fresh state object rather than mutating in place, so the cache cannot go stale. `[source-verified]` (`engine/facade.ts:398–399`; `runner/dispatcher.ts:369–389`).
- `[runtime-probed]` seed 1: `stateHash(run.state) === canonicalHash(run.state)` (`09ca647bb41fbcf6…`); hash changes after `endPhase` (`b136acec276bdacb…`); the pre-tick state's hash is unchanged after the tick.
- `[runtime-probed]` `canonicalStringify({a: undefined})` throws `TypeError` (nested `undefined` unsupported).

## Finding
- **DA-3 (still open, Low):** undefined serialization behavior is a raw `TypeError`; the dispatcher strips undefined for idempotency keys, so agent calls are safe, but the contract is undefined. `[runtime-probed]`, `[source-verified]`.

## Resolved
- Earlier H1 "cached `stateHash` stale after `createSession`" — **not reproducible** (runtime probe above). `[runtime-probed]`.

## Verdict
Hash stability/identity: **pass**. Undefined contract: **minor gap**.
