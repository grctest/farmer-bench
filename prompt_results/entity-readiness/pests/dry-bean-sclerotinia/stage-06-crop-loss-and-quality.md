# Stage 6 — Crop loss and quality

Verdict: **partially functional** (one Medium wiring gap, DBS-03).

Persona: seed `1`, `realism_v1`, canonical opening, 365-day horizon. All evidence
`source-verified`; loss arithmetic is source-derived, not runtime-probed.

## Gate matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | `sclerotiniaHarvestSettlement`, `diseaseSeverityYieldFactor`, `sclerotiniaTimingGrade`, `harvestToInventory` exported |
| Reachable | pass | harvest completion calls the settlement for both hosts |
| Executed | pass | grade and `valueCentsPerUnit` are stamped on the persisted lot |
| Effective | **partial** | severity/efficacy loss reaches value; the missed-window timing *value* factor is computed and discarded (DBS-03); grade still downgrades |
| Observable / recoverable | pass | `diseasePressure`/`sprayedProtectant` in harvest report; grade on lot |
| Settled / durable | pass | lot sale settles at persisted grade/value at every outlet |
| Repeatable / economical | pass (static) | deterministic from state; economics not runtime-probed |

## Evidence matrix

| Claim | Source symbol / location | Evidence class |
|---|---|---|
| Untreated loss = `1 − pressure × 0.25` | `yield.ts#diseaseSeverityYieldFactor` lines 457–468; `sclerotiniaHarvestSettlement` lines 333–336 | source-verified |
| Fungicide inside window removes 0.6 of remaining loss | `sclerotiniaHarvestSettlement` line 337–339 (`1 − (1−untreated)×(1−efficacy)`), efficacy from profile | source-verified |
| Severe outbreak downgrades grade | `sclerotiniaHarvestSettlement` lines 340–350 → `sclerotiniaTimingGrade` (`crop-quality.ts` lines 2092–2110): `sample` ≥0.55, `US No. 2` ≥0.30 unsprayed | source-verified |
| Grade reaches the persisted lot | `combinedGrade` (`crop-completion-harvest.ts` lines 1302–1306) → `worstGrade([...])` (lines 1448–1464) | source-verified |
| Value reaches the persisted lot | `settledValueFactor` includes `diseaseFactor` (lines 1367–1379); `valueCentsPerUnit = base_price × settledValueFactor − dockage` (lines 1465–1469) | source-verified |
| Every sale outlet uses persisted grade/value | `market-sale-paths.ts#settledLotPriceCents`; `GRADE_DISCOUNTS` (`grade-discounts.ts` — `US No. 2` 0.02, `sample` 0.15) | source-verified |
| **Timing valueFactor discarded** | `sclerotiniaHarvestSettlement` lines 341–351 calls `sclerotiniaTimingGrade`, uses only `.grade`; `timing.valueFactor` never applied. Second consumer `crop-quality.ts#harvestQualityOverlay` lines 1160–1174 reads `sclerotiniaPressure`/`sprayedProtectant`, but `applyHarvestCompletion` calls it at line 886 **without** those two inputs | source-verified |
| Daily infection pressure compounds into yield | `agronomy.ts` lines 1743–1755 (`diseaseFactor` arg `1+0.5×infectionPressure`) and 2033 (`pestQuality: pestQ`) → `advanceFieldCrop` cumulative product | source-verified |

## Source-derived loss illustration (`source-verified`, not a runtime result)

For dry_bean at full untreated pressure (1.0) with no protectant:
`diseaseFactor = 1 − 1×0.25 = 0.75`; `sclerotiniaTimingGrade` returns
`valueFactor = 0.60`, grade `sample`. The current lot's **book** value uses only
the 0.75 severity factor. At sale, `market-sale-paths.ts#settledLotPriceCents`
pays the **lower** of that book value and the grade-adjusted market quote; with
`sample` discounted 15% (≈0.85 of base), the lower is the 0.75 book value, so the
grade discount does not even stack on top. Payable is therefore ≈0.75 of base,
**not** the 0.60 timing value factor. With a compliant protectant inside the
window, `diseaseFactor = 1 − 0.25×0.4 = 0.90` and grade is `null` at pressure ≤0.6,
so the intended 0.60-vs-0.90 gap collapses to 0.75-vs-0.90. Sunflower behaves
identically because the same branch and profile are used. This is DBS-03.

## Complete trace

- **Public tool / action & schema:** `harvest_field` (and zoned variants) in
  `field-work.ts#fieldWorkToolEntries` / `registry-work-order-harvest.ts`.
- **Registration & availability:** single harvest registration; available M/A/E.
- **Handler:** `crop-completion-harvest.ts#applyHarvestCompletion` lines 1090–1236
  and lot assembly lines 1407–1574.
- **Engine mutation:** `harvestToInventory` mints the single lot with persisted
  grade/value; `upsertHarvestSummary` writes the once-per-crop-year row.
- **Scheduler / Night caller:** scheduler completion gate; `tick.ts` canonical order
  puts harvest settlement before finance/scoring/observation.
- **Persisted state / invariants:** lot `grade`, `valueCentsPerUnit`,
  `harvestReport.diseasePressure`; `assertHarvestSummaryState` from
  `assertStateInvariants` validates the row.
- **Observation / alert:** harvest report block, `crop:head_rot` alert, field status.
- **Ledger / NAV:** sale posts through `settledLotPriceCents` (lower of booked value
  and quote), grade discount from `GRADE_DISCOUNTS`; NAV inventory/ growing-crop
  buckets use the persisted value.
- **Exact symbols:** `engine/crop-completion-harvest.ts#sclerotiniaHarvestSettlement`,
  `#applyHarvestCompletion`; `engine/crop-quality.ts#sclerotiniaTimingGrade`,
  `#harvestQualityOverlay`; `engine/yield.ts#diseaseSeverityYieldFactor`;
  `engine/market-sale-paths.ts#settledLotPriceCents`.

## Findings referenced

- **DBS-03 (Medium)** — exact fix and regression scenarios in `findings-and-fixes.md`.
- **Resolved since prior audit:** `pestSettledValueFactor` applies the host loss
  factor for non-disease guilds; for this disease the loss is carried by
  `diseaseFactor` instead, so the lot is not loss-free.
