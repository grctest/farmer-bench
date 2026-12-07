# Findings and fixes — oilseed-sunflower-buyer farmer

Counts: **Critical 0 · High 1 · Medium 2 · Low 1**.

---

## F65-1 (High) — Per-pound sunflower quote consumed as a per-bushel price: oil buyer and lb direct channels underpay ~30×

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/markets.ts:266-278` (`marketPriceUnit`), `src/farmbench/engine/scenario.ts:638-645` (seeding), `src/farmbench/tools/registry/market-channels.ts:1064-1073` (conversion), `src/farmbench/catalog/data/crops/sunflower.json:64` (25¢/lb), `src/farmbench/catalog/data/grain-handling.json:243` (30 lb/bu midpoint).
- **Why it matters:** the catalog quote is 25¢/lb and the harvest lot is pounds, but `marketPriceUnit('sunflower')` is `bu` (no profile unit, absent from `MARKET_PRICE_UNITS`). Direct channels that declare `lb` (`oil_crush`, `direct_local`, `direct_csa`, `food_hub`) divide the 25 by 30 lb/bu → 1¢/lb. The elevator/spot branch does not convert and pays ~25¢/lb. The same pounds therefore price ~30× differently by outlet, and the advertised oil manufacturer is the worst payer. This is a unit leak between `lb` and `bu`.
- **Fix:** make the sunflower market quote unit authoritative as pounds. Set `MARKET_PRICE_UNITS.sunflower = 'lb'` (or add `unit: 'lb'` to the sunflower price profile), so `quoteUnit === 'lb'` and the lb→bu conversion at market-channels.ts:1064 is skipped; keep `oilseedLbPerBushel` only for genuine bushel-based math (capacity, drying, dockage). Alternatively seed the market with `25 × oilseedLbPerBushel` and keep `bu`, but then the elevator path must also convert. Choose exactly one unit authority and assert it at run creation.
- **Positive regression:** with `MARKET_PRICE_UNITS.sunflower='lb'`, a 2200 lb lot sold via `oil_crush` at standing 50 nets ≈ 25¢/lb × 1.02 × 2200 ≈ $561, matching the elevator path within the premium band.
- **Negative regression:** the same lot through `florist_direct` still returns `UNIT_MISMATCH` and moves no cash; a forged `priceCents` alias is still echoed in `ignoredArgs` and does not change the payout.

---

## F65-2 (Medium) — Three disagreeing sunflower price authorities (catalog, RMA, default profile)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/markets.ts:318-322` (`DEFAULT_PRICE_PROFILES.sunflower.basePriceCents = 2000`), `src/farmbench/engine/calibrated-finance.ts:174-191` (RMA uses 30 lb/bu → 750¢/bu = 25¢/lb), `src/farmbench/catalog/data/crops/sunflower.json:64` (25¢/lb).
- **Why it matters:** the fallback profile quotes $20/bu while the catalog and the insurance profile both imply $7.50/bu. Any no-catalog or fallback call path prices sunflower 2.67× high; a run with the catalog overrides it to 25 (which is then mislabeled bu, F65-1). Two tables for one price mean one will drift.
- **Fix:** derive `DEFAULT_PRICE_PROFILES.sunflower.basePriceCents` from the catalog value and the test weight (or delete the literal and require the catalog), and add an assertion that the RMA per-bu price equals `catalog per-lb × oilseedLbPerBushel`.
- **Positive regression:** a unit test asserts `DEFAULT_PRICE_PROFILES.sunflower.basePriceCents === catalog 25 × 30` (or that all three resolve to the same per-lb figure).
- **Negative regression:** a test that a forged profile cannot exceed the catalog authority is unchanged.

---

## F65-3 (Medium) — Elevator/spot accepts pound lots at a bushel-labelled price without any conversion disclosure

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/market-channels.ts:543-548` (`expectedUnit` undefined for `spot_elevator`) and `1064-1069` (conversion requires `expectedUnit === 'lb'`).
- **Why it matters:** `spot_elevator` lists `sunflower` but declares no unit, so the lb lot is matched and settled at the raw market number per pound. This is the only path that pays the intended 25¢/lb, purely by accident of the missing conversion. It is the mirror image of F65-1 and confirms the unit is not authoritative anywhere.
- **Fix:** declare the unit for `sunflower` at every channel that lists it (`unit_by_crop`) so the conversion is applied uniformly, and fix F65-1 first so "uniformly" means the right number.
- **Positive regression:** every channel that lists `sunflower` resolves the same `channelSaleUnit` and the same per-lb base.
- **Negative regression:** a bunch lot is still rejected at every oilseed channel.

---

## F65-4 (Low) — Prompt premise stale: ornamental `sunflower_flowers` and `oil_crush` now exist

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/catalog/data/markets/markets.json:100-149`; `lat.md/flowers.md:5`.
- **Why it matters:** the prompt's suspected seam ("no ornamental product or florist channel at all") no longer holds; an audit that trusted it would report a false missing-wiring defect.
- **Fix:** update the lens description to point at the remaining unit-price defect rather than missing channels.
- **Positive regression:** `isFlowerCropId('sunflower_flowers') === true` and `isFlowerCropId('sunflower') === false`.
- **Negative regression:** no change to routing.
