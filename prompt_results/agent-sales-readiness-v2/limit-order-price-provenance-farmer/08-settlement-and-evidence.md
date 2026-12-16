# Stage 8 — Settlement and evidence

**Question:** does a fixed-seed 365-day year show any fill landing in cash,
receivables, NAV or buyer standing, or are both price surfaces cosmetic?

## What the source shows

- Limit fills post cash and standing on a live Night path, and the order id keys
  the notices and `sellSpotLot` posting, so a replay cannot double-settle.
- Base prices are catalog-sourced in live runs and hashed into state; the
  fallback literals and volatility are untagged.
- There is no committed `--seed 1` artifact isolating a limit-order fill; no
  targeted probe was run here.

## Verdict

**Not cosmetic.** The fill surface is real settlement. The provenance surface is
live for catalog base prices but has unregistered literals (F1). Evidence gap:
no committed fill probe.

## Evidence

Source-verified: `engine/market-system.ts#settleLimitOrdersNight`,
`engine/markets.ts#sellSpotLot`, `engine/scenario.ts`.
Committed-artifact: `lat.md/events-markets.md` "Markets and prices".
Runtime-probed: none.
