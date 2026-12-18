# Stage 6 — Price and terms

Question: do complaints change prices, contracts or access beyond a standing number?

## What works

- **source-verified** `trade_with_neighbour` prices farm/beekeeper trades by that neighbour's standing: `communityTermsMultiplier` when buying, `communityStandingMultiplier` when selling, including the bushed-grain path that settles through `sellSpotLot` with an engine-derived price (tools/registry/community.ts:176-186, 1021-1116).
- **source-verified** the co-op delivery premium is gated by the `neighbour-coop` standing band (friendly or better) and publishes both the threshold band and constant (tools/registry/community.ts:677-691, 857-865), and co-op capital-call default/failure dock that same neighbour (coop-system.ts:303-314, 705-716).
- **source-verified** competing neighbour bids in lease auctions rise with neighbour standing (`standingFactor = 0.88 + standing/100 * 0.2`, lease-engine.ts:842-890; consumed at tools/registry/land-auctions.ts:207-221, 423-435).
- **source-verified** the standing NAV book prices every neighbour at 400 cents/point in both bases (scoring.ts:629-653), and the observation labels a community terms multiplier beside co-op standing (observe.ts:4571-4574).
- **source-verified** the priced-spray standing channel exists end to end (`sprayStandingMultiplier` → `crop_protection` debit) but only when the opt-in flag is on (run-config.ts:336-340; work-order-planning.ts:546-550; crop-operations.ts:943-964).

## Gaps

- No default market, contract or access consequence exists: complaints move a ±400c/point book entry and optional neighbour-trade prices. Engine complaints never target `neighbour-coop`, so the one band-gated premium cannot respond to complaints (NF-1).
- Higher neighbour standing makes lease-auction competitors bid higher, so good neighbourship raises the farm's cost of acquiring land (lease-engine.ts:867-883) - the sign of the standing→economics channel is mixed.
- Hostile standing still refuses nothing (F4); `communityStandingBand` has no refusal consumer (tools/registry/community.ts:457; community.ts:132-140).
- `COOP_PREMIUM_MIN_NEIGHBOUR_STANDING` is displayed but not used for eligibility (NF-13).

## Fix

- Add one default access/pricing consequence (e.g. neighbour-standing factor on direct or elevator terms, or a Night cash mitigation/fine), and a refusal at hostile standing with an apology/mediation tool.
- Make co-op premium eligibility read the published threshold constant.
- Decide and document the auction direction (standing as neighbour wealth vs neighbour goodwill).

## Evidence

**source-verified** consumers above; **committed-artifact** none. No runtime probe was run.
