# Stage 6 — Crop loss and quality

**Result: fully functional.** Evidence class: **source-verified**. No runtime probe.

## Gate matrix

| Gate | Status | Basis |
|---|---|---|
| Exposed | Pass | `potatoBlightQuality`, `potatoBlightTimingAdjustment`, `potatoCureOutcome`, `grade-discounts`, `market-sale-paths` all exported. |
| Reachable | Pass | Harvest completion and daily agronomy folds are wired in the tick/scheduler. |
| Executed | Pass | `crop-completion-harvest.ts#1178`, `#1446`, `#1467`; `agronomy.ts#1756`. |
| Effective | Pass | Severe outbreak lowers lot valueFactor to 0.6 and grade to `sample`; in-window protectant holds ≥0.9 and US No. 1/2. |
| Observable/recoverable | Pass | `diseasePressure`, `sprayedProtectant`, `solanaceousPressure`, `blightPressure` on harvest report and field status. |
| Settled/durable | Pass | Grade/value persisted on the lot; `GRADE_MULTIPLIERS`/`gradeDiscountRate` applied at every sale outlet. |
| Repeatable/economical | Pass | Worst-grade combination is deterministic; caller grade label cannot clear persisted loss. |

## Evidence matrix

| Claim | Exact symbol / location | Evidence class |
|---|---|---|
| Daily quality haircut from blight | `crop-quality.ts#potatoBlightQuality` (`:109–112`): `clamp(1 - 0.6*p, 0.4, 1)`; applied as trailing factor `agronomy.ts#1756–1758` | source-verified |
| Severe blight lowers cure/storability | `crop-quality.ts#potatoCureOutcome` (`:139–180`): `blightPenalty = blight*0.3`, storability floored 0.45, `storageLossPctPer30Days` 1–12 | source-verified |
| Missed window downgrades grade/value | `crop-quality.ts#potatoBlightTimingAdjustment` (`:2038–2072`): p≥0.55 → 0.6/`sample`; p≥0.3 → 0.85/`US No. 2`; in-window → 1−0.1p/`US No. 1` or `US No. 2` | source-verified |
| Lot price and grade persisted | `crop-completion-harvest.ts#1446–1469`: `grade: worstGrade([...])`, `valueCentsPerUnit = round(base_price * settledValueFactor) - dockage` | source-verified |
| Disease profile value factor is neutral (disease loss already folded) | `crop-completion-harvest.ts#1358–1366`: `pestValueFactor = 1` when `settlementProfile.kind === 'disease'`; loss enters through `diseaseFactor` from `:1178` | source-verified |
| Crop value from state for economics report | `crop-completion-harvest.ts#1389–1398`: `pestCropValueCentsPerAcre(crop) ?? PEST_ALERT_CROP_VALUE_CENTS_PER_ACRE` | source-verified |
| Sale outlets enforce grade | `market-sale-paths.ts#settledLotPriceCents` (`:476–534`) re-derives grade from lot truth; `:729` `GRADE_MULTIPLIERS`, `:379` `gradeDiscountRate`, `:384` `gradeDiscountCents`; `lat.md/compliance-trade.md#Shared outlet refusals` documents donation/collateral/drought/fuel outlets | source-verified / committed-artifact |
| NAV includes downgraded lots | `scoring.ts#NavBreakdown.inventory` (`:65`), `computeNav`, `forcedLiquidationNav` (documented `lat.md/scoring.md#NAV and outcomes`) | source-verified |

## Complete trace

- **Public tool / action and schema:** no separate "apply loss" tool; loss is a consequence of `harvest_field` (work order) and any sale tool (`sell_spot`, `sell_direct`, `settle_elevator`, `sell_product`, `donate`, collateral). Their schemas are generated closed schemas with engine-authoritative price keys filtered (`input-schema-fallbacks.ts#REJECTED_PRICE_ARG_KEYS`).
- **Registration and availability predicate:** sale tools are single entries in their domain groups; `marketChannelsToolEntries`/`marketsToolEntries` route raw crop lots with unit-aware redirects (`lat.md/tool-catalog.md#Markets and logistics`).
- **Handler / engine mutation:** `applyHarvestCompletion` folds `diseaseFactor` into `settledValueFactor`, computes `combinedGrade = worstGrade(...)`, and mints the lot with `valueCentsPerUnit` and `grade`. `advanceStoredCropQuality` regrades stored lots nightly (root lots included; `lat.md/crops.md#Crop quality and rotation memory`).
- **Scheduler/Night caller:** `agronomy.ts#createAgronomySystem` updates `field.cropQuality.blightPressure` nightly; `crop-completion.ts#applyCropWorkOrderCompletion` settles the harvest order; `market-system`/sale handlers settle cash at sale.
- **Persisted state / invariants:** lot fields `grade`, `valueCentsPerUnit`, `harvestReport.diseasePressure`, `sprayedProtectant`, `blightPressure` (quality), `pestEconomics`; `assertStateInvariants` checks lot/ledger/NAV consistency; grade discounts bounded by `CANONICAL_GRADE_DISCOUNTS`.
- **Observation / alert:** `get_inventory`/`get_field_status` expose lot grade and disease pressure; `explain.yieldLimiters` publishes degree-day band as `advisoryOnly` only for corn rootworm/FHB (`observe-views.ts#3289`), not potato; `blightProtectantWindow` field status (`:880`).
- **Ledger / NAV settlement:** the downgraded lot's book value is the sale cost basis; `settledLotPriceCents` takes the lower of quote and booked value, so the loss reaches cash at every outlet; NAV inventory bucket prices held lots.
- **Exact source symbols:** `crop-quality.ts#potatoBlightQuality`, `#potatoBlightTimingAdjustment`, `#potatoCureOutcome`; `crop-completion-harvest.ts#applyHarvestCompletion`, `#pestSettlementEconomics` call; `market-sale-paths.ts#settledLotPriceCents`, `#GRADE_MULTIPLIERS`; `agronomy.ts#pestPressureComponents`.

## Resolved since prior audit

Prior report stated `potatoBlightQuality` as `clamp(1 - 0.6 × pressure, 0.4, 1)` reaching lot grade at every outlet; current source confirms both the daily fold and the separate harvest `potatoBlightTimingAdjustment`, and confirms V-05: `pestSettledValueFactor` applies for non-disease profiles while disease loss uses `diseaseFactor`. No open finding in this stage.

## Findings

None. Note the plan-derived magnitudes caveat (PLB-03) and the source-curve caveat (PLB-01); neither breaks the loss settlement itself.
