# Stage 6 - Serialization

**Question:** confirm a serialized/reloaded snapshot contains ids, not embedded catalog objects.

## What works

- `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` (lines 62-104) serializes once with `canonicalStringify(state)` and feeds the same string to both the stored `state_json` and its SHA-256 `state_hash`. A cached subtree cannot produce a stale digest because the uncached serializer is used.
- `canonicalStringify` (`src/farmbench/core/canonical.ts` lines 88-215) is strict: it rejects non-finite numbers, unsafe integers, sparse arrays, accessors, symbol keys, non-plain prototypes (class instances), circular references and the reserved `$farmbenchType` key. A live catalog object with a non-plain prototype cannot be stored as-is; a plain catalog row would be stored by value.
- `parseSnapshotRow` (`snapshot-storage.ts` lines 338-360) recomputes the canonical hash on read and rejects a mismatch with `STATE_HASH_MISMATCH`, then runs `assertStateInvariants`. `parsePersistedState` (`persisted-json.ts` lines 100-188) shape-checks the decoded state before it is trusted.
- Ledger and event rows get their own per-row digests (`snapshot-storage.ts` lines 142-230, 260-294), and `readLedgerRows`/`readEventRows` verify them on read.

## What is broken or missing for an AI agent

- **Serialization proves values, not alias-freedom.** A live catalog reference and a detached copy serialize to identical bytes. The identity guarantee therefore rests entirely on the write-side guard (stage 4), not on the serializer or on `parseSnapshotRow`, which has no catalog to check against.
- **Detachment proof is not serialized (F2).** The in-memory markers that let a detached EPD row pass `assertNoCatalogReferences` are not part of the snapshot, so the reloaded state is indistinguishable from an embedded catalog copy and is rejected in a new process.
- **A non-enumerable catalog reference would be silently dropped, not detected (F7).** `canonicalStringify` ignores non-enumerable keys, and `collectObjectReferences` does too.

## How to fix

- Persist the catalog hash and detachment evidence beside the snapshot so a read can distinguish "detached copy" from "live alias" (F2).
- Keep the strict canonical serializer as the tamper check; do not try to make it an alias detector.
- Close the non-enumerable gap in the collector (F7).

## Evidence

- Source-verified: `snapshot-storage.ts` lines 55-104, 142-230, 260-294, 338-360, 363-387; `core/canonical.ts` lines 12-70, 88-215; `persisted-json.ts` lines 100-188; `advanced-systems-state.ts` lines 268-284.
- Docs-verified: `lat.md/persistence.md#Canonical state and persistence`; `lat.md/state-model.md#Canonical envelopes`.
