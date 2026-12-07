# Findings and fixes - 64 flower-holiday-demand-farmer

Severity: Critical = core-loop blocker, state corruption, harness crash or money mint. High = advertised capability dead, materially misleading, economically exploitable or major compliance gap. Medium = partial mechanic, hidden state or material agent friction. Low = localized schema/doc/helper drift.

Counts: Critical 0, High 1, Medium 1, Low 3.

---

## F64-1 - Holiday price pulse peaks before the flower harvest window, so it cannot be captured

- **Severity:** High
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/markets.ts:382` (`cut_flowers` preHarvestPeakDay 45), `:388` (`sunflower_flowers` 130), `:409` (`PRE_HARVEST_PREMIUM = 0.04`), `:490` (sigma 45); harvest windows `src/farmbench/catalog/data/crops/cut_flowers.json:9`, `sunflower_flowers.json:9`.
- **Why it matters:** The lens is holiday demand spikes for flowers. The cut-flower price peak is at day 45 (mid-February) while cut flowers are cut in June-September (about days 152-273); at day 152 the Gaussian pulse is about 0.06 of its peak, adding roughly 0.24% to the close. Sunflowers peak at day 130, before their July window. Even at the peak the bump is only 4%. The advertised spike is therefore economically inert for a flower farmer, and no inventory can exist at the peak because vase life is about a week.
- **Fix:** Move the flower peaks into the cut windows (or make the pulse an explicit holiday table keyed by day and crop), and raise the amplitude for ornamental demand. Keep grain profiles untouched.
- **Positive regression:** at a holiday day inside the cut window the flower close is at least, say, 10% above its base, and a sale that day posts more cash than the same sale a week earlier.
- **Negative regression:** a grain crop's seasonal factor is unchanged, and an out-of-window flower day does not get the holiday bump.

## F64-2 - Florist demand headroom ignores the holiday pulse

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/flower-enterprise.ts:219` (`floristDemandCapBunches` is a uniform seeded draw); `src/farmbench/tools/registry/diversification.ts:601` (`settle_florist_demand`).
- **Why it matters:** Even if the price pulsed, the annual bunch demand cap is independent of the day, so a holiday does not increase how many bunches the florist will take. "Demand spike" exists only as a price multiplier, not as demand.
- **Fix:** Scale the headroom for the day by the same seasonal factor (or a holiday demand table), and expose it in the tool result.
- **Positive regression:** the demand cap on a holiday day exceeds the off-season cap, and a request above the off-season cap but below the holiday cap succeeds on the holiday.
- **Negative regression:** total annual settlements still cannot exceed the annual cap.

## F64-3 - Audit prompt premise is stale: flower price profiles and catalog provenance exist

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/markets.ts:382`, `:388`; `src/farmbench/engine/scenario.ts:638`.
- **Why it matters:** The prompt says there is no flower/ornamental profile and only hard-coded literals. Both are false. Reporting them would mislead later audits.
- **Fix:** Update the prompt/design text.
- **Positive regression:** a doc test lists every `DEFAULT_PRICE_PROFILES` key.
- **Negative regression:** a new profile without a doc entry fails.

## F64-4 - Prompt cites finished-good spoilage symbols as the raw flower-lot owner

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/value-added-processing.ts:294`, `:345`, `:925` versus the real owner `src/farmbench/engine/crop-quality.ts:1218`.
- **Why it matters:** `SHELF_LIFE_SPOILAGE_SHARE` and `gradedLotSaleGate` apply to finished/graded goods; raw bunch perishability is `advanceStoredCropQuality`. An auditor following the prompt would check the wrong code.
- **Fix:** Correct the design reference to `advanceStoredCropQuality` -> `advanceFlowerQuality`.
- **Positive regression:** the documentation names the function that actually mutates raw flower lots at Night.
- **Negative regression:** finished-good spoilage is still documented separately.

## F64-5 - `BASE_PRICES_CENTS` has no flower row, so the literal fallback disagrees with the catalog

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/markets.ts:232`.
- **Why it matters:** Normal runs use the catalog 650/900, but no-catalog paths fall back to the flower literals in `DEFAULT_PRICE_PROFILES`. Two sources for the same base price can drift.
- **Fix:** Add `cut_flowers` and `sunflower_flowers` to `BASE_PRICES_CENTS` (or derive the profiles from the catalog only).
- **Positive regression:** a no-catalog run quotes the same flower base as a catalog run.
- **Negative regression:** a grain base price is unchanged.
