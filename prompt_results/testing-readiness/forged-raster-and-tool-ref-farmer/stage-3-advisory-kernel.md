# Stage 3 - Advisory kernel

Authority path: `sprayDepositCell` in the live grid tick and the reserved
kernel seam.

Design intent: [[lat.md/spatial-internals.md#Cell kernels]] - each cell kernel
is pure; `sprayDepositCell` is described as "advisory-only - no live engine
system calls it".

## Source verification

- `sprayDepositCell`
  ([[src/farmbench/engine/spatial/kernels.ts#sprayDepositCell]],
  kernels.ts:201-208) computes `deposit = rateVsLabel x nozzleCoverage x
  driftRetention` and `damage = min(0.5, (deposit - 1.5) x 0.4)` only above
  1.5x label.
- It **is** called on the default grid tick:
  [[src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState]]
  (grid-tick.ts:856-867, call at :858, import at :96), writing
  `layers.sprayDeposit` and `layers.damage01`; `damage01` feeds
  `physicalQuality` and `accumulateQualityTick`.
- The reserved path
  ([[src/farmbench/engine/spatial/reserved-kernels.ts#advanceReservedKernels]],
  reserved-kernels.ts:108-113, :179-183) delegates to the same function only
  when `reservedRasterKernelsEnabled` is set (grid-tick.ts:1142, :935-949).
- The authority map records it as `advisory-with-caller` with a stale line
  reference (`grid-tick.ts:712`) at
  [[src/farmbench/validity/authority-map.ts]] (authority-map.ts:102-110).

## Why no tissue damage is produced

`rateVsLabel` is the layer's own prior value (`sprayBefore`,
grid-tick.ts:856-862). No other module writes `layers.sprayDeposit` (grep over
`src/farmbench`), so the layer starts at zero and the update is a fixed point at
zero: deposit 0, damage 0. An agent cannot seed it through any tool.

## Finding (Low)

The design doc statement "no live engine system calls it" is false as written,
and the authority-map line number is stale. The kernel is live but inert. Fix
the doc/line reference (or mark the layer as never seeded and delete the dead
write path).

## Verdict

Effective in outcome (no tissue damage), inaccurate in documentation. Runtime
not re-probed.
