# Findings and fixes — oilseed sunflower buyer

Severity-ranked; each finding is **source-verified**, **runtime-probed**, or **committed-artifact**. Classes: `advisory-only`, `dead/missing`, `silent default`, `caller-supplied price`, `uncalibrated`.

## F-01 — Oil manufacturer pays ~2.7× the catalog ¢/lb reference (High, mint defect / uncalibrated) — source-verified

`src/farmbench/catalog/data/crops/sunflower.json:64-67` publishes `base_price = 25c/lb`; `engine/calibrated-finance.ts:179-182` publishes RMA 750c/bu (= 25c/lb × 30). But `engine/markets.ts:280-284` sets `DEFAULT_PRICE_PROFILES.sunflower.basePriceCents = 2,000` (per bushel, since `marketPriceUnit('sunflower') = 'bu'` at `:228-240`). `tools/registry/market-channels.ts:898-907` divides 2,000 by `oilseedLbPerBushel('sunflower') = 30` → ~67c/lb; `directSalePriceCents` adds the `oil_crush` 4% premium → ~69c/lb. A pounds lot can realize ~2.7× its catalog reference on a live buyer channel.
**Fix:** make 750c/bu the authoritative `DEFAULT_PRICE_PROFILES.sunflower` base (or load it from `catalog.crops.sunflower.base_price` via `oilseedLbPerBushel`) and delete the 2,000 literal. Add a test asserting the `oil_crush` quote in ¢/lb equals 25c/lb × the published premium.

## F-02 — Duplicate sunflower price authorities (Medium, drift risk) — source-verified

`engine/markets.ts:280-284` (2,000c/bu), `engine/calibrated-finance.ts:179-182` (750c/bu), and `catalog/data/crops/sunflower.json:64-67` (25c/lb) are all live in different subsystems (market quotes, insurance, catalog read). Fixing one leaves the others stale.
**Fix:** derive both the market profile and RMA profile from the catalog `base_price` and canonical `oilseedLbPerBushel`, and add a catalog-load invariant asserting agreement within a published tolerance.

## F-03 — No non-proxy season proof; proxy lens only (High, advisory-only evidence) — committed-artifact

`proxyLens` (`runner/lifecycle-drivers-environmental.ts:1453-1456`); lens 65 at `:1513-1520`. `docs/reference/scripted-year-baseline.json` publishes seed-3 **cash** delta **13,948c**, `pass: true` — a priced proxy, not an `oil_crush` pounds sale with a rejected `sunflower_flowers` arm. No fresh seed-1 probe could run here (F-04).
**Fix:** add a non-proxy counterfactual with an `oil_crush` arm and a forged `sunflower_flowers` arm on seed 1; assert cash delta equals pounds × 25c/lb × 1.04, inventory debit matches pounds, and the forged arm returns `UNIT_MISMATCH`/`NO_SUCH_LOT` with zero cash change.

## F-04 — Runtime probe unavailable (Info, environment fault) — runtime-probed

`bun src/farmbench/cli.ts run --seed 1` could not run: `bun` absent; `node v26.13.1 --experimental-strip-types` aborts with `ERR_UNSUPPORTED_ESM_URL_SCHEME ... 'bun:'`. No engine defect inferred.
**Fix:** rerun on a host with Bun 1.3.14 and attach the observed ledger delta to stages 3 and 8.

## Now fixed since the original audit (verified, not findings)

- `oil_crush` is a real oil-manufacturer channel: 4% premium, 500,000 lb/day, `capacity_unit: 'lb'`, `unit_by_crop: {sunflower:'lb'}` (`catalog/data/markets/markets.json:108-123`) — the old "no oil buyer channel" gap is resolved.
- Generic sunflower direct channels now declare pounds: `direct_local` (`:59`), `direct_csa` (`:84`), `food_hub` (`:146`) all carry `unit_by_crop: {sunflower:'lb'}` — the old "80× mint via missing unit declaration" finding is resolved.
- `sunflower_flowers` is a real ornamental crop/product with a florist channel (`markets.json:91-106`; `lat.md/flowers#Catalog identity and units`); the two ids are distinct and `isFlowerCropId` rejects oilseed `sunflower`.
- `engine/crop-quality.ts#oilseedLbPerBushel` (`:1727-1735`) returns 30 for sunflower from the catalog `test_weight_lb_per_bu` band with seven live callers (`crop-completion.ts:1531,1830`, `drying.ts:381`, `market-channels.ts:902`, `markets-specialty.ts:1354`, `markets-tool-sell-spot.ts:401`, `storage.ts:1589,1618`).
- Bushel-only routes reject flower lots via `engine/market-sale-paths.ts#bushelOnlyLotBlock` and unit mismatch fails closed at sale (`market-channels.ts:497-535`).

## Verified working (not findings)

- `catalog/data/crops/sunflower.json:59-68` publishes 2,200 lb/ac yield ceiling, `handling_class` oilseed via `grain-handling.json`, and 25c/lb.
- `engine/crop-completion.ts#applyCropWorkOrderCompletion` (`:2633`) books oilseed lots with lb/bu conversion and dockage on the per-pound basis (`:1531,1830`).
- Caller price/unit aliases are reported ignored (`engine/markets.ts:118`; `tools/input-schema-fallbacks.ts:258`).
