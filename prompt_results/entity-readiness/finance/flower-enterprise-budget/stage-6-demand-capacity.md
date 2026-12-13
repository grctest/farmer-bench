# Stage 6 - Demand capacity and unsold bunches

Evidence class: source-verified unless labelled otherwise. Runtime: not re-probed.

## Demand ledger

- `floristDemandCapBunches` draws a per-crop, per-year cap from the seeded `marketing`
  stream in `[FLORIST_DEMAND_MIN_BUNCHES=120, FLORIST_DEMAND_MAX_BUNCHES=480]`.
- `flowerDemandHeadroom` subtracts persisted settlement records (`soldBunches`) for the
  crop/year.
- `settleFloristDemand` refuses a request above headroom (`CAPACITY_EXCEEDED` with
  `hold_flowers`), refuses a second settlement per crop/day (`ALREADY_SETTLED`), records
  one settlement (sold, culled, revenue), and prices takes from the persisted grade. Caller
  headroom/capacity/price arguments are ignored and echoed.
- `flowerDemandRolloverSnapshot` pins keys and cull totals for a year boundary.
- `advanceFlowerEnterpriseNight` files florist settlement notices and vase-life expiry
  deadlines to the inbox/deadline wall.

## The gap

The cap is enforced only by `settle_florist_demand`. Other flower outlets
(`sell_direct`, `sell_product` for finished goods, and any spot path admitting a flower lot)
sell bunches without reading or debiting the demand ledger, so the annual demand does not
limit how many bunches actually sell - an agent can route around the cap. Unsold bunches
held in inventory do keep incurring cooler/vase-life cost and cull, but the over-capacity
sale itself is not refused. This is FBE-08 (High); FBE-06 remains partially open.

Also: `settleFloristDemand` does not consult `lienSaleGuard`, so a pledged flower lot can be
consumed and paid through the florist outlet without a lien release (FBE-09, High; same class
as the collateral audit's LIEN-05).

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Cap is seeded and persisted | `#floristDemandCapBunches`, `#flowerDemandHeadroom` | source-verified |
| Settlement enforces cap and dedupes | `#settleFloristDemand` | source-verified |
| Other outlets do not consume headroom | no `flowerDemand` read outside `flower-enterprise.ts`/diversification | source-verified |
| Settlement skips the lien guard | `#settleFloristDemand` has no `lienSaleGuard` | source-verified |

## Verdict

Partially functional: a real demand ledger exists, but it is not the only flower sale path.
