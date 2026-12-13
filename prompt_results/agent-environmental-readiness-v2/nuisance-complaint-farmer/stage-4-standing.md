# Stage 4 - Standing: does a standing dock translate into economics?

## What works (source-verified)

- Standing is bounded 0-100 (default 50) and banded ally/friendly/neutral/strained/hostile
  (`src/farmbench/engine/community.ts#communityStandingBand`,
  `#COMMUNITY_DEFAULT_STANDING`).
- It is priced into NAV: the environmental-quality breakdown includes a signed standing
  adjustment at 400 cents per neighbour standing point away from the neutral 50
  (`src/farmbench/engine/scoring.ts`, `STANDING_CENTS_PER_POINT`, `NEUTRAL_STANDING_POINTS`).
- It is priced into neighbour trade: `neighbourPriceCents` applies
  `communityStandingMultiplier` (sales) or `communityTermsMultiplier` (purchases) to the
  catalog base price in the community tool's buy/sell path
  (`src/farmbench/tools/registry/community.ts`).
- `adjustNeighbourStanding` clamps and stamps the interaction day, and the reputation graph is
  mirrored in the same transition (`src/farmbench/engine/community.ts#adjustNeighbourStanding`,
  `mirrorNeighbourReputation`).

## What is broken or missing

- **The spray path is advisory.** `pricedSprayStandingMultiplier` computes the neighbour standing
  multiplier for spray bills but its row is published with `basis:
  'pricedSprayStandingMultiplier'` and `settlementInput: false`
  (`src/farmbench/tools/work-order-planning.ts#sprayBillPricing`); no spray charge settles on it.
- **Neighbour-gated.** With no neighbours in state, `averageCommunityStanding` returns 50 and the
  standing lever does nothing; the NAV book is a per-neighbour sum only where neighbours exist.
- The multipliers are narrow: 0.95-1.05 for sales and 0.95-1.05 for terms across the full 0-100
  range, so a hostile neighbour still trades at 95% of list.

## How to fix

1. Make the spray bill multiplier a settlement input (or delete the advisory row).
2. Widen the price/terms response so hostile standing has a material cost.
3. Publish the per-neighbour NAV contribution so the standing book is inspectable.
