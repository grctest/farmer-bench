# README — Batch-rollback farmer (captured seams restore atomically)

## Lens
A failed `invokeBatch` restores every mutable seam the snapshot captures; `run` is held by reference and the grid store is deep-cloned.

## Persona
AI agent driving an intra-batch probe from one `--seed 1` session: capture mutable state, submit an `invokeBatch` whose early steps mutate state and whose later step fails, then compare the same session immediately before and after the failed batch. No live model provider was invoked.

## Deliverables index
- `01-orientation.md` — session mutable state before batch
- `02-snapshot.md` — `snapshotSessionMutable` captured seams
- `03-batch-execute.md` — ordered step application
- `04-failure-trigger.md` — deterministic abort + skip later calls
- `05-restore.md` — `restoreSessionMutable` watermarks
- `06-grid-residue.md` — grid raster restored
- `07-resume-carryover-residue.md` — run-by-reference residue
- `08-evidence-and-settlement.md` — intra-batch probe
- `findings-and-fixes.md` — severity-ranked findings

## Bottom line (re-verified against current source)
The intra-batch `--seed 1` probe confirms rollback: state hash identical before/after, debt returned to 0. `run` is held by reference, but tool commits replace `session.run` with a new object, so work-order/carry-over state is restored on the standard path; an in-place nested mutation would still survive. **Now fixed:** `get_grid_status` is a public read tool (`tools/registry/grid.ts:82`) backed by `persistence/grid-snapshots.ts#getGridStatus`, so the stale "no agent tool exposes GridTickSnapshot" finding is resolved. Remaining gaps: no pre-batch watermark read and monotonic guard counters.

## Evidence conventions
- **source-verified** = read directly from current `src/`/`lat.md/` this run with a live-caller chain.
- **runtime-probed** = a `--seed 1` dispatcher probe executed this run; recorded in `08-evidence-and-settlement.md`.
- **committed-artifact** = committed files read this run.
- An advisory-only record or a metric that cannot change a decision is a finding, not a pass.
