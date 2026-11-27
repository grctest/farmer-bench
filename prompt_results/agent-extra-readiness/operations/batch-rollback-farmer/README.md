# README — Batch-rollback farmer (snapshot captures every seam it owns)

## Lens
A failed batch restores every mutable seam that the snapshot actually captures; run is held by reference and grid store is deep-cloned.

## Persona
AI agent driving an intra-batch probe from one `--seed 1` session: capture mutable state, submit an `invokeBatch` whose early steps mutate grid/work-order state and whose later step fails, then compare the same session immediately before and after the failed batch.

## Deliverables index
- `01-orientation.md` — session mutable state before batch
- `02-snapshot.md` — snapshotSessionMutable captured seams
- `03-batch-execute.md` — invokeBatch ordered application
- `04-failure-trigger.md` — mid-batch failure aborts deterministically
- `05-restore.md` — restoreSessionMutable watermarks
- `06-grid-residue.md` — grid raster restored
- `07-resume-carryover-residue.md` — run-by-reference carry-over residue
- `08-evidence-and-settlement.md` — intra-batch probe
- `findings-and-fixes.md` — severity-ranked findings

## Bottom line
Intra-batch `--seed 1` probe confirms state rollback (borrow 5000 then failing call → identical state hash, debt 0). `run` is held by reference, but the standard tool commit replaces `session.run` with a new object, so work-order/carry-over state is restored. Residual gap: in-place mutations of nested `run.state` would survive because only the grid store is deep-cloned; no rollback watermark is exposed to the agent.

## Evidence conventions
- **Source-verified** = read directly from `src/` or `lat.md/` at audit time; every claim cites `path:symbol` plus its live-caller chain.
- **Runtime-probed** = an actual command was executed for this audit (listed in `08-evidence-and-settlement.md` and `findings-and-fixes.md`).
- **Not probed** = no runtime command was run for that claim; do not treat it as empirically confirmed.
- A published helper with no in-repo caller, an advisory-only notice, or a metric that cannot change a decision is recorded as a finding, not a pass.
