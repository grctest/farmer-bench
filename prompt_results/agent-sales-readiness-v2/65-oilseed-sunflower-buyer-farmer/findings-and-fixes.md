# Findings and fixes — oilseed sunflower buyer

Evidence is source-verified unless a probe result is quoted. Defect classes: `advisory-only`, `dead/missing`, `silent default`, `caller-supplied price`, `uncalibrated`.

## F-01 — Oil manufacturer pays ~2.7× the catalog ¢/lb reference (High, mint defect / uncalibrated)

- Evidence: `catalog/data/crops/sunflower.json` publishes `base_price = 25c/lb`; `engine/calibrated-finance.ts:179-182` publishes RMA 750c/bu = 25c/lb × 30. But `engine/markets.ts:280-284` sets `DEFAULT_PRICE_PROFILES.sunflower.basePriceCents = 2,000` (per bushel, since `marketPriceUnit('sunflower') = 'bu'` at `markets.ts:228-240`). `tools/registry/market-channels.ts:898-907` divides 2,000 by `oilseedLbPerBushel('sunflower') = 30` (catalog band 28–32) → 67c/lb; `directSalePriceCents` adds the `oil_crush` 4% premium → ~69c/lb.
- Impact: a pounds lot can realize roughly 2.7× its catalog reference price on a live buyer channel; a key valuation claim in the prompt is false.
- Fix: make 750c/bu the authoritative `DEFAULT_PRICE_PROFILES.sunflower` base (or load the base from `catalog.crops.sunflower.base_price` converted by `oilseedLbPerBushel`), and delete the 2,000 literal. Add a test asserting the `oil_crush` quote in ¢/lb equals the catalog 25c/lb times the published premium.

## F-02 — Generic sunflower direct channels omit a unit declaration and bypass the lb conversion (High, silent default)

- Evidence: `catalog/data/markets/markets.json` lists `sunflower` in `direct_local`, `direct_csa` and `food_hub` with neither `capacity_unit` nor `unit_by_crop`. `tools/registry/market-channels.ts:466-471` therefore sets `expectedUnit = undefined`; `channelSaleUnit` (`engine/direct-channels.ts:42-47`) falls back to `bu`; the oilseed conversion at `market-channels.ts:898-903` requires `expectedUnit === 'lb'` and is skipped, so `basePrice = 2,000c` is applied per **pound** while the capacity counter is keyed `bu` (`:705`).
- Impact: an oilseed lot can be sold through a generic direct buyer at ~80× the intended per-pound price — a mint risk larger than F-01.
- Fix: add `unit_by_crop: {sunflower: 'lb'}` (and `capacity_unit: 'lb'`) to those three catalog channels, or fail closed in `market-channels.ts` when a pounds oilseed lot enters a channel whose `channelSaleUnit` is `bu`. Never default an oilseed lot to a bushel quote.

## F-03 — Duplicate sunflower price authorities (Medium, drift risk)

- Evidence: `markets.ts:280-284` (2,000c/bu) vs `calibrated-finance.ts:179-182` (750c/bu) vs `catalog/data/crops/sunflower.json` (25c/lb). All three are live in different subsystems (market quotes, insurance, catalog read).
- Impact: a fix to one table leaves the others stale; the audit cannot infer which number an agent will see.
- Fix: derive both the market profile and RMA profile from the catalog `base_price` and the canonical `oilseedLbPerBushel` table, and add a catalog-load invariant asserting agreement within a published tolerance.

## F-04 — No fixed-seed runtime proof; proxy lens only (High, advisory-only evidence)

- Evidence: `bun src/farmbench/cli.ts run --seed 1` attempted five times, all aborted before dispatch with injected `EIO` on CLI command modules. Registered lens: `proxyLens(marketLens('65-oilseed-sunflower-buyer-farmer', 'sunflower oil manufacturer quote (priced proxy)', 560, 300))` at `runner/lifecycle-drivers-environmental.ts:1513-1520`, with `proxyLens` defined at `:1453-1456` as an advisory seam priced proxy.
- Impact: no committed 365-day artifact proves that oilseed pounds settle at the catalog reference or that a `sunflower_flowers` attempt is rejected with unchanged balances.
- Fix: add a non-proxy counterfactual with an `oil_crush` arm and a forged `sunflower_flowers` arm on seed 1; assert cash delta equals pounds × 25c/lb × 1.04, inventory debit matches pounds, and the forged arm returns `UNIT_MISMATCH`/`NO_SUCH_LOT` with zero cash change.

## F-05 — Informational: probe environment fault (Info)

- Evidence: five CLI attempts returned `error: EIO reading "/workspace/farmer-bench/src/farmbench/cli/commands/<run|archive-run|timeline|report>.ts"`; no engine code was reached.
- Fix: rerun on a host without injected read faults and attach the ledger delta to stages 3 and 8.

## Verified working (not findings)

- Catalog ids and units: `sunflower` (25c/lb, 2200 lb/ac) and `sunflower_flowers` (900c/bunch) both loaded and validated (`schemas.ts:50,66`).
- `oil_crush` lb channel with 4% premium and 500,000 lb/day capacity; `florist_direct`/`flower_cull` bunch channels.
- `oilseedLbPerBushel` returns 30 and has seven live callers (`crop-quality.ts:1726-1735`).
- Ornamental lots rejected from non-flower channels and unit mismatches rejected before pricing (`market-channels.ts:497-535`; `market-sale-paths.ts:43-89`).
- Caller price/unit keys reported ignored; booked value capped by graded quote.
