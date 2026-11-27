# The oilseed-sunflower-buyer farmer — agentic readiness audit

This folder audits FarmBench under one narrow sales lens: **`sunflower` is an oilseed sold in pounds to oil manufacturers, while ornamental `sunflower_flowers` bunches are a separate florist channel — the two units and outlets must not leak into each other**. The persona harvests sunflower seed, converts biological yield to 30 lb/bu oilseed lots, sells the pounds into an oil-manufacturer buyer, and checks that cash matches the catalog 25¢/lb reference rather than a bushel quote. It then tries to route the same lot through a `sunflower_flowers` bunch sale and expects a missing-product or unit-mismatch rejection. Pollination and honey are out of scope. Every finding is re-derived from current source.

## Scope and method

- Design intent grounded directly in root `README.md` and the non-test docs `lat.md/catalog-domains.md#Catalog domains#Products, markets, and finance` (19–23), `lat.md/marketing-channels.md#Marketing channels#Direct channels` (13–17), `lat.md/enterprise-economics.md#Enterprise economics#Chains and sale paths` (25–29), `lat.md/core-primitives.md#Core primitives#Units` (19–23), `lat.md/crops.md#Crops and soil#Crop quality and rotation memory` (31–35), plus `lat.md/validity.md`, `lat.md/validity-evidence.md` and `lat.md/agent-readiness.md`. No test/cache/plan/deferred doc was read.
- Section-4 symbols traced to definitions and all callers: `catalog/data/crops/sunflower.json` (whole record), `RMA_CROP_PROFILES` (`engine/calibrated-finance.ts:134-191`), `oilseedLbPerBushel`/`isOilseedWeightLot` (`engine/crop-quality.ts:1589-1606`), `applyCropWorkOrderCompletion` (`engine/crop-completion.ts:1292-1298,1591,1640-1657,1964-2010`), `DEFAULT_PRICE_PROFILES`/`BASE_PRICES_CENTS` (`engine/markets.ts:194-274,181-187`), `catalog/data/markets/markets.json` (whole file), `settledLotPriceCents`/`qualityAdjustedPriceCents` (`engine/market-sale-paths.ts:123-208,76-84`), `directSalePriceCents`/`directCapacityRemaining` (`engine/direct-channels.ts:33-58`), `IGNORED_SALE_PRICE_ARGS` (`engine/markets.ts:105-117`), `CANONICAL_UNITS`/`BUSHEL_WEIGHT_POUNDS` (`core/units.ts:13-36`) and `buildObservation` (`engine/observe.ts:2280`).
- **Runtime probe unavailable.** `command -v bun` is empty; `package.json` pins `bun@1.3.14`. The exact command `bun run farmbench run --driver scripted_farm_year --seed 1` (`README.md:44`) was not executed and no result was fabricated (F-09). No live model provider was invoked.
- Cross-tree keyword sweep: `sunflower_flowers`, `florist`, `bouquet`, `wreath`, `ornamental`, `bunch`, `oil_manufacturer` occur **zero times** in `src/farmbench/**` and non-test `lat.md/**`. The `sunflower` oilseed crop does exist and is wired into grain channels.

## Verdict

**Partially ready (pre-implementation source).** The oilseed unit chain is genuine: `sunflower.json:59-68` declares a 2,200 lb/ac yield ceiling and a 25¢/lb base price, `oilseedLbPerBushel` reads a 28–32 lb/bu catalog band (midpoint 30) from `grain-handling.json:226-245`, `applyCropWorkOrderCompletion` books the lot in pounds with a per-pound booked value (`crop-completion.ts:1985-2010`), and `settledLotPriceCents` caps the bushel-denominated market quote by that booked value (`market-sale-paths.ts:184-198`) — so cash is effectively ¢/lb. There is no oil-manufacturer channel, and the market profile is bushel-denominated (2,000¢/bu at `markets.ts:227-231`), so the ¢/lb result is incidental to the cap rather than a quoted oil buyer. There is no `sunflower_flowers` product at all, so a bunch sale is rejected by missing product rather than by an explicit unit-mismatch guard. High gaps F-01/F-02/F-03; Medium gaps F-04/F-05.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Lot units, base-price unit and channels are observable; no oil buyer or ornamental crop is listed. |
| 2. Oilseed lot units | [stage-2-oilseed-lot-units.md](stage-2-oilseed-lot-units.md) | Biological yield converts to lb/bu from catalog and the lot retains a pounds value. |
| 3. Oil-manufacturer buyer | [stage-3-oil-manufacturer-buyer.md](stage-3-oil-manufacturer-buyer.md) | No oil buyer channel; cash is ¢/lb only because book value caps the bushel quote. |
| 4. Unit leakage guard | [stage-4-unit-leakage-guard.md](stage-4-unit-leakage-guard.md) | No bunch product exists, so leakage is impossible by absence, not by an explicit guard. |
| 5. Grade truth | [stage-5-grade-truth.md](stage-5-grade-truth.md) | Oilseed lot grade is state-derived; no ornamental grade can leak into the oil quote. |
| 6. Caller-price rejection | [stage-6-caller-price-rejection.md](stage-6-caller-price-rejection.md) | Engine quote and book-value cap are authoritative; ignored aliases are not reported on ordinary paths. |
| 7. Catalog and tool wiring | [stage-7-catalog-and-tool-wiring.md](stage-7-catalog-and-tool-wiring.md) | Sunflower crop/oilseed profile/specialty programme load; no oil buyer or `sunflower_flowers` row. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | ¢/lb cash is reachable via the cap; no oilseed-specific counterfactual is attested. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-10 with exact file/symbol fixes and fix order. |

## Cross-cutting facts (source-verified)

- `catalog/data/crops/sunflower.json:59-68` declares `yield_ceiling 2200 lb/ac` and `base_price { amount_cents: 25, unit: 'lb', basis: 'spot_reference' }`; flags include `pollination_dependent` (`:72-77`).
- `oilseedLbPerBushel` (`crop-quality.ts:1589-1598`) finds a grain-handling profile with `handling_class === 'oilseed'` and returns `(min+max)/2` of `test_weight_lb_per_bu`; `sunflower` is 28–32 in `grain-handling.json:226-245` → 30 lb/bu. `isOilseedWeightLot` (`:1601-1606`) requires `unit === 'lb'` plus a catalogue weight basis.
- `RMA_CROP_PROFILES.sunflower` (`calibrated-finance.ts:174-191`) documents "25¢/lb × 30 = 750¢/bu and 2200 lb/ac ÷ 30 = 73.33 bu/ac" with `projectedPriceCentsPerBu: 750` and `aphBuPerAcre: 2200/30`.
- Harvest: `applyCropWorkOrderCompletion` converts biological yield to bushels for bin-capacity checks via `oilseedLbPerBushel` (`crop-completion.ts:1292-1298`), converts combine dockage from ¢/bu back to ¢/lb (`:1591,1640-1657`), and stamps `unit: stand.yieldUnit` (lb) and `valueCentsPerUnit: round(25 × settledValueFactor) - dockageCentsPerUnit` (`:1970-2010`).
- `CANONICAL_UNITS` (`core/units.ts:13-19`) has no `bunch`; `BUSHEL_WEIGHT_POUNDS` (`:28-36`) has no sunflower key — the 30 lb/bu basis lives only in `grain-handling.json`.
- `DEFAULT_PRICE_PROFILES.sunflower` (`markets.ts:227-231`) is a bushel-denominated 2,000¢ literal; `marketCrop` (`:535-539`) does not remap it.
- `settledLotPriceCents` (`market-sale-paths.ts:123-208`) pays `min(booked ¢/lb, graded 2,000¢/bu quote)` (`:184-198`), so the per-pound book value becomes the payable price; a zero quote still returns zero (`:139-147`).
- `markets.json:4-115` lists sunflower in `spot_elevator`, `coop_contract`, `direct_local`, `direct_csa` and `food_hub`; no oil-manufacturer channel, no `sunflower_flowers` crop id and no bunch unit. `SPECIALTY_PROGRAMME_TERMS` has `sunflower_oil` (`specialty-contracts.ts:757-780`), the nearest premium programme.
- Evidence: `docs/reference/scripted-year-baseline.json` records seed 1/2/3 profit −20,105,289 / −26,548,381 / −13,077,812¢ (all unprofitable) and 113 counterfactuals; none has `oilseed` or `sunflower` in its id. Root `README.md:3` quotes different figures (F-09).
