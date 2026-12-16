# Path 3 - Advisory kernel

Claim under test: `sprayDepositCell` must have no live system caller that
produces tissue damage (`lat.md/spatial-internals.md#Cell kernels`).

## Source evidence (source-verified)

- `sprayDepositCell` lives in `src/farmbench/engine/spatial/kernels.ts`; it
  computes deposit = rate x nozzle coverage x drift retention and applies
  tissue damage only above 1.5x label (slope 0.4, capped 0.5).
- It is called by `src/farmbench/engine/spatial/reserved-kernels.ts#advanceReservedKernels`
  (the opt-in reserved-raster seam) **and** by the default per-cell loop in
  `src/farmbench/engine/spatial/grid-tick.ts:1090`, which writes
  `layers.sprayDeposit` and `layers.damage01`; `damage01` feeds
  `physicalQuality` in `accumulateQualityTick`.
- Spray deposits are written on the live path by zone-commit deltas
  (`src/farmbench/engine/crop-zone-commit.ts:1592` writes
  `sprayDeposit: applied / label.maxRateLPerAcre`) and applied to the layer in
  `grid-tick.ts` (around `:519`), so an over-label spray can produce per-cell
  damage.
- `lat.md/spatial-internals.md#Cell kernels` states that `sprayDepositCell` is
  "advisory-only - no live engine system calls it". The source contradicts
  that (finding F1).

## Observed state changes

`sprayDeposit` and `damage01` layers change after an over-rate spray; `q_day`
closes from the quality channels.

## Rejection codes

Spray label gates refuse an over-label booking (`LABEL_RATE_EXCEEDED`), so the
damage path is for accepted-but-overlapping/partial passes.

## Score effect

`damage01` lowers the physical quality channel, hence graded yield/NAV.

## Verdict

PARTIAL. The "no live caller" claim is stale; the kernel is live and its effect
is bounded.
