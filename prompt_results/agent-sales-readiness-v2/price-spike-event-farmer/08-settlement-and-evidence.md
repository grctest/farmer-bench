# Stage 8 — Settlement and evidence

**Question:** does a fixed-seed 365-day year show the bumped price landing in
cash, receivables, NAV or buyer standing, or is the event cosmetic?

## What the source shows

- A sale during the spike calls `sellSpotLot`, which posts a balanced ledger entry
  to `cash`/`crop_sales` and updates `finance.cashCents`; `recordBuyerSale` moves
  elevator standing on limit fills.
- NAV marks inventory at the bumped market price while the spike is active
  (`computeNav` reads market value), so the bump is visible even before a sale.
- The event is seeded and deterministic per seed; `marketEventReadout` and the
  spike notices are the audit trail.
- There is no committed `--seed 1` spike-timed sale artifact, and no targeted
  probe was run here.

## Verdict

**Works, evidence gap.** Not cosmetic: the same close prices the sale and NAV.
Missing: a committed probe showing realized proceeds with and without the
spike, and a check that the spike crop breadth is intentional (F1).

## Evidence

Source-verified: `engine/markets.ts#sellSpotLot`,
`engine/market-system.ts#createMarketSystem`,
`engine/scoring.ts#computeNav`. Committed-artifact: none specific.
Runtime-probed: none.
