# Verification and method

## Scope

- Project: `/workspace/farmer-bench` (FarmBench), current `realism_v1` tree.
- Lens: append cursors advance exactly once per commit; replay cannot skip or duplicate rows.
- Fixed setup for any cited probe: `--seed 1`, 365-day season, public tool surface.

## What was done

- Read `README.md`, `lat.md/persistence-formats.md#Snapshot storage module`, `lat.md/provenance-integrity.md#Snapshot integrity`, `lat.md/runner-internals.md`, `lat.md/persistence.md`.
- Traced `readWatermarks`/`writeWatermarks`, `persistLedgerAndEvents`, `commitPhase`, `commitSessionPhase`, `checkpointRun`/`truncateRunAfter`, `parseSnapshotRow`, `readLedgerRows`/`readEventRows` and the replay timeline builder.
- Re-verified every finding at its cited source location.

## Evidence classes

- **source-verified** - file/symbol pair plus live-caller chain. Used for every finding.
- **fixed-seed dispatcher probe** - not used; the overnight re-run rules forbid the app, dispatcher probes and the full test suite.

## Not probed (environment restriction, not a source finding)

- No `--seed 1` rollback/replay run, no dispatcher run, no test suite, no model provider. Runtime is marked **not re-probed**.
- No EIO/mount errors occurred in this target folder; no path was skipped.

## Reading limits

- Focus docs read in full; source read at the cited ranges.
