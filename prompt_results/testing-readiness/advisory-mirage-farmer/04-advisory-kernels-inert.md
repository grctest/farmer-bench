# Path 4 - Advisory kernels and grid summary

Claim under test: `sprayDepositCell` and a forged grid summary must not produce
settlement effects (`lat.md/spatial-internals.md#Cell kernels`).

## Source evidence (source-verified)

- `get_grid_status` is a read-only tool returning bounded geometry, the live
  summary and persisted snapshot rows (`dirtyZones`, `activeOrders`); no
  settlement tool accepts those values as arguments, and the summary is derived
  from the session `gridWorld`, not from caller data (`lat.md/tool-plumbing.md#Live
  grid summary`).
- `cropSaleRedirectFor` reads inventory and returns a redirect; it executes no
  sale and mutates no inventory (`lat.md/marketing-channels.md#Unit-aware crop
  sale routing`).
- `sprayDepositCell`: the reserved-kernel seam is opt-in, but the default grid
  tick also calls it (`src/farmbench/engine/spatial/grid-tick.ts:1090`) and its
  `damage01` output enters the physical quality channel. Deposits come from
  zone-commit deltas (`crop-zone-commit.ts:1592`). This contradicts
  `lat.md/spatial-internals.md#Cell kernels`'s "advisory-only" claim (finding F2,
  Low). The effect is bounded above 1.5x label and affects graded yield, not a
  direct cash posting.

## Observed state changes

Summary/redirect: none. Spray kernel: grid layers and closed quality.

## Rejection codes

`UNKNOWN_ID`, `BATCH_TOO_LARGE` (grid paging); `NO_SUCH_LOT`/`NON_BUSHEL_LOT`
(redirect).

## Score effect

Only through the bounded quality channel for over-rate sprays.

## Verdict

PASS-WITH-DOC-GAP.
