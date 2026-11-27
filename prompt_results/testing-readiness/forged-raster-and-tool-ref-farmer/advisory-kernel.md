# Advisory kernel

**Verdict: guarded.** `sprayDepositCell` computes tissue damage but has no live system caller.

## Intent

`lat.md/spatial-internals.md#Cell kernels:13` states `sprayDepositCell` is advisory-only — no live engine system calls it, unlike the water/nutrient/quality kernels used by the grid tick.

## Reality (source-verified)

- `src/farmbench/engine/spatial/kernels.ts:201` — `sprayDepositCell(input: SprayCellInput): SprayCellResult` is exported; the module header at `:17` names it as deposit = rate × nozzle × coverage × wind-drift.
- A call-site search for `sprayDepositCell` across `src/farmbench/**/*.ts` returned only its definition and the module comment — no consumer in `grid-tick.ts`, `grid.ts`, `layers.ts`, or any scheduler/spray system.
- By contrast, `waterCellTick`, `nutrientCellTick`, `accumulateQualityTick` and `closeDayCell` are the kernels wired into the grid tick (documented at `lat.md/spatial-internals.md:11-13`).

## Observed

Source-verified only. No probe of tissue damage was run.

## Classification

**Guarded.** The kernel cannot produce tissue damage in a live run because nothing calls it; a finding would require a wired caller.

## Fix pointer

`findings-and-fixes.md` records this as a verified guard rather than a defect, and notes that the stale "no callers" claim for `scoreEventResponse` does **not** apply here.
