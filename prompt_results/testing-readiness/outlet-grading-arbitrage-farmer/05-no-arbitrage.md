# No arbitrage

Design: `lat.md/scoring.md#NAV and outcomes` - a parity breach is a scoring defect because
the best price must come from true quality and channel economics, not a missing gate.

## Analysis

- Channel premiums are real state-derived economics: `direct_csa` pays 22% over spot
  scaled by buyer standing (`direct-channels.ts#directPremiumPct`,
  `#directSalePriceCents`), with daily capacity and packing labour. A higher direct
  price for a *sound dry* lot is legitimate.
- The illegitimate part is the missing moisture dock (OG-1): a 20%-moisture corn lot
  avoids ~305,250 c of elevator shrink/drying by selling direct, while the direct buyer
  applies no per-point moisture adjustment. The outlet ranking is then driven by a
  missing gate.
- Settlement prices are state-derived: `settledLotPriceCents` never accepts a caller
  mark, and direct premiums are capped by standing/capacity. A caller cannot name a
  price.
- The redirect is advisory and executes no sale, so it cannot itself be arbitraged.

## Result

FINDING OG-1 is the arbitrage. With it fixed, the remaining direct-vs-elevator price
difference is premium, capacity and labour, which is intended channel economics.
