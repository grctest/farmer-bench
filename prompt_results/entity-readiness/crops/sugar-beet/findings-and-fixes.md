# Findings and fixes — Sugar beets (`sugar_beet`)

Severity scale: **Critical** (core-loop blocker, state corruption, harness crash, money mint); **High** (advertised capability dead, materially misleading, economically exploitable, major compliance gap); **Medium** (partial mechanic, hidden state, material agent friction); **Low** (localized schema/document/helper drift).

Every finding below was re-derived from the **current working-tree source** by direct reads. Prior audit text in this folder was treated as a dated committed artifact only, never as proof of current status. No runtime probe was run (no operator authorization for a dispatcher/model probe); no source, test, catalog, config, prompt or `lat.md/` file was modified.

## Open findings

### SB-01 — Value-factor upside above the graded coop quote cannot reach cash (High)

**Status:** open

**Evidence (source-verified):** `settledLotPriceCents` returns `Math.min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents)` (market-sale-paths.ts:261-289, cap at :274); `GRADE_DISCOUNTS["US No. 1"] = 0` (grade-discounts.ts:29) and the coop quote is 4,800¢/t (sugar_beet.json:64-68). `sugarBeetValueFactorForMeasuredQuality` publishes up to 1.2 (crop-quality.ts:284-296) and the overlay persists it as `valueFactor` (:845), so a 1.15 lot is booked at 5,520¢/t but paid 4,800¢/t. Source-verified.

**Exact fix:** In `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, add a state-derived `CONTRACT_GATED_CROPS` branch that permits a persisted lot `valueCentsPerUnit` above the graded quote when the lot carries a sugar-beet value factor, while retaining the grade haircut as a floor and refusing any caller-supplied price.

**Positive regression scenario:** A sucrose 20%/tare 5% US No. 1 lot with factor 1.15 settles at 5,520¢/t at sell_spot, sell_direct and every contract outlet.

**Negative regression scenario:** A caller-supplied `priceCents` or relabelled grade is ignored; a sample lot never settles above US No. 1.

### SB-02 — Prompt cites private/renamed storability symbols; public wrapper now exists (Medium)

**Status:** open (partially resolved)

**Evidence (source-verified):** `sugarBeetStorability` is still module-private (crop-quality.ts:486-509) and `rootHoldingDays` is private (:342-350); the prompt cites both. A public wrapper `rootHoldingWindowStatus` (:353-377) and `rootHoldingAlerts` (:379+) now exist and are live. Source-verified doc drift, not a dead mechanic.

**Exact fix:** Update `prompts/plan-prompt/crops-13-sugar-beet.md` and the lat link to cite `rootHoldingWindowStatus`/`harvestQualityOverlay`, or export the two helpers from `src/farmbench/engine/crop-quality.ts` if they are intended integration points.

**Positive regression scenario:** An auditor navigates from the prompt to a public symbol that reports `windowDays`, `elapsedDays` and `exceeded` for a root lot.

**Negative regression scenario:** Removing the internal `sugarBeetStorability` call at crop-quality.ts:837 must drop the lot storability record and fail the root overlay gate.

### SB-03 — Silent 14-day clamp fallback when a root profile is missing (Low)

**Status:** open

**Evidence (source-verified):** `rootHoldingDays` returns 14 when `short_term_holding_hours` is null/undefined (crop-quality.ts:347-349). Sugar beet has a real root profile (240–720 h → 20 days, grain-handling.json:182-201), so the fallback is currently unreachable for sugar_beet but would silently grant protection to a future root crop. Source-verified.

**Exact fix:** In `src/farmbench/engine/crop-quality.ts#rootHoldingDays`, emit `UNPUBLISHED_HOLDING_WINDOW` or throw for a root-class crop without a profile instead of returning 14.

**Positive regression scenario:** A sugar-beet lot clamps for exactly 20 days and alerts after day 20.

**Negative regression scenario:** A root-class row with null holding hours must not receive a protected 14-day window.

### SB-04 — Published final planting day 130 is non-RMA, not an insurance deadline (Low)

**Status:** open

**Evidence (source-verified):** `NON_RMA_FINAL_PLANTING_DAYS.sugar_beet = 130` (timing-curves.ts:914) merges into `FINAL_PLANTING_DAYS` (:931-940); `RMA_CROP_PROFILES` contains only corn, corn_early and soybean (calibrated-finance.ts:135,148,161). `finalPlantingCoverage` can only return `void_uninsured` for a crop with a published date, but no sugar-beet prevented-planting policy exists. Source-verified; the prompt calls it an RMA final planting day.

**Exact fix:** Document day 130 as advisory in the individual-entity prompt, or add a calibrated sugar-beet RMA profile in `src/farmbench/engine/calibrated-finance.ts#RMA_CROP_PROFILES` if prevented-planting coverage is intended.

**Positive regression scenario:** A late sugar-beet planting receives the priced late slope and a `void_uninsured` advisory without paying from a non-existent policy.

**Negative regression scenario:** A prevented-planting claim for sugar_beet must not pay from an RMA profile that does not exist.

## Resolved / now-fixed since the prior audit

- **SB-R1 — Catalog identity, seed and specialty contract are live** (source-verified): `CROP_IDS` includes `sugar_beet` (schemas.ts:56), catalog row is complete (sugar_beet.json:1-104), 55,000 seeds/ac and 0.65 stand (:33-39), 1,550 °C-days at 4.4 °C base (:4-9), coop 4,800¢/t (:64-68); `CONTRACT_GATED_CROPS` includes sugar_beet (timing-curves.ts:993) with `contractSettlementMode`/0.8 fallback (:1027-1036).
- **SB-R2 — Clamp holding clock and spoilage are live** (source-verified): `rootHoldingWindowStatus` (:353-377) and `rootHoldingAlerts` (:379+) read the persisted 20-day catalog window; `advanceStoredCropQuality` (:1005+) degrades persisted lot quality; sugar-beet overlay persists sugar/tare/storability (crop-quality.ts:829-855).

## Finding count

Open: **4**. Resolved/now-fixed: **2**.
