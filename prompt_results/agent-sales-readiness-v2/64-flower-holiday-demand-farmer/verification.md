# Verification

Re-verified on 2026-12-30 against the current `src/` and `lat.md/` tree, with
fixed-seed runtime probes (`--seed 1`, `--seed 2`) and source caller-chain
tracing.

## Evidence summary

| Check | Result |
|---|---|
| Source symbol anchors | 9 checked, 0 missing |
| Cited source files | 6 checked, 0 missing |
| lat.md references | 6 checked, 0 unresolved |
| Zero-caller symbol anchors | 0 |
| Fixed-seed probes run | yes (`probes/` untouched; new scripts in `repro/`) |
| Full 365-day tick loop | no (time cap; recorded as F11) |

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Live-caller chain |
|---|---|---|---|---|
| `markets.ts#seasonalMarketFactor` | yes | yes | yes | `stepMarketPrices` ← `createMarketSystem` ← `systems.ts` |
| `markets.ts#DEFAULT_PRICE_PROFILES` | yes | yes | yes | `createMarketState`, `stepMarketPrices`, `marketPriceUnit` |
| `markets.ts#createMarketState` | yes | yes | yes | `scenario.ts#buildStartingState` (catalog prices) |
| `market-system.ts#createMarketSystem` | yes | yes | yes | `systems.ts:278` |
| `direct-channels.ts#directCapacityRemaining` | yes | yes | yes | `sell_direct`, `get_market_channels` |
| `value-added-processing.ts#gradedLotSaleGate` | yes | yes | yes | `settlement-guard.ts`, `market-channels.ts`, `markets.ts` (graded lots only) |
| `markets.ts#IGNORED_SALE_PRICE_ARGS` | yes | yes | yes | `sell_direct`, `sell_spot` |
| `market-sale-paths.ts#settledLotPriceCents` | yes | yes | yes | `flower-enterprise.ts#settleFloristDemand`, `market-channels.ts#sell_direct`, `markets.ts#sellSpotLot` |
| `observe.ts#buildObservation` | yes | yes | yes | `get_observation` tool |

Additional symbols inspected: `markets.ts#MarketPriceProfile`,
`markets.ts#MARKET_BASE_PRICE_FALLBACK_PROVENANCE`,
`markets.ts#marketPriceProvenance`, `markets.ts#BASE_PRICES_CENTS`,
`markets.ts#marketPriceForLot`, `flower-enterprise.ts#settleFloristDemand`,
`flower-enterprise.ts#floristDemandCapBunches`,
`flower-enterprise.ts#flowerDemandHeadroom`,
`crop-quality.ts#advanceStoredCropQuality`,
`flower-quality.ts#advanceFlowerQuality` / `persistedFlowerSaleGrade`,
`food-safety.ts#UNSOUND_LOT_GRADES` / `lotGradeHoldQuarantineBlock`,
`scoring.ts#refusedLotNavHaircutCents`, `market-rhythm.ts#MARKET_REPORTS`,
`scenario.ts#buildStartingState`, `lifecycle-drivers-environmental.ts#FLOWER_SALES_LENSES`.

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/flowers.md` | yes |
| `lat.md/events-markets.md#Markets and risks#Markets and prices` | yes |
| `lat.md/events-markets.md#Markets and risks#Market report rhythm` | yes |
| `lat.md/marketing-channels.md#Marketing channels` | yes |
| `lat.md/catalog-domains.md#Catalog domains#Products, markets, and finance` | yes |
| `lat.md/validity.md#Validity#Exploits, metamorphic, and counterfactual` | yes |

## Fixed-seed probe results (seed 1)

| Probe | Result |
|---|---|
| `get_market_prices` | returns `pricesCents`, `priceProfiles`, `priceProvenance`; `closeHistory` appears after evening closes |
| `stepMarketPrices` 365 days twice | identical; seed 2 differs; inside-window mean 653.5 vs outside 637.1 |
| `seasonalMarketFactor` | day 45 = 1.0400 (14 Apr), day 93 = 1.0226, day 203 = 0.9574, day 250 = 0.9001 |
| `createMarketState` provenance | `catalog:cut_flowers#provenance.economics` |
| `sell_direct` capacity | 2400 sold, then `CAPACITY_EXCEEDED` (cash delta 0), resets next day |
| `get_market_channels` crop-filtered | after 100-bunch sale still `soldToday: 0`, `remainingCapacity: 2400` |
| demand cap | seed 1: 249 annual; day 1 sale 100 → headroom 149; day 2 249 → `CAPACITY_EXCEEDED` |
| `sell_direct` quotes at market 300/650/1000 | 327 / 709 / 1090 (engine quote × 1.09 standing 50) |
| forged args | `ignoredArgs` reported; honest/forged two-run diff identical |
| `sell_spot` flower lot | `NON_BUSHEL_LOT`, cash delta 0 |
| `settle_florist_demand` forged | `priceCents`/`demandCapBunches` ignored; revenue 32,500 for 50 |
| unsold, 30 nights | cooler 297 bunches / `cull` / value 193,050 (650/bunch); no cooler 294 / 191,100 |
| cull lot on `flower_cull` | `UNSOUND_LOT`, payable 0, disposal 2,500 |
| partial demand settle 50 of 300 | `OK`, revenue 32,500, leftover 250 at value 195,000, grade `cull`, NAV −162,500 |
| standing after direct sale | 50 → 48 (−2) |

## Summary

- Anchors checked: 9
- Missing anchors: 0
- Zero-caller anchors: 0
- Runtime findings: 11 (F1–F11)
- Blockers: F1, F2 (critical); F3, F4, F5, F6, F7 (high)
