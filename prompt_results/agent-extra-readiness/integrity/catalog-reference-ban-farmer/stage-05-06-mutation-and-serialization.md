# Stages 5-6 - Mutation probe and serialization

Lens: does a catalog edit between sessions change a stored run, and does a
serialized/reloaded snapshot hold ids rather than embedded catalog objects?

## Stage 5 - Mutation probe (source-only)

**What is guaranteed in code.**

- The catalog bundle is deep-frozen at assembly (`src/farmbench/catalog/loader.ts:324`), so a
  running process cannot mutate catalog rows that state might alias.
- `restoreRun` compares the snapshot's stored `catalogHash` with the freshly loaded
  `catalog.hash` and throws on mismatch (`src/farmbench/engine/facade.ts:260-266`).
- `verifyRunManifest` compares `manifest.catalogHash` with the catalog hash supplied by the
  verifier (`src/farmbench/persistence/run-manifest.ts:113-118`) and the archive manifest is
  verified by rebuilding it (`src/farmbench/persistence/archive.ts:250-257`).

**Where the guarantee is not enforced (CAT-01).** `replay --resume` and the replay frame view
build a session directly from a persisted run and a freshly loaded catalog without comparing
`run.meta.catalogHash` to `catalog.hash`:

```
cli.ts:210 -> replay.ts:189 runReplayResume
  -> withSingleRun (replay.ts:206, with-single-run.ts:29-52)
  -> store.readRun (run-store.ts:362-395, meta.catalogHash from run_meta)
  -> loadCatalogBundle (replay.ts:221)
  -> createSession (replay.ts:222-229)
```

`createSession` (`runner/dispatcher.ts:389`) never reads `catalogHash` (grep: no occurrence in
the file); the frame path repeats the pattern at `replay.ts:345-351`. After a catalog edit,
stored ids in the old state resolve against new catalog rows, so derived behavior changes
silently - exactly what the invariant exists to prevent. `restoreRun` would have rejected it,
but replay does not use it.

**No runtime probe.** The mutation probe was not executed; runtime not re-probed. Fixed setup
if run: edit one crop JSON, then `replay --resume` an untouched run and compare the resumed
state hash (strict mode) against the recorded one.

## Stage 6 - Serialization

**What the code does.**

- Snapshot rows store canonical JSON of state plus a state hash; on read,
  `parseSnapshotRow` recomputes the canonical hash, rejects a mismatch with
  `STATE_HASH_MISMATCH`, and runs state invariants
  (`src/farmbench/persistence/snapshot-storage.ts:321-350`).
- The v5 backfill hashes legacy rows (`run-store.ts:972-995`) and read-only stores must already
  be at the current schema (`run-store.ts:859-872`).
- Because `FarmState` is plain JSON data (no class instances, Maps in farm state, or catalog
  rows), a serialized snapshot can only carry ids and scalars. The guard's job is to prove the
  live state has no catalog identity before it is serialized.

**Verdict.** Serialization works and re-verifies integrity on read. The remaining exposure is
the unchecked window between a handler return and the next commit (CAT-02), which
serialization would faithfully persist.
