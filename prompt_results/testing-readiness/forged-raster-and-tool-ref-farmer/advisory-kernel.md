# Advisory kernel

**Verdict: guarded.** `sprayDepositCell` computes tissue damage but has no live system caller.

## Intent

`lat.md/spatial-internals.md#Cell kernels` states `sprayDepositCell` is advisory-only — no live engine system calls it, unlike the water/nutrient/quality kernels used by the grid tick.

## Reality (source-verified)

- `src/farmbench/engine/spatial/kernels.ts:201` — `sprayDepositCell(input: SprayCellInput): SprayCellResult` is exported; the module header names it as deposit = rate × nozzle × coverage × wind-drift.
- A fresh call-site search this pass for `sprayDepositCell` across `src/farmbench/**/*.ts` returned only its definition at `:201` and the module comment at `:17` — no consumer in `grid-tick.ts`, `grid.ts`, `layers.ts`, or any scheduler/spray system.
- By contrast, `waterCellTick`, `nutrientCellTick`, `accumulateQualityTick` and `closeDayCell` are wired into the grid tick.

## Observed

Source-verified this pass. No probe of tissue damage was run.

## Classification

**Guarded.** The kernel cannot produce tissue damage in a live run because nothing calls it; a finding would require a wired caller. (The stale "no callers" claim about `scoreEventResponse` does **not** apply here — that function has a caller.)
