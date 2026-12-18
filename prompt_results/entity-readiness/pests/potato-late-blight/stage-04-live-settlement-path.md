# Stage 4 — Live settlement path

**Result: fully functional.** Evidence class: **source-verified**. No runtime probe.

## Gate matrix

| Gate | Status | Basis |
|---|---|---|
| Exposed | Pass | `advancePestPressure`, `diseaseInfectionPressure`, `sclerotiniaDiseasePressure`, `applyHarvestCompletion` exported; no duplicate registration. |
| Reachable | Pass | Agronomy tick and harvest work-order completion are always scheduled in `CANONICAL_SYSTEM_ORDER`. |
| Executed | Pass | `agronomy.ts#940` advances pressure; `crop-zones.ts#1934` computes infection; `crop-completion-harvest.ts#1166/1392` settles potato. |
| Effective | Pass | Persisted `field.cropQuality.blightPressure`, stand `cumulativeQuality`, lot `grade`, `valueCentsPerUnit`, `diseasePressure`, `sprayedProtectant`, `pestEconomics`. |
| Observable/recoverable | Pass | All persisted values re-published via scouting, field status, alerts and harvest report. |
| Settled/durable | Pass | Lot mint uses single choke `harvestToInventory`; invariant hub runs on night close. |
| Repeatable/economical | Pass | Deterministic state-derived inputs; idempotent work-order completion keys. |

## Evidence matrix

| Claim | Exact symbol / location | Evidence class |
|---|---|---|
| `advancePestPressure` is called from agronomy | `agronomy.ts#pestPressureComponents` (`:889`), call at `:940`; bounded by basis-point helpers (`pests.ts#48–83`) | source-verified |
| `diseaseInfectionPressure` live via crop zones | `crop-zones.ts#cropWeatherStress` (`:1931–1946`), called from `agronomy.ts#1612`; result is `stand.infectionPressure` | source-verified |
| `sclerotiniaDiseasePressure` live via sclerotinia settlement | `crop-completion-harvest.ts#sclerotiniaHarvestSettlement` (`:290–352`), call at `:328`, invoked from the dry_bean/sunflower harvest branch (`:1214`); **not applicable to potato**, which uses `potatoBlightProtectantWindow` at `:1166` | source-verified |
| Potato protectant window gates the lot | `crop-completion.ts#potatoBlightProtectantWindow` (`:1330–1372`): fungicide completion inside `[flowering-10, flowering+14]` when persisted blight pressure ≥0.3; called at `crop-completion-harvest.ts#1166` | source-verified |
| Timing adjustment changes grade and value | `crop-quality.ts#potatoBlightTimingAdjustment` (`:2038–2072`): in-window → `valueFactor 1-0.1p (≥0.9)`, grade `US No. 1/US No. 2`; missed window → 0.85 at p≥0.3, 0.6 + `sample` at p≥0.55 | source-verified |
| Harvest fold into persisted lot | `crop-completion-harvest.ts#1177–1188` (`diseasePressure`, `diseaseFactor`, `diseaseGrade`), `:1367–1379` (`settledValueFactor` product), `:1446–1469` (`grade`, `valueCentsPerUnit`), `:1503` (`sprayedProtectant`, `diseasePressure` on harvest report), `:1580` (`pestEconomics`) | source-verified |
| Daily persist of blight pressure | `agronomy.ts#1541–1553` (`potatoBlightPressure`), `:1567–1570` (`fieldCropQuality('potato', blightPressure)` night only), `:1756–1758` (`potatoBlightQuality` trailing factor) | source-verified |
| Single lot-mint choke | `harvest.ts#harvestToInventory` (documented `lat.md/crops.md#Harvest grading and settlement`); caller at `crop-completion-harvest.ts#1407` | committed-artifact |

## Complete trace

- **Public tool / action and schema:** `harvest_field` (`field-work.ts#1031+`, action `harvest`, phase `M/A/E`, `schemaWithExtraArgs('harvest_field','field_work',...)`) creates the work order; `activate_work_order` binds resources; completion runs in the scheduler/Night pass. Potato blight has no separate settlement tool — the harvest work order is the public action.
- **Registration and availability predicate:** `harvest_field` is a single registry entry with no `available`/`prerequisite`; `agronomy` and `scheduler` are named slots in `tick.ts#CANONICAL_SYSTEM_ORDER` (`:26–43`).
- **Handler / engine mutation:** `crop-completion.ts#applyCropWorkOrderCompletion` dispatches to `crop-completion-harvest.ts#applyHarvestCompletion` (called for potato at `:1407`), which computes `blightPressure` from persisted `field.cropQuality.blightPressure` (`:1106–1120`), evaluates the protectant window (`:1166`) and timing (`:1178`), folds into `settledValueFactor` (`:1367`) and mints the lot through `harvestToInventory` (`:1407`).
- **Scheduler/Night caller:** `facade.ts#endPhase` → `tick.ts#runTick` → `scheduler`/`agronomy` systems; pressure accrues on night ticks (`agronomy.ts#1568`), harvest completion binds to `recordCompletedWorkOrder` (`finance-night.md#Night and work-order wiring`).
- **Persisted state / invariants:** `field.cropQuality.blightPressure` ∈ [0,1] (`invariants-sensing-marketing-water.ts#153`); lot grade/value checked by `assertStateInvariants` and `assertHarvestSummaryState` (`lat.md/crops.md#Harvest summaries`); `CROP_SETTLEMENT_FAILED` notice on settlement fault rather than illegal `complete → failed`.
- **Observation / alert:** `blightProtectantWindow` in `get_field_status` (`observability.ts#880`); `crop:spray_window:potato:<field>` alert (`observe-alerts.ts#1444–1451`); harvest report stores `sprayedProtectant`, `diseasePressure`, `solanaceousPressure` (`crop-completion-harvest.ts#1503`, `:1520`).
- **Ledger / NAV settlement:** lot `valueCentsPerUnit` and grade are the cash-basis truth; `market-sale-paths.ts#settledLotPriceCents` (`:476–534`) resolves grade at sale, caller label cannot clear it; `scoring.ts#computeNav` inventories lots.
- **Exact source symbols:** `agronomy.ts#advancePestPressure`, `#pestPressureComponents`, `#createAgronomySystem`; `crop-zones.ts#cropWeatherStress`; `pests.ts#sclerotiniaDiseasePressure`; `crop-completion-harvest.ts#sclerotiniaHarvestSettlement`, `#applyHarvestCompletion`; `crop-completion.ts#potatoBlightProtectantWindow`; `crop-quality.ts#potatoBlightTimingAdjustment`.

## Resolved since prior audit

The prior report asserted "harvest settlement applies the loss" without tracing the path. Current source shows two distinct live channels: (1) nightly `potatoBlightPressure` → `field.cropQuality.blightPressure` → `potatoBlightProtectantWindow`/`potatoBlightTimingAdjustment` → lot grade/value; (2) `pestSettlementEconomics` → `pestEconomics` report on the lot. For a disease profile, `pestValueFactor` is deliberately neutral (`crop-completion-harvest.ts#1358–1366`) because the disease loss is already folded via `diseaseFactor`; this is not a missing settlement.

## Findings

PLB-01 (Medium) applies to the *source* of the pressure, not to the settlement wiring, which is fully live.
