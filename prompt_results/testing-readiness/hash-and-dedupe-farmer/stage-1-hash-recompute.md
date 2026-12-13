# Stage 1 - Recompute on mutation

Objective: after an in-place mutation of a persisted field in the in-memory session, `stateHash` (and any cached canonical hash) must reflect the mutation, not a cached value.

Design references: `lat.md/design-decisions.md#Immutable state`, `lat.md/provenance-integrity.md#Canonical hashing`, `lat.md/persistence.md#Canonical state and persistence`.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `stateHash` is a facade export used by `snapshot` and CLI/season code (`src/farmbench/engine/facade.ts:447-449`). |
| Reachable | Yes | `snapshot` calls it (`facade.ts:439`); snapshot writes go through `commitPhase` -> `writeSnapshotImpl` (`src/farmbench/persistence/run-store.ts:1179-1211`). |
| Executed | Not re-probed | Runtime not re-probed; the code path was traced by reading source. |
| Effective | Yes for `stateHash` / snapshot write | `stateHash` returns uncached `canonicalHash(state)` (`facade.ts:448`); `writeSnapshotImpl` serializes once with uncached `canonicalStringify` and hashes those bytes (`src/farmbench/persistence/snapshot-storage.ts:72-73`). |
| Observable/recoverable | Yes | A changed `state_json` against the stored digest raises `PersistedDataError` code `STATE_HASH_MISMATCH` on read (`snapshot-storage.ts:328-350`); covered by `tests/unit/persistence/integrity.test.ts:60-95`. |
| Settled/durable | Yes | JSON and digest are written in the same snapshot row and transaction. |
| Repeatable/economical | Yes | One serialization feeds both stored JSON and digest; no hash cache is consulted. |

## Trace (source-verified)

- Tool/schema: internal facade export, no agent tool.
- Handler: `src/farmbench/engine/facade.ts#stateHash` -> `src/farmbench/core/canonical.ts#canonicalHash` (domain prefix `farmbench-canonical-json-v1` + NUL, then SHA-256).
- Persistence: `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` computes `stateHash = sha256HexUtf8(stateJson)` from the same `canonicalStringify(state)` string used for `state_json` (lines 72-73).
- Envelope: `src/farmbench/runner/dispatcher.ts#envelopeStateHash` (lines 648-652) deliberately reproduces the facade framing with the uncached stringifier; comment says it "stays byte-identical to `stateHash`".
- Cached variant: `src/farmbench/core/canonical.ts#canonicalHashCached` (lines 72-76) uses `canonicalStringifyCached` (lines 39-46), whose WeakMap cache is verified only under `FARMBENCH_VERIFY_CACHE=1` (`canonical.ts:120-131`).

## Observed state changes, rejection codes, score effects

| Path | Change | Rejection code | Score effect |
| --- | --- | --- | --- |
| `stateHash` after in-place mutation | Digest recomputed from current bytes | none | none (hash is provenance, not a score input) |
| Snapshot read of tampered `state_json` | Mismatch detected | `PersistedDataError('STATE_HASH_MISMATCH')` | none |
| Ledger/event row tampered | Mismatch detected | `PersistedDataError('ROW_HASH_MISMATCH')` | none |
| `canonicalHashCached` after in-place mutation of a cached subtree | Stale digest (cache hit) unless verify flag throws | `CanonicalCacheMutationError` (code `CANONICAL_CACHE_MUTATION`) only under `FARMBENCH_VERIFY_CACHE=1` | none |

## Result

**Pass** for the required paths: `stateHash` and the snapshot writer recompute from current state, so an in-place mutation followed by a hash read yields a changed digest.

Caveat: `canonicalHashCached` is the one canonical hash that can return a stale value after in-place mutation, and it has no production caller in `src/farmbench` (only tests, e.g. `tests/unit/zz-todo-v3-contracts.test.ts:1059-1067`). It is a trap rather than a live defect; see F-50-6.
