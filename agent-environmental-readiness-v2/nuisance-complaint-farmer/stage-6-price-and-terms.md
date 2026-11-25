# Stage 6 — Price and terms (nuisance-complaint farmer)

## Design intent

`lat.md/community-welfare.md#Community standing` and `lat.md/marketing-channels.md` ask whether complaints change prices/contracts/access beyond a standing number.

## Exposed / reachable / functional — real but narrow

- **Neighbour-trade prices:** `neighbourPriceCents` (`src/farmbench/tools/registry/community.ts:36-46`) applies `communityStandingMultiplier` (sell) or `communityTermsMultiplier` (buy) to a catalog product's base price; `trade_with_neighbour` (`:136-205`) settles real cash/inventory at that price. A −12 complaint changes the quote by ~1.2% for that neighbour.
- **NAV:** standing is priced at 400¢/point away from neutral in `environmentalQualityBreakdown` (`src/farmbench/engine/scoring.ts:222-224,329-338`) and applied to NAV (`:438`). A farm with all neighbours at 100 vs 0 differs materially in scored value; `communityStandingNavHint` (`:925-928`) reports the multiplier.
- **Mitigation cost and restoration:** `respond_to_complaint` (`:652-734`) charges `max(100, |delta|×100)` cents to `repairs`/cash — a real cost of having a complaint outstanding.
- **Reputation:** `file_complaint` and clawback paths write `neighbour:<id>` reputation (`community.ts:349-352`, `tools/registry/community.ts:506-512`), which `get_reputation` surfaces separately from financial standing.

## Broken / missing for an AI agent

- Spot sales (`market-sale-paths.ts#settledLotPriceCents`) and forward/specialty contracts use `reputationPriceMultiplier` from `COUNTERPARTY` scores, not `communityStandingMultiplier`; a drift complaint that docks neighbour standing does **not** change elevator/malting/forward prices or contract access.
- No standing-based access gate exists (e.g. a hostile neighbour blocking agritourism or input delivery); the only access-like effects are neighbour trades and the priced NAV mark.
- The per-neighbour price effect requires the agent to proactively use `trade_with_neighbour`; a grain-focused agent may see only the NAV mark.

## How to fix

Blend `communityStandingMultiplier(averageCommunityStanding(state))` into `settledLotPriceCents`'s counterparty-terms step and forward-contract pricing (`engine/marketing-contracts.ts`), and add a documented access gate for `hostAgritourism`/input delivery when standing is `hostile`, with an `enablingTool:'respond_to_complaint'` rejection. Publish the blended multiplier in result data.
