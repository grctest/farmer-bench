# Path 5 - No arbitrage from a missing gate

Claim under test: the best price must come from true quality and channel
economics, not a missing gate (`lat.md/scoring.md#NAV and outcomes`).

## Source evidence (source-verified)

- Every crop outlet prices through `settledLotPriceCents` with the same grade
  table, refusal matrix and hold gate, so a defect cannot be hidden by
  switching channel.
- Direct channels pay a premium scaled by buyer standing and charge labour
  (1,800 c/h) with capacity caps (`lat.md/marketing-channels.md#Direct
  channels`); specialty channels trade premium for cleanout/isolation
  (`lat.md/compliance-trade.md#Specialty contracts and identity
  preservation`); the florist channel has its own demand cap and bunch unit.
- Processed finished goods are priced from their register quote
  (`bookValueIsCostBasisOnly`), so book value never caps or inflates them.
- The elevator's moisture dock and shrink are the one channel-specific
  quantity adjustment that is not mirrored elsewhere (path 2, finding F1).
- `settledLotPriceCents` never lets a booked lot value or counterparty floor
  turn a zero market quote into cash, and reputation/delivery-miss terms apply
  after the grade floor.

## Observed state changes

Sale consumes the lot, posts cash and (for direct/elevator) adjusts standing.

## Rejection codes

Shared grade/hold/unit codes; channel capacity codes.

## Score effect

The remaining cross-channel spread is either paid for with labour/capacity or
is the moisture-dock gap.

## Verdict

PARTIAL (source-verified): one unpriced parity gap, otherwise consistent.
