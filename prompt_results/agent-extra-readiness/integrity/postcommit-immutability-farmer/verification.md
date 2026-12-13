# Verification and method

## Scope

- Project: `/workspace/farmer-bench` (FarmBench), current `realism_v1` tree.
- Lens: a committed ledger posting or event cannot be rewritten after commit.
- Fixed setup for any cited probe: `--seed 1`, 365-day season, public tool surface.

## What was done

- Read `README.md`, `lat.md/persistence-formats.md#Snapshot storage module`, `lat.md/provenance-integrity.md#Snapshot integrity`, `lat.md/persistence.md`, `lat.md/validity.md`.
- Traced `persistLedgerAndEvents`, `parseSnapshotRow`, `parseHashedRow`, `readLedgerRows`/`readEventRows`, `writeSnapshotImpl`, `commitPhase`, `truncateRunAfter`, migrations v5/v10 and the in-place posting edits in the engine.
- Searched `src/farmbench/persistence` for `UPDATE`, `INSERT OR REPLACE` and `ON CONFLICT`.
- Re-verified every finding at its cited source location.

## Evidence classes

- **source-verified** - file/symbol pair plus live-caller chain. Used for every finding.
- **fixed-seed dispatcher probe** - not used; the overnight re-run rules forbid the app, dispatcher probes and the full test suite.

## Not probed (environment restriction, not a source finding)

- No `--seed 1` season, no dispatcher run, no test suite, no model provider. Runtime is marked **not re-probed**.
- No EIO/mount errors occurred in this target folder; no path was skipped.

## Reading limits

- Focus docs read in full; source read at the cited ranges.
