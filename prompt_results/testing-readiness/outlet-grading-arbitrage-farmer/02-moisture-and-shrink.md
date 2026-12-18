# Moisture and shrink by outlet

Design: `lat.md/marketing-channels.md#Elevator and freight` describes drying, freight,
queue time and moisture dockage as grain handling at the elevator;
`lat.md/crop-operations.md#Valuation and moisture` treats moisture as a quality input.
The test objective asks that shrink and moisture dockage apply at every outlet, not
just the elevator.

## Source evidence

Elevator paths apply per-point economics:

- `sell_spot` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:477-575`):
  resolves the crop's drying gate, severe gate, fee rate and shrink rate, rejects above
  the severe gate, then computes `elevatorDryingFeeCents` and `elevatorScaleShrink`
  (`elevator.ts` implementations at lines 202-289) for bushel lots.
- `settle_elevator` (`src/farmbench/tools/registry/logistics.ts:1640-1681`): same
  drying fee and scale shrink on the delivered ticket.
- Night limit-order close (`src/farmbench/engine/market-system.ts:1650-1685`): same
  shrink/fee via `elevatorScaleShrink`.

Non-elevator grain outlets do not:

- `sell_direct` calls `settledLotPriceCents` (`market-channels.ts:1204`) after only the
  shared severe-moisture gate `assertLotSaleable` (`market-channels.ts:826-847`,
  `elevator.ts:446-504`). Neither shrink nor a drying fee is computed there.
- `settledLotPriceCents` itself applies a per-unit dock only for barley and dry beans
  (`market-sale-paths.ts:665-680`); for corn, wheat, soybean, etc. moisture enters only
  through the grade (e.g. `high moisture` = 12% haircut in `grade-discounts.ts:40`) and
  the severe-moisture refusal.

A direct grain channel exists: runtime `get_market_channels` on seed 1 showed
`direct_csa` accepting corn, winter_wheat, soybean, dry_bean, alfalfa and canola at a
22% premium, 600 bu/day.

## Runtime probe (function-level, seed-independent)

5,000 bu of corn at 20% moisture, US No. 2 grade, 460 c/bu mark, drying gate 15%,
6 c/bu/point drying fee and 1.35%/point shrink (catalog midpoints):

| Item | Cents |
|---|---|
| Shared settled price (451 c/bu) x 5,000 bu | 2,255,000 |
| Elevator drying fee (5 points x 6 c x 5,000) | 150,000 |
| Shrink 337.5 bu x 460 c | 155,250 |
| Elevator extra deduction | 305,250 (~13.5%) |

So the same lot is worth ~2,255,000 c at a direct outlet and ~1,952,788 c at the
elevator before any premium. That is an outlet-ranking inversion driven by a missing
dock, not by quality.

## Result

FINDING OG-1. One economic rule (moisture shrink/drying) is enforced on elevator paths
only.
