# Verification

## Method

- Source-only audit of the named `lat.md` docs (`spatial-realism`, `persistence-formats`, `architecture`, `simulation`, `tool-catalog`, `tool-domains`, `design-decisions`) and named source files.
- Caller tracing by workspace grep over `src/`, `scripts/`, `tests/` (`*.ts`).
- No dispatcher probe, `bun` run, app start, full test suite or live model provider, per `_rerun/RULES.md`. The persisted replay was **not re-probed**.
- No source, test, catalog, config or `lat.md` file was modified; writes are confined to this target folder. A transient EIO was not encountered on these paths.

## Verified in source

- `snapshotSessionGrid` → `commitSessionPhase` → `RunStore.commitPhase` → `writeSnapshotImpl` → `persistGridSnapshots` is a live chain.
- `readLatestGridSnapshots` binds to the newest `state_snapshot`, orders by `field_id` and verifies `record_hash`.
- `restoreFieldGrid` validates checksums; `restoreGridSnapshotsForReplay` overlays deltas and re-verifies checksumV2.
- The replay CLI uses both the `--resume` and `run_replay` restore paths.
- No agent tool exposes replay.

## Not verified (needs runtime)

- A mid-season stop, SQLite commit, restart and replay producing the same final `stateHash`.
- `resumedChecksum` equality with the pre-stop live checksum.
- Actual row sizes and delta stats for a 1 m field.

All are marked **not re-probed** in the documents.
