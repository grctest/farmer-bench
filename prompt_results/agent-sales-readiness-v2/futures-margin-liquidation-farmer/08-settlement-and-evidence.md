# Stage 8 — Settlement and evidence

**Question:** does a fixed-seed 365-day year show margin, P&L and liquidation
landing in cash, receivables, NAV or buyer standing, or is the book cosmetic?

## What the source shows

- Opening debits `margin`/credits `cash`; expiry or forced liquidation posts a
  balanced settlement and updates `finance.cashCents`; the NAV margin bucket
  reads the `margin` ledger balance (`futuresMarginAssetCents`).
- The nightly mark and `marginFloorCents` are persisted, and `get_upcoming_obligations`
  names futures deadlines with enabling tools.
- The `price_spike`/report overlays move the same close the futures mark reads.
- No committed `--seed 1` artifact shows a margin call and liquidation, and no
  targeted probe was run here.

## Verdict

**Works, evidence gap.** Cash and NAV effects are real; the forced-liquidation
path is source-verified but not artifact-verified, and F1 makes its timing
unreliable after a recovery.

## Evidence

Source-verified: `engine/market-system.ts#settleExpiredFutures`,
`#enforceFuturesMaintenance`, `#futuresMarginAssetCents`,
`tools/registry/markets.ts`. Committed-artifact:
`lat.md/events-markets.md` "Contracts and futures". Runtime-probed: none.
