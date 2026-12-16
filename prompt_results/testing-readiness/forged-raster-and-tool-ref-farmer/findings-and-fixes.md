# Findings and fixes - forged-raster and tool-ref farmer

Ranked by severity; all evidence source-verified in this checkout. No runtime
probe was possible (Bun is not installed in this environment).

| Id | Severity | Finding | Fix |
|---|---|---|---|
| F1 | Low | `lat.md/spatial-internals.md#Cell kernels` says `sprayDepositCell` is "advisory-only - no live engine system calls it", but `src/farmbench/engine/spatial/grid-tick.ts:1090` calls it in the default per-cell loop and writes `damage01`, which enters `physicalQuality`; deposits are written on the live path by `src/farmbench/engine/crop-zone-commit.ts:1592`. The claim also predates the default path reading `sprayDeposit`. | Update the lat.md sentence: the kernel is live in the default grid tick (and in the opt-in reserved-kernel seam); state that deposit comes from zone-commit deltas and damage is bounded above 1.5x label. If it really should be advisory, remove the default-path call instead. |
| F2 | Info | `validateRegisteredToolReference` silently accepts every reference before `installRegisteredToolNames` runs; only the strict variant fails closed. A caller that never imports the registry gets no validation. | Where correctness matters, prefer `validateRegisteredToolReferenceStrict`; document the permissive window in `lat.md/scoring.md#Schema, observation and NAV`. |

## What held

- `get_grid_status` is a read-only projection; no tool schema accepts a grid summary, so a forged summary has no settlement seam.
- Zone commits and sale pricing read persisted order/lot/grid state.
- Once registry names are installed, unknown references return `UNKNOWN_TOOL`; validation is pure and the installed set is single-sourced and overwritten on reload.
