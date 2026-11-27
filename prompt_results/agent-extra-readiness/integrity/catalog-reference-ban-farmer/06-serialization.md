# Stage 6 — Serialization

## Question

Does a serialized/reloaded snapshot contain ids, not embedded catalog objects, and does reload enforce catalog identity?

## Intended contract (docs)

`lat.md/state-model.md#Canonical envelopes:13-17` says state serializes through typed canonical envelopes with `toCanonical`/`hashCanonical` and `parseCanonicalEnvelope`. `lat.md/persistence-formats.md#Persisted JSON:19-23` says persisted payloads are parsed and validated before use. `lat.md/persistence.md#Run store:7-11` says snapshots are content-hashed so tampered state fails verification on read; `lat.md/persistence.md#Manifests and archives:13-16` says `verifyRunManifest` re-checks state and catalog hashes.

## What works

- A seed-1 mid-season snapshot JSON round-trips cleanly: `parsePersistedState(JSON.parse(json))` succeeds, `stateHash` is stable across the JSON round trip for a clean state, and `canonicalHash('farm-state', state)` produced `7ed8a8f4…`. The snapshot is 12,780 bytes and does not contain catalog definition names (`snapshotContainsCatalogDefinitionName: false`); the stored `cropId: 'corn'` survives.
- JSON re-parsing happens to break the live alias: `sharedRefsInOriginalState: 1` (after the mutation probe) versus `sharedRefsInReparsedState: 0`, and `reparsed.events[0].affectedSystems !== catEvent.affected_systems`.
- The manifest verifier exists and does compare `manifest.catalogHash` (`src/farmbench/persistence/run-manifest.ts:103`), but only when `verifyRunManifest` is explicitly invoked (e.g. CLI `verify-run`).

## What is broken or missing for an AI agent

- **Serialization persists the mutated value.** After the stage-5 catalog edit, `snapshotContainsInjectedValue: true` — the catalog-injected string is written into the durable snapshot even though the runtime `stateHash` cache did not change. The snapshot is not a faithful record of the state the agent saw.
- **Reload does not run the ban guard.** `src/farmbench/persistence/persisted-json.ts#parsePersistedState:76` validates shape only (clock, finance, ledger, collections) and has no catalog parameter; `src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow:246` verifies the stored hash but not catalog references; `src/farmbench/persistence/run-store.ts#readLatestSnapshot:371-384` returns `meta.catalogHash` as metadata without comparing it to a loaded catalog. The only guard-aware entry point, `restoreRun` (`facade.ts:195-219`), has no production caller (stage 2).
- **Consequence:** a session that resumes through the store path gets state with no catalog-reference check and no catalog-hash check; a session that resumes through `restoreRun` gets both checks but is never used in production.

## Fix

1. Add `assertNoCatalogReferences(state, catalog)` to `restoreRun` after `structuredClone` (`facade.ts:202-211`) and make the run store / `readSnapshotImpl` delegate snapshot materialization to `restoreRun` (or a shared helper) with the loaded catalog and stored `catalog_hash`.
2. Extend `parsePersistedState` with an optional catalog argument and call the guard there, so every persistence read path is covered even when `restoreRun` is not used.
3. Compute the snapshot's `state_hash` from a fresh `canonicalHash(state)` at write time (`session-commit.ts`/`snapshot-storage.ts#writeSnapshotImpl`) so an aliased in-place mutation cannot be recorded under a stale hash.
4. Add a regression test that a persisted snapshot after a catalog edit either fails `verifyRunManifest` or contains no catalog-injected values.

## Evidence citations

`src/farmbench/engine/state/canonical.ts#toCanonical:17`, `#hashCanonical:30`, `#parseCanonicalEnvelope:35`; `src/farmbench/persistence/persisted-json.ts#parsePersistedState:76`; `src/farmbench/persistence/snapshot-storage.ts:246,269`; `src/farmbench/persistence/run-store.ts:371-384`; `src/farmbench/persistence/run-manifest.ts:103`; `--seed 1` probe fields `serialization.*`, `silentMutation.afterSerialize.*`.
