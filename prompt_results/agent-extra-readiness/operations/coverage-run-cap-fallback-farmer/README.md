# README — Coverage-run-cap-fallback farmer (cap-driven permille fallback)

## Lens
The logged permille fallback is triggered by the RLE run cap and cell cap, not raster resolution, and coverage invariants hold.

## Persona
AI agent creating large coverage work orders, pushing rasterization past the RLE run cap and cell cap, reading the fallback note and checking coverage invariants, varying resolution to confirm the permille fallback is cap-driven rather than resolution-driven.

## Deliverables index
- `01-orientation.md` — coverage-encoding/cell-addressing contracts
- `02-order-creation.md` — bounded cell grid initialized
- `03-rasterization.md` — field ops → encoded runs
- `04-run-cap-boundary.md` — WORK_ORDER_MASK_RUN_CAP fallback note
- `05-cell-cap-boundary.md` — WORK_ORDER_MASK_CELL_CAP silent null
- `06-fallback-text.md` — resolution-independent permille note
- `07-invariant-check.md` — assertCoverageInvariants after commit
- `08-evidence-and-settlement.md` — fixed-seed evidence
- `findings-and-fixes.md` — severity-ranked findings

## Bottom line
Run-cap fallback is observable and resolution-independent. The cell-cap null is silent at its source and `assertCoverageInvariants` is not called after each zone commit, so two prompt claims are only partly true.

## Evidence conventions
- **Source-verified** = read directly from `src/` or `lat.md/` at audit time; every claim cites `path:symbol` plus its live-caller chain.
- **Runtime-probed** = an actual command was executed for this audit (listed in `08-evidence-and-settlement.md` and `findings-and-fixes.md`).
- **Not probed** = no runtime command was run for that claim; do not treat it as empirically confirmed.
- A published helper with no in-repo caller, an advisory-only notice, or a metric that cannot change a decision is recorded as a finding, not a pass.
