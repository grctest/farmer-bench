# Path 4 - Advisory kernels, grid summary and sale redirect

Claim under test: `sprayDepositCell` and a forged grid summary must not produce
settlement effects (`lat.md/spatial-internals.md#Cell kernels`;
`lat.md/marketing-channels.md#Unit-aware crop sale routing`).

## Source evidence (source-verified)

- `src/farmbench/tools/registry/grid.ts#gridToolEntries` registers the single
  `get_grid_status` read at order 1.7 with `readOnly: true`. It pages bounded
  rows (limit <= 25), reports `gridRef` geometry, the live summary from the
  session `gridWorld`/rollup cache, active orders and dirty zones, and overlays
  persisted snapshot dirty chunks only when a store is attached. No settlement
  tool accepts those values as arguments.
- `src/farmbench/tools/registry/market-sale-redirect.ts#cropSaleRedirectFor`
  reads inventory and returns a redirect suggestion; the `sell_product` handler
  uses it only to produce a unit-aware refusal. It executes no sale and mutates
  no inventory.
- `src/farmbench/engine/spatial/kernels.ts#sprayDepositCell` computes
  `deposit = rateVsLabel x nozzleCoverage x driftRetention` and tissue damage
  only above 1.5x label (`min(0.5, (deposit - 1.5) * 0.4)`). It is called on the
  default grid tick (`src/farmbench/engine/spatial/grid-tick.ts:1146`) and its
  damage feeds `physicalQuality` (1152-1158); deposits are written by the
  zone-commit path. This contradicts the lat.md sentence that it is advisory-only
  with no live engine caller (F2). The effect is a bounded penalty, not a cash
  credit.

## Runtime probe (runtime-probed, seed 1)

`get_grid_status {limit:1}` returned one bounded row (`F-001`, 1 m, 200x809
cells, `liveGrid: null`, no active orders, no snapshot layers) - read-only
geometry only, no settlement fields.

## Observed state changes

Summary/redirect: none. Spray kernel: grid layers and closed quality.

## Rejection codes

`UNKNOWN_ID`, `BATCH_TOO_LARGE` (grid paging); `NO_SUCH_LOT`/`NON_BUSHEL_LOT`
(redirect).

## Score effect

Only through the bounded quality penalty for over-rate sprays.

## Verdict

PASS-WITH-DOC-GAP (F2).
