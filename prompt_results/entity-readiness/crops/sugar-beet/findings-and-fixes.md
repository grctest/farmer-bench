# Findings and fixes — Sugar beet (sugar_beet)

Severity scale: Critical (core-loop blocker, state corruption, harness crash, money mint); High (advertised capability dead, materially misleading, economically exploitable, major compliance gap); Medium (partial mechanic, hidden state, material agent friction); Low (localized schema/doc/helper drift).

## SB-01 — Value-factor upside above the coop reference cannot reach cash (High)

**Evidence:** `SUGAR_BEET_QUALITY_BANDS.valueFactor` is 0.75-1.2 (crop-quality.ts:240-246) and `sugarBeetValueFactorForMeasuredQuality` computes up to 1.2 (:284-296), persisted on the lot at harvest. But `settledLotPriceCents` caps payable at `gradeAdjustedMarketPriceCents` (`Math.min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents)`, market-sale-paths.ts:261-289) and US No. 1 discount is 0 (grade-discounts.ts:29), so a factor >1 never exceeds the 4,800c/t quote. Source-verified.

**Exact fix:** In `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, add a state-derived contract-quote branch for `CONTRACT_GATED_CROPS` that prices from the persisted lot `valueCentsPerUnit` when it exceeds the neutral market quote, while keeping the grade haircut as a floor; do not accept a caller price.

**Positive regression scenario:** A high-sucrose/low-tare US No. 1 lot with value factor 1.15 settles at 5,520c/t at every outlet.

**Negative regression scenario:** A caller-supplied `priceCentsPerUnit` or a relabelled grade must still be ignored; a sample lot must never settle above US No. 1.

## SB-02 — Cited storability helpers are module-private, not exported (Medium)

**Evidence:** Prompt cites `crop-quality.ts#sugarBeetStorability` and `#rootHoldingDays`, but both are declared `function` without `export` (crop-quality.ts:342,486). They ARE live: `sugarBeetStorability` is called at :837 inside `harvestQualityOverlay` and `rootHoldingDays` at :369/:507. Source-verified documentation drift, not a dead mechanic.

**Exact fix:** Either export the two helpers from `src/farmbench/engine/crop-quality.ts` if they are intended public integration points, or correct the prompt/lat link to the public wrapper `rootHoldingWindowStatus` / `harvestQualityOverlay`.

**Positive regression scenario:** An external caller can import `sugarBeetStorability` and assert `curingDays` equals the catalog 20-day clamp window.

**Negative regression scenario:** Removing the internal call at :837 must make the lot lose its storability record and fail the root overlay gate.

## SB-03 — Clamp holding window is a provisional catalog estimate with a silent 14-day fallback (Low)

**Evidence:** `rootHoldingDays` reads the `root` profile `short_term_holding_hours` (240-720h -> 20 days) from grain-handling.json, but returns 14 if the profile is missing or null (crop-quality.ts:342-350); all sugar-beet provenance is `estimate`/`low`. Source-verified.

**Exact fix:** In `src/farmbench/engine/crop-quality.ts#rootHoldingDays`, throw or emit an explicit `UNPUBLISHED_HOLDING_WINDOW` notice when a `root_crop` lacks a profile instead of silently substituting 14 days.

**Positive regression scenario:** A sugar-beet lot with the catalog profile clamps for exactly 20 days and alerts after day 20.

**Negative regression scenario:** A catalog row with `short_term_holding_hours: null` must not silently grant a 14-day protected window.
