# Findings and fixes — oilseed-sunflower-buyer farmer

Counts: **Critical 0 · High 1 · Medium 2 · Low 1**.

Enhancement pass counts: **Critical 0 · High 1 · Medium 3 · Low 2** (original 4 findings: 3 confirmed, 1 invalidated; 2 new).

---

## F65-1 (High) — Per-pound sunflower quote consumed as a per-bushel price: oil buyer and lb direct channels underpay ~30×

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/markets.ts:266-278` (`marketPriceUnit`), `src/farmbench/engine/scenario.ts:638-645` (seeding), `src/farmbench/tools/registry/market-channels.ts:1064-1073` (conversion), `src/farmbench/catalog/data/crops/sunflower.json:64` (25¢/lb), `src/farmbench/catalog/data/grain-handling.json:243` (30 lb/bu midpoint).
- **Why it matters:** the catalog quote is 25¢/lb and the harvest lot is pounds, but `marketPriceUnit('sunflower')` is `bu` (no profile unit, absent from `MARKET_PRICE_UNITS`). Direct channels that declare `lb` (`oil_crush`, `direct_local`, `direct_csa`, `food_hub`) divide the 25 by 30 lb/bu → 1¢/lb. The elevator/spot branch does not convert and pays ~25¢/lb. The same pounds therefore price ~30× differently by outlet, and the advertised oil manufacturer is the worst payer. This is a unit leak between `lb` and `bu`.
- **Fix:** make the sunflower market quote unit authoritative as pounds. Set `MARKET_PRICE_UNITS.sunflower = 'lb'` (or add `unit: 'lb'` to the sunflower price profile), so `quoteUnit === 'lb'` and the lb→bu conversion at market-channels.ts:1064 is skipped; keep `oilseedLbPerBushel` only for genuine bushel-based math (capacity, drying, dockage). Alternatively seed the market with `25 × oilseedLbPerBushel` and keep `bu`, but then the elevator path must also convert. Choose exactly one unit authority and assert it at run creation.
- **Positive regression:** with `MARKET_PRICE_UNITS.sunflower='lb'`, a 2200 lb lot sold via `oil_crush` at standing 50 nets ≈ 25¢/lb × 1.02 × 2200 ≈ $561, matching the elevator path within the premium band.
- **Negative regression:** the same lot through `florist_direct` still returns `UNIT_MISMATCH` and moves no cash; a forged `priceCents` alias is still echoed in `ignoredArgs` and does not change the payout.
- **Re-verified (enhancement pass):** `marketPriceUnit` still resolves `bu` for sunflower (`markets.ts:266-278`: profile has no `unit`, `MARKET_PRICE_UNITS` only holds `cut_flowers`/`sunflower_flowers` at `:254-257`); catalog 25¢/lb is seeded verbatim (`scenario.ts:638-645`, read at `markets.ts:414-442`); the direct channel divides by the 28–32 lb/bu midpoint (`market-channels.ts:1064-1073`, `crop-quality.ts:2552-2561`). **Precision note:** because the divided base is floored at 1¢ (`market-channels.ts:1070-1073`) and the oil buyer adds only a 4%×standing premium, the realized underpay versus the spot path is ≈24–25× at full standing, not exactly 30×. The finding and severity stand.

---

## F65-2 (Medium) — Three disagreeing sunflower price authorities (catalog, RMA, default profile)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/markets.ts:318-322` (`DEFAULT_PRICE_PROFILES.sunflower.basePriceCents = 2000`), `src/farmbench/engine/calibrated-finance.ts:174-191` (RMA uses 30 lb/bu → 750¢/bu = 25¢/lb), `src/farmbench/catalog/data/crops/sunflower.json:64` (25¢/lb).
- **Why it matters:** the fallback profile quotes $20/bu while the catalog and the insurance profile both imply $7.50/bu. Any no-catalog or fallback call path prices sunflower 2.67× high; a run with the catalog overrides it to 25 (which is then mislabeled bu, F65-1). Two tables for one price mean one will drift.
- **Fix:** derive `DEFAULT_PRICE_PROFILES.sunflower.basePriceCents` from the catalog value and the test weight (or delete the literal and require the catalog), and add an assertion that the RMA per-bu price equals `catalog per-lb × oilseedLbPerBushel`.
- **Positive regression:** a unit test asserts `DEFAULT_PRICE_PROFILES.sunflower.basePriceCents === catalog 25 × 30` (or that all three resolve to the same per-lb figure).
- **Negative regression:** a test that a forged profile cannot exceed the catalog authority is unchanged.
- **Re-verified (enhancement pass):** `DEFAULT_PRICE_PROFILES.sunflower.basePriceCents` is still `2_000` (`markets.ts:318-322`); `RMA_CROP_PROFILES.sunflower` is still 750¢/bu with `aphBuPerAcre: 2200 / 30` (`calibrated-finance.ts:174-191`); the catalog row is still 25¢/lb (`sunflower.json:64`). `createMarketState` keeps the profile object and only replaces `basePriceCents` with the catalog value (`markets.ts:418-435`), so the 2.67× gap is real on every no-catalog path.

---

## [INVALIDATED] F65-3 (Medium) — Elevator/spot accepts pound lots at a bushel-labelled price without any conversion disclosure

- **Evidence class:** source-validated as wrong (was source-verified for the price, not for the mechanism).
- **Where (original):** `src/farmbench/tools/registry/market-channels.ts:543-548` (`expectedUnit` undefined for `spot_elevator`) and `1064-1069` (conversion requires `expectedUnit === 'lb'`).
- **Invalidation reason (enhancement pass):** `spot_elevator` is `channel_type: "elevator"` (`markets.json:17-19`) and `sell_direct` rejects any non-direct/non-contract channel before pricing (`market-channels.ts:472-484`), so the cited `expectedUnit` path can never serve a spot elevator sale. The spot path is `sell_spot`, which does not read the channel record at all: it converts a non-bushel lot by `catalogUnitPrice × quote / rawQuote` (`markets-tool-sell-spot.ts:266-275, 438-453`), i.e. catalog 25¢/lb × the buyer-standing multiplier. The elevator/spot path therefore does convert (by a different formula), and the missing `unit_by_crop` on `spot_elevator` is not the cause of anything. The true residual statement - the two outlets use different price derivations - is covered by F65-1 and NEW-02. The original text is kept above for the record; do not implement its fix.

---

## F65-4 (Low) — Prompt premise stale: ornamental `sunflower_flowers` and `oil_crush` now exist

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/catalog/data/markets/markets.json:100-149`; `lat.md/flowers.md:5`.
- **Why it matters:** the prompt's suspected seam ("no ornamental product or florist channel at all") no longer holds; an audit that trusted it would report a false missing-wiring defect.
- **Fix:** update the lens description to point at the remaining unit-price defect rather than missing channels.
- **Positive regression:** `isFlowerCropId('sunflower_flowers') === true` and `isFlowerCropId('sunflower') === false`.
- **Negative regression:** no change to routing.
- **Re-verified (enhancement pass):** `florist_direct` and `flower_cull` accept `sunflower_flowers` (`markets.json:100-132`); `oil_crush` accepts oilseed `sunflower` in pounds (`markets.json:133-149`); the closed flower set is `cut_flowers`/`sunflower_flowers` (`flower-contract.ts:46-69`); the lat doc states oilseed `sunflower` stays pound-denominated (`lat.md/flowers.md:5,17`).

---

## New findings (enhancement pass)

## NEW-01 (Low) — `marketLotUnitMatches`/`marketPriceForLot` are unusable for sunflower: quote unit is `bu`, every sunflower lot is `lb`

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/markets.ts:586-601` (`marketPriceForLot`, `marketLotUnitMatches`), `src/farmbench/engine/flower-enterprise.ts:334` (only caller of `marketPriceForLot`), `src/farmbench/engine/markets.ts:266-278` (`marketPriceUnit`).
- **Why it matters:** `marketPriceForLot` returns 0 and `marketLotUnitMatches` returns false for every sunflower pound lot because `marketPriceUnit('sunflower')` is `bu`. `marketLotUnitMatches` has no caller at all, and `marketPriceForLot` is only used by the flower enterprise, so the defect is latent today - but any future consumer (storage valuation, NAV mark, a sale outlet) that trusts these "authoritative" helpers will silently value sunflower at zero. This is the same unit-authority root cause as F65-1; fixing F65-1 removes it.
- **Fix:** after setting the sunflower quote unit to `lb` (F65-1), add a contract test `marketLotUnitMatches(state, sunflowerLbLot) === true` and `marketPriceForLot(...) > 0`; delete `marketLotUnitMatches` or give it a caller.
- **Positive regression:** a sunflower lb lot resolves a non-zero authoritative market price.
- **Negative regression:** a `sunflower_flowers` bunch lot still fails `marketPriceForLot` (unit `bunch` vs quote `bunch` is fine) and a `sunflower` lot with unit `bu` returns 0.

## NEW-02 (Medium) — Two independent lb→¢ derivations for the same oilseed lot: `sell_spot` cancels the market quote, `sell_direct` divides by test weight

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/markets-tool-sell-spot.ts:266-275` (`quote`/`price`), `:438-453` (`unitPrice = max(1, round(catalogUnitPrice × quote / rawQuote))`), `:607-684` (settled base and advice multiplier); `src/farmbench/tools/registry/market-channels.ts:1053-1073` (direct-channel conversion).
- **Why it matters:** the spot path pays `catalog per-lb price × (quote / market quote)` - the market quote cancels, so a seasonal or report-day move in the sunflower market never reaches a spot sunflower sale; it always pays the catalog 25¢ scaled by buyer standing. The direct path pays the live market quote (divided by 30 today, F65-1). Two outlets therefore derive the same pound from different authorities, and F65-1's one-line unit fix does not unify them: after it, direct pays the live quote while spot still pays the catalog constant. An agent cannot predict which outlet's price will track the market.
- **Fix:** one `oilseedPriceCentsPerLb(state, lot)` reader used by both paths: market quote in `lb` (F65-1), grade/standing applied once, and the catalog price used only as a fallback when no quote exists. Keep the elevator drying/shrink math on bushels, separate from the price.
- **Positive regression:** a +10% seeded market move changes both the spot and direct sunflower per-lb price by the same direction and magnitude (within each outlet's documented premium).
- **Negative regression:** `oil_crush` capacity, drying fees and scale shrink (bushel-based) are unchanged; a bunch lot is still rejected at both paths.

---

## Enhancement pass summary

| Finding | Disposition | Why |
|---|---|---|
| F65-1 | Confirmed (High) | Unit leak reproduced at `markets.ts:266-278`, `market-channels.ts:1064-1073`; ratio is ≈24–25× after the 1¢ floor, not exactly 30× |
| F65-2 | Confirmed (Medium) | Three authorities still disagree: 2000 vs 750 vs 25 (`markets.ts:318-322`, `calibrated-finance.ts:179-191`, `sunflower.json:64`) |
| F65-3 | Invalidated | `spot_elevator` is not reachable through `sell_direct` (`market-channels.ts:472-484`); `sell_spot` converts via `markets-tool-sell-spot.ts:438-453`, so the cited mechanism and fix target are wrong |
| F65-4 | Confirmed (Low) | Florist channel, `sunflower_flowers` and `oil_crush` all exist (`markets.json:100-149`, `flower-contract.ts:46-69`) |
| NEW-01 | New (Low) | `marketPriceForLot`/`marketLotUnitMatches` return 0/false for all sunflower lb lots; one is dead |
| NEW-02 | New (Medium) | Spot and direct use different lb→¢ authorities; the spot formula cancels the market quote |

All dispositions are source-verified; no runtime probe was run (not authorized).
