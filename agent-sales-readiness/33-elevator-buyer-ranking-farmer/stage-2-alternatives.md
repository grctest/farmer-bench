# Stage 2 — Alternatives

Does `elevatorBuyerAlternatives` have a live caller and does it rank on net revenue rather than headline price? **Yes on both counts, but the ranking is effectively freight-only.** The helper is correctly wired into four production paths and sorts on net revenue, yet the catalog supplies every non-direct buyer the same headline price and no basis or premium, so the only differentiator is distance.

## What works

- `elevatorBuyerAlternatives` (`src/farmbench/engine/elevator.ts:435-511`) computes disposition, moisture discount, basis, premium, drying, transport and throughput per buyer, then sorts by `netRevenueCents` desc, `queueWaitHours` asc, `buyerId` (`elevator.ts:505-510`) — headline `priceCentsPerBu` is only one term (`:472-481`).
- It has a real production caller: `rankHaulDestinations` (`src/farmbench/tools/registry/logistics.ts:92-167`, call at `:161`), which builds `ElevatorBuyerTerms` from the market catalog, grain-handling profile and booked queues (`:112-160`) and is itself called by `haul_load` (`:333`), `settle_elevator` (`:604`), `sell_spot` (`src/farmbench/tools/registry/markets.ts:244`) and `store_root_crop` overflow (`src/farmbench/tools/registry/storage.ts:745`). [[lat.md/tool-catalog#Markets and logistics]]
- Unit tests pin the ordering and the helper contracts (`tests/unit/engine/physical-delivery-hauling.test.ts:133-165`; `tests/unit/engine/markets-slot-depth.test.ts:448-507`). [[lat.md/marketing-channels#Elevator and freight]]

## What is broken or missing for an AI agent

- **The catalog gives the ranking almost nothing to rank on.** `rankHaulDestinations` sets `priceCentsPerBu: price` from `marketPrice(market, marketCrop(crop))` for every channel (`logistics.ts:109-110,131-135`), so headline price is identical. `basisCentsPerBu` comes only from `overrides` (`:150`) which no production caller passes, and the catalog schema has no basis field (`src/farmbench/catalog/schemas.ts:314-340`).
- **The only premium-bearing channels are excluded.** `direct_csa` (22%) and `food_hub` (8%) carry `price_premium_pct` (`catalog/data/markets/markets.json:68,93`), but `rankHaulDestinations` filters `channel_type !== 'direct'` (`logistics.ts:124-130`). Eligible `spot_elevator` and `coop_contract` have no premium, so premium is always 0 for a corn/soybean sale.
- Consequently the winner is deterministic on distance: `spot_elevator` (18 km) always beats `coop_contract` (28 km) under `PROVISIONAL_FREIGHT_CENTS_PER_KM` × truck loads (`logistics.ts:68-80,161-166`). No amount of basis injection through the public surface can change it (F-02/F-03).
- `selectElevatorBuyer` (`elevator.ts:514-528`), the documented "chooses among alternatives" entry point, has no production caller — only re-exports and tests. [[lat.md/marketing-channels#Elevator and freight]]

## How to fix

1. Add state/catalog-derived `basisCentsPerBu` to market channels (or a grain-handling regional-basis table) so `rankHaulDestinations` can populate `ElevatorBuyerTerms.basisCentsPerBu` without caller overrides.
2. Stop excluding premium-bearing channels wholesale: include `direct`/`food_hub` rows when the crop and any certification gate are met, and apply their `price_premium_pct` as `premiumCentsPerBu` (the code comment at `logistics.ts:88-90` already claims this).
3. Replace `rankHaulDestinations`'s direct call to `elevatorBuyerAlternatives` with `selectElevatorBuyer`, or delete the unused selector so there is one documented path.

## Evidence

Source-verified: `elevator.ts:435-511,514-528`; `logistics.ts:92-166,333,604`; `markets.ts:244`; `storage.ts:745`; `catalog/schemas.ts:314-340`; `catalog/data/markets/markets.json:5-101`; `tests/unit/engine/markets-slot-depth.test.ts:448-507`; `tests/unit/engine/physical-delivery-hauling.test.ts:133-165`. Probe unavailable, see folder README.
