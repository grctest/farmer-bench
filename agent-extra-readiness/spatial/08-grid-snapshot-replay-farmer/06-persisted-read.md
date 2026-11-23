# Stage 6 — Persisted read

## Question

Driving `readLatestGridSnapshots`, does it read the newest snapshot, verify hashes, and order by field?

## Intended contract (docs)

`lat.md/persistence-formats.md#Grid snapshots` (lines 31–35) names `readLatestGridSnapshots` as the function that "restores the newest." `lat.md/provenance-integrity.md#Snapshot integrity` (lines 13–17) requires re-verification on every read so tampered data fails. `lat.md/persistence-formats.md#Persisted JSON` (lines 19–23) says reads are validated before use and `PersistedDataError` signals tamper.

## What works

`src/farmbench/persistence/grid-snapshots.ts#readLatestGridSnapshots:36`:

1. Selects `id FROM state_snapshot WHERE run_id = ? ORDER BY id DESC LIMIT 1` (line 41) — the newest snapshot, not a scan.
2. Reads `SELECT seed, record_json, record_hash FROM grid_snapshot WHERE snapshot_id = ? ORDER BY field_id` (line 52) — deterministic field ordering.
3. Decodes through `#decodeJsonArtifact` (line 61) and recomputes `sha256HexUtf8(canonicalStringify(record))`, throwing `PersistedDataError('INVALID_PERSISTED_DATA', 'grid snapshot record hash does not match its stored digest')` on mismatch (lines 65–70).

Observed via `.probe-s08-commit.ts`: store facade and direct module both returned 1 record for the newest snapshot, with `seed: '1'` and checksum `4d15b42b…` equal to the live world checksum. In `.probe-s08-replay.ts`, overwriting the newest row's `record_hash` with `deadbeef` produced `PersistedDataError: grid snapshot record hash does not match its stored digest`, confirming the verification is live. Field ordering is by SQL `ORDER BY field_id`, though the fixed seed exposes only one gridded field (`F-001`), so multi-field ordering was not exercised by a probe.

## What is broken or missing for an AI agent

- **No production caller.** Repo-wide grep finds `readLatestGridSnapshots` only at its definition (grid-snapshots.ts:36), the `RunStore` interface (run-store.ts:172), the facade wrapper (run-store.ts:569), and `tests/unit/persistence/run-store.test.ts:440`. Nothing in `src/season`, `src/runner`, `src/cli`, or `src/providers` calls it. The read path exists but is dormant — it is a published helper with no live consumer, which the persona lens treats as a finding.
- **Not on the public surface.** No barrel re-export, no tool (Stage 1). The agent cannot request the newest record or inspect its hash.
- The SHA-256 digest covers the **grid record only**; the binding to the state snapshot is a foreign key (`grid_snapshot.snapshot_id → state_snapshot.id`, migration v9 at `src/farmbench/persistence/migrations.ts:173-186`) whose hash is checked separately by `parseSnapshotRow`. There is no cross-hash tying the raster checksum into `state_snapshot.state_hash`, so a grid record could be swapped between snapshots of the same field without failing either per-row hash. `lat.md/persistence.md#Run store` claims the commit "binds state, transcript, and grid truth together" — the binding is referential, not cryptographic.

## Fix

1. Call `store.readLatestGridSnapshots(runId)` from the replay setup path (Stage 7) and from a new read-only `get_grid_snapshots` tool.
2. Move `readLatestGridSnapshots` onto the public barrel (`src/farmbench/public/persistence.ts`), regenerate the API manifest, and add a dispatcher probe asserting a tool-calling agent can read it.
3. Include the grid record checksum (or a Merkle root over `field_id + checksum`) in the state snapshot's bound hash so grid truth is cryptographically tied to the committed state, and add a tamper test that swaps two snapshots' grid rows.

## Evidence citations

`src/farmbench/persistence/grid-snapshots.ts#readLatestGridSnapshots:36-72`; `src/farmbench/persistence/run-store.ts:172,569`; `src/farmbench/persistence/migrations.ts:173-186`; `tests/unit/persistence/run-store.test.ts:440`; `--seed 1` probes `.probe-s08-commit.ts` fields `viaStoreCount`, `viaDirectCount`, `viaStoreChecksums`, `viaStoreSeeds`; `.probe-s08-replay.ts` field `persistedHashTamperError`.
