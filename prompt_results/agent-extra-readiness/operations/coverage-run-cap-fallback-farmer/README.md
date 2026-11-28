# README — Coverage-run-cap-fallback farmer (cap-driven permille fallback)

## Lens
The logged permille fallback is triggered by the RLE run cap and cell cap, not raster resolution, and coverage invariants hold.

## Persona
AI agent creating large coverage work orders, pushing rasterization past the RLE run cap and cell cap, reading the fallback note, and checking coverage invariants, varying resolution to confirm the fallback is cap-driven. No live model provider was invoked.

## Deliverables index
- `01-orientation.md` — coverage-encoding/cell-addressing contracts
- `02-order-creation.md` — bounded cell grid initialized
- `03-rasterization.md` — field ops → encoded runs
- `04-run-cap-boundary.md` — `WORK_ORDER_MASK_RUN_CAP` fallback note
- `05-cell-cap-boundary.md` — `WORK_ORDER_MASK_CELL_CAP` silent null
- `06-fallback-text.md` — resolution-independent permille note
- `07-invariant-check.md` — `assertCoverageInvariants` after commit
- `08-evidence-and-settlement.md` — probes and settlement
- `findings-and-fixes.md` — severity-ranked findings

## Bottom line (re-verified against current source)
Run-cap fallback is observable, resolution-independent, and wired into the live effect stream (`scheduler/index.ts:954-966`). **Now fixed:** `assertCoverageInvariants` is now called for every order on every `runTick` via `invariants.ts:154-163`, so the stale "not called after each commit" finding is resolved at the tick level; the cell-cap caller also emits a note for the cells-over-cap case (`:1036-1037`), partially resolving the silent-null finding. Remaining gaps: `coverageGridForOrder` still returns null silently for `cols > MAX_COVERAGE_COLS` or non-standard `cellM`, and there is no structured cap-trigger field or agent-facing coverage-encoding readout.

## Evidence conventions
- **source-verified** = read directly from current `src/`/`lat.md/` this run with a live-caller chain.
- **runtime-probed** = a `--seed 1` probe executed this run; recorded in `08-evidence-and-settlement.md`.
- **committed-artifact** = committed docs/constants read this run.
