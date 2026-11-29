# Findings and fixes — Sugar beets (`sugar_beet`)

Severity rubric: **Critical** (core-loop blocker/state corruption/money mint), **High** (advertised capability dead, materially misleading, economically exploitable, major compliance gap), **Medium** (partial mechanic, hidden state, material agent friction), **Low** (localized schema/document/helper drift).

Every current finding is **source-verified** against the checked-out source. Prior text in this folder is a `committed-artifact` (2026-11-28) kept only to preserve IDs; no runtime probe was run.

## SB-01 — Value-factor upside above the graded coop quote cannot reach cash

**Severity:** High. **Evidence class:** source-verified.

**Evidence:** `sugarBeetQuality` publishes a 0.75–1.2 value factor (crop-quality.ts:307-339, `SUGAR_BEET_QUALITY_BANDS`) and the harvest overlay persists it (crop-quality.ts:829-855, `settledValueFactor` at crop-completion-harvest.ts:1037-1048). But `settledLotPriceCents` caps payable price at `min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents)` (market-sale-paths.ts:261-281) and `GRADE_DISCOUNTS['US No. 1'] = 0` (grade-discounts.ts), so a factor >1 never lifts cash above the 4,800¢/t quote (sugar_beet.json#base_price). Downside factors do reach cash. Source-verified.

**Exact fix:** Add a state-derived branch in `market-sale-paths.ts#settledLotPriceCents` that lets a persisted sugar-beet value factor above 1 raise payable price while keeping the grade haircut as a floor and refusing caller prices.

**Regression scenarios:**

- Positive: A sucrose 20%/tare 5% US No. 1 lot with factor 1.15 settles at 5,520¢/t at spot, direct and coop outlets.
- Negative: A caller-supplied price or relabelled grade is ignored and a sample lot never settles above US No. 1.

## SB-02 — Prompt cites private storability symbols; public wrapper now exists

**Severity:** Medium. **Evidence class:** source-verified.

**Evidence:** The prompt cites `sugarBeetStorability` and `rootHoldingDays`; both remain module-private functions (crop-quality.ts:486-509 and :342-350). A public `rootHoldingWindowStatus` (:353-377) and `rootHoldingAlerts` (:379-405) do exist and are live. This is doc drift, not a dead mechanic; partially resolved.

**Exact fix:** Cite `rootHoldingWindowStatus`/`harvestQualityOverlay` in the prompt, or export the two helpers if they are intended integration points.

**Regression scenarios:**

- Positive: An auditor navigates from the prompt to a public symbol reporting `windowDays`, `elapsedDays` and `exceeded`.
- Negative: Removing the internal `sugarBeetStorability` call at crop-quality.ts:837 drops the lot storability record and fails the root overlay gate.

## SB-03 — Silent 14-day clamp fallback when a root profile is missing

**Severity:** Low. **Evidence class:** source-verified.

**Evidence:** `rootHoldingDays` returns a silent 14-day window when `short_term_holding_hours` is null/undefined (crop-quality.ts:347-349). Sugar beet has a real 240–720 h root profile (grain-handling.json#sugar_beet → 20 days), so the fallback is currently unreachable for this crop.

**Exact fix:** Emit `UNPUBLISHED_HOLDING_WINDOW` or throw for a root-class crop with no profile instead of granting 14 days.

**Regression scenarios:**

- Positive: A sugar-beet lot clamps for exactly 20 days and alerts after day 20.
- Negative: A root-class row with null holding hours receives no protected window.

## SB-04 — Published day-130 deadline is non-RMA, not an insurance deadline

**Severity:** Low. **Evidence class:** source-verified.

**Evidence:** `NON_RMA_FINAL_PLANTING_DAYS.sugar_beet = 130` (timing-curves.ts:906-908) merges into `FINAL_PLANTING_DAYS` (:931-940); `RMA_CROP_PROFILES` contains only corn/corn_early/soybean (+ provisional sunflower/canola), with no sugar-beet prevented-planting policy (calibrated-finance.ts:135+). The prompt calls day 130 an RMA final planting day.

**Exact fix:** Document day 130 as advisory or add a calibrated sugar-beet RMA profile if coverage is intended.

**Regression scenarios:**

- Positive: A late sugar-beet planting takes the priced late slope and an advisory `void_uninsured` signal without paying from a nonexistent policy.
- Negative: A prevented-planting claim for sugar_beet pays nothing from an RMA profile that does not exist.

## Now-fixed items (removed from the current finding count)

- Catalog identity, 55,000 seeds/ac, 0.65 stand, 1,550 °C-days at 4.4 °C and 4,800¢/t coop quote are live (source-verified).
- Clamp holding clock and spoilage are live: `rootHoldingWindowStatus`, `rootHoldingAlerts`, `advanceStoredCropQuality` and the persisted sugar/tare/storability overlay (source-verified).
- `CONTRACT_GATED_CROPS` membership and the 0.8× `contractSettlementMode` fallback are live (source-verified).
