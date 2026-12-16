# Stage 4 — Standing

Question: does standing dock translate into economics?

## What works

- **source-verified** standing is clamped 0..100 starting at 50, banded ally/friendly/neutral/strained/hostile at 85/65/35/15; `recordNeighbourComplaint` docks 12 by default (kind magnitudes can differ), `adjustNeighbourStanding` applies a bounded delta, and `communityStandingMultiplier(standing)` is `0.95 + standing/1000` (0.95–1.05) while `communityTermsMultiplier` moves terms 0.001 per point.
- **source-verified** consumers include priced spray standing (`work-order-planning.ts:549`), neighbour market terms (`community.ts:1142`), apiary buyer standing and the NAV neighbour-standing bucket in `environmentalQualityBreakdown`.
- **source-verified** the standing book survives snapshot round-trips (invariant `assertStandingReloadRoundTrip`).

## Gaps

- The price multiplier spans only ±5%, so twelve 12-point complaints (dropping 100→0) change a price by 10% in total - consequential but small against yield noise.
- Standing is per neighbour but `communityStandingMultiplier` is called with the *nearest* neighbour in spray paths, so a complaint from a distant neighbour may not reach the priced path at all.

## Fix

- Price local exchange terms against the specific counterparty's standing (already done for market terms) and publish the standing-to-price mapping in the market readout.
