# Findings and fixes - 64 flower-holiday-demand-farmer

Severity: Critical = core-loop blocker, state corruption, harness crash or money mint. High = advertised capability dead, materially misleading, economically exploitable or major compliance gap. Medium = partial mechanic, hidden state or material agent friction. Low = localized schema/doc/helper drift.

Counts: Critical 0, High 1, Medium 1, Low 3. Enhancement pass: 4 confirmed, 1 corrected (F64-1 numbers), 0 invalidated, 1 new Medium -> totals Critical 0, High 1, Medium 2, Low 3.

---

## F64-1 (High, numbers corrected) - Holiday price pulse peaks before the flower harvest window, so it cannot be captured

- **Severity:** High
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/markets.ts:382` (`cut_flowers` preHarvestPeakDay 45), `:388` (`sunflower_flowers` 130), `:409` (`PRE_HARVEST_PREMIUM = 0.04`), `:490` (sigma 45); harvest windows `src/farmbench/catalog/data/crops/cut_flowers.json:9`, `sunflower_flowers.json:9`.
- **Why it matters:** The lens is holiday demand spikes for flowers. The cut-flower price peak is at day 45 (mid-February) while cut flowers are cut in June-September (about days 152-273); at day 152 the Gaussian pulse is about 0.06 of its peak, adding roughly 0.24% to the close. Sunflowers peak at day 130, before their July window. Even at the peak the bump is only 4%. The advertised spike is therefore economically inert for a flower farmer, and no inventory can exist at the peak because vase life is about a week.
- **Fix:** Move the flower peaks into the cut windows (or make the pulse an explicit holiday table keyed by day and crop), and raise the amplitude for ornamental demand. Keep grain profiles untouched.
- **Positive regression:** at a holiday day inside the cut window the flower close is at least, say, 10% above its base, and a sale that day posts more cash than the same sale a week earlier.
- **Negative regression:** a grain crop's seasonal factor is unchanged, and an out-of-window flower day does not get the holiday bump.
- **Re-verified:** `src/farmbench/engine/markets.ts:382-393` (flower profiles), `:409-410` (amplitudes), `:485-494` (Gaussian widths 45/36); `src/farmbench/catalog/data/crops/cut_flowers.json:9-14`, `sunflower_flowers.json:9-13`. Source-verified, still true.
- **Correction (numbers):** the gated cut window is Jun 1 - Sep 20 (the `cutting.windows` checked by `flowerCutWindowAllows`), i.e. roughly days 152-263, not 273; 273 is the end of `harvest.months` (September 30), which is not a cut gate. Vase life is 7 days (cut flowers) / 9 days (sunflowers) at full quality (`flower-quality.ts:113-120`). The arithmetic conclusion is unchanged.

## F64-2 - Florist demand headroom ignores the holiday pulse

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/flower-enterprise.ts:219` (`floristDemandCapBunches` is a uniform seeded draw); `src/farmbench/tools/registry/diversification.ts:601` (`settle_florist_demand`).
- **Why it matters:** Even if the price pulsed, the annual bunch demand cap is independent of the day, so a holiday does not increase how many bunches the florist will take. "Demand spike" exists only as a price multiplier, not as demand.
- **Fix:** Scale the headroom for the day by the same seasonal factor (or a holiday demand table), and expose it in the tool result.
- **Positive regression:** the demand cap on a holiday day exceeds the off-season cap, and a request above the off-season cap but below the holiday cap succeeds on the holiday.
- **Negative regression:** total annual settlements still cannot exceed the annual cap.
- **Re-verified:** `src/farmbench/engine/flower-enterprise.ts:219-234` (uniform seeded draw with no day term), `:236-257` (headroom), `:297-299` (cap enforced); `src/farmbench/tools/registry/diversification.ts:601-639`. Source-verified, still true.

## F64-3 - Audit prompt premise is stale: flower price profiles and catalog provenance exist

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/markets.ts:382`, `:388`; `src/farmbench/engine/scenario.ts:638`.
- **Why it matters:** The prompt says there is no flower/ornamental profile and only hard-coded literals. Both are false. Reporting them would mislead later audits.
- **Fix:** Update the prompt/design text.
- **Positive regression:** a doc test lists every `DEFAULT_PRICE_PROFILES` key.
- **Negative regression:** a new profile without a doc entry fails.
- **Re-verified:** `src/farmbench/engine/markets.ts:382-393`; `src/farmbench/engine/scenario.ts:638-665` (catalog base prices and provenance). Source-verified, still true.

## F64-4 - Prompt cites finished-good spoilage symbols as the raw flower-lot owner

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/value-added-processing.ts:294`, `:345`, `:925` versus the real owner `src/farmbench/engine/crop-quality.ts:1218`.
- **Why it matters:** `SHELF_LIFE_SPOILAGE_SHARE` and `gradedLotSaleGate` apply to finished/graded goods; raw bunch perishability is `advanceStoredCropQuality`. An auditor following the prompt would check the wrong code.
- **Fix:** Correct the design reference to `advanceStoredCropQuality` -> `advanceFlowerQuality`.
- **Positive regression:** the documentation names the function that actually mutates raw flower lots at Night.
- **Negative regression:** finished-good spoilage is still documented separately.
- **Re-verified:** `src/farmbench/engine/crop-quality.ts:1218` (`advanceStoredCropQuality`), `:1232-1320` (ornamental branch calling `advanceFlowerQuality` at `:1265`), caller `src/farmbench/engine/agronomy.ts:2139`. Source-verified, still true.

## F64-5 - `BASE_PRICES_CENTS` has no flower row, so the literal fallback disagrees with the catalog

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/markets.ts:232`.
- **Why it matters:** Normal runs use the catalog 650/900, but no-catalog paths fall back to the flower literals in `DEFAULT_PRICE_PROFILES`. Two sources for the same base price can drift.
- **Fix:** Add `cut_flowers` and `sunflower_flowers` to `BASE_PRICES_CENTS` (or derive the profiles from the catalog only).
- **Positive regression:** a no-catalog run quotes the same flower base as a catalog run.
- **Negative regression:** a grain base price is unchanged.
- **Re-verified:** `src/farmbench/engine/markets.ts:232-238` (no flower row), `:382-393` (flower literals 650/900), catalog `cut_flowers.json:45` (650) and `sunflower_flowers.json:44` (900). Source-verified, still true; today the literals happen to equal the catalog.
- **Improved fix:** adding rows to `BASE_PRICES_CENTS` alone changes nothing, because the flower entries in `DEFAULT_PRICE_PROFILES` hard-code 650/900 instead of reading `BASE_PRICES_CENTS` (`markets.ts:382-393`). Either make the flower profile entries read `BASE_PRICES_CENTS` like the grain rows do (`:288-312`), or derive flower profiles only from the catalog and delete the literals. Regression: a no-catalog run quotes the same flower base as a catalog run.

## New findings (enhancement pass)

## NEW-01 - The flower "harvest peak" is implemented as a 10% price discount inside the cut window

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/markets.ts:382-393` (flower `harvestPeakDay` 250 / 215), `:410` (`HARVEST_DISCOUNT = 0.1`), `:491-494` (`1 + 0.04*preHarvestPulse - 0.1*harvestPulse`); cut windows `cut_flowers.json:9-14`, `sunflower_flowers.json:9-13`.
- **Why it matters:** The profile comment says the harvest peak is the summer wedding/late-season cut window, i.e. a demand peak, but `seasonalMarketFactor` subtracts the harvest pulse. Day 250 sits inside the cut-flower window and day 215 inside the sunflower window, so during the only days a flower lot can exist the seasonal factor is driven *below* base - about 10% at day 250 and a few percent through the middle of the window. Combined with F64-1 this means the flower price path is positive only when nothing can be sold and negative when something can.
- **Fix:** For ornamental profiles, treat the harvest-window peak as a premium (or give flowers a separate holiday/wedding demand table with positive amplitude) and keep `HARVEST_DISCOUNT` for grain.
- **Positive regression:** a flower sale inside its cut window prices at or above the base close, and a grain crop's harvest discount is unchanged.
- **Negative regression:** an out-of-window flower day does not receive the premium, and mean reversion/determinism are unchanged.

## Enhancement pass summary

- `F64-1` Confirmed (High); cut-window numbers corrected to days ~152-263.
- `F64-2` Confirmed (Medium).
- `F64-3` Confirmed (Low).
- `F64-4` Confirmed (Low).
- `F64-5` Confirmed (Low); fix improved (BASE_PRICES_CENTS rows alone are inert).
- `NEW-01` New (Medium): harvest-window seasonal factor is a discount, not a demand peak.
- Totals: confirmed 4, corrected 1, invalidated 0, new 1.
