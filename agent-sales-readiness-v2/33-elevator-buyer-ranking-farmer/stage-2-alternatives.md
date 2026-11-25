# Stage 2 — Alternatives

The agent expects buyers ranked by net revenue — not headline price — with basis and premiums folded in. **Partly ready:** the ranking function is live and does the right arithmetic, but there is no engine basis/premium data for any eligible elevator buyer, so the ranking degenerates to shortest freight distance.

## What works

- `elevatorBuyerAlternatives` (`src/farmbench/engine/elevator.ts:469-548`) folds basis, premium, moisture discount, drying, freight and queue idle cost into `netRevenueCents` (`:506-523`) and sorts by net revenue desc, queue wait asc, buyer id (`:542-547`).
- It is called by `rankHaulDestinations` (`src/farmbench/tools/registry/logistics.ts:260-265`), which supplies catalog-derived premiums and state-derived basis (`:219-258`).

## What is broken or missing for an AI agent

- **F-01:** `engineBuyerTermsOverrides` (`logistics.ts:146-167`) has no production writer, so `basisCentsPerBu` is 0 for every buyer (`:247`). The only catalog price premiums are `direct_csa` 22% and `food_hub` 8% (`src/farmbench/catalog/data/markets/markets.json`), both `channel_type:'direct'` and removed by the filter at `logistics.ts:212-218`. Every eligible buyer therefore shares the same market price and zero basis.
- The winner is always the shortest-haul `spot_elevator` (18 km) versus `coop_contract` (28 km) (`logistics.ts:88-96`) unless competitor queue idle cost is large enough to flip it (stage 5).

## How to fix

1. Populate `buyerTermsOverrides` from engine/catalog state (regional basis per buyer/crop, non-direct channel premiums where certification gates pass), and add a seeded assertion that a basis or premium can flip the winner.
2. Include premium-bearing channels when their gate passes instead of filtering all `direct` channels unconditionally. [[lat.md/events-markets#Markets and prices]]

## Evidence

Source-verified: `elevator.ts:469-548`; `logistics.ts:88-96,146-167,212-258`; `src/farmbench/catalog/data/markets/markets.json` (`price_premium_pct`, `channel_type`). Fixed-seed probe unavailable (F-08). [[lat.md/marketing-channels#Elevator and freight]]
