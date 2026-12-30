# Stage 08 — Harvest timing: right, too early, too late

**Verdict: Partially functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | What was verified | Source symbol | Evidence |
|---|---|---|---|
| Exposed | Harvest catalog window Aug 15–Oct 15 (`date_range`, `year_offset:0`); potato handling class `root` (75–80% water, 7–14 day holding); `get_crop_guide` publishes the window (`harvestWindow`, `harvestWindowRunDays`) | `src/farmbench/catalog/data/crops/potato.json`; `src/farmbench/catalog/data/grain-handling.json:270`; `src/farmbench/tools/registry/observability.ts:1971` | source-verified |
| Reachable | Harvest booking requires `stand.stage === 'mature'` (GDD ≥ 0.95 × target) — early/immature lift is refused `CROP_NOT_MATURE`; a dated-window mismatch only emits `outsideCatalogWindowWarning`; `harvestWindowBlock` returns `null` for potato because it only enforces `year_offset ≥ 1` and `dry_bean`/`sugar_beet` | `src/farmbench/tools/registry-work-order-harvest.ts:240-250,279,507`; `src/farmbench/tools/harvest-gates.ts#harvestWindowBlock:59` | source-verified |
| Executed | `daysDelayed` (days past maturity crossing) prices the late-lift loss and value path; `potatoCureOutcome` takes `daysBeforeMaturity` from `daysBeforeMaturityForStand`, `daysDelayed` and soil temperature | `src/farmbench/engine/crop-completion-harvest.ts:967`; `src/farmbench/engine/crop-completion.ts#daysBeforeMaturityForStand:588`; `src/farmbench/engine/crop-quality.ts#potatoCureOutcome:161` | source-verified |
| Effective | Early-lift penalty exists in `potatoCureOutcome` (storability loss after 5 early days; grade cap `US No. 2` ≥10 days, `sample` ≥20 days). **Reachability limit:** because the mature stage opens at 95% of `gddTarget`, the days-early value at the first legal harvest is `0.05×1350 / mean daily GDD` — about 5–6 days at a typical mean of 10–12 GDD/day. The 20-day `sample` cap is therefore unreachable (would need mean daily GDD < ~3.4), and the 10-day `US No. 2` cap needs a mean below ~6.8 (rare). | `src/farmbench/engine/phenology.ts#STAGE_GDD_FRACTIONS:184`; `src/farmbench/engine/crop-completion.ts:588-600`; `src/farmbench/engine/crop-quality.ts:161-225` | source-verified |
| Effective | Late-lift risk is priced indirectly: `daysDelayed` feeds bruise (+2 after 7 days), delay penalty, yield spoilage; weather blight/frost/hail kills flow through the shared kill gates; harvest frost gate requires an override | `src/farmbench/engine/crop-completion-harvest.ts:1362`; `src/farmbench/engine/crop-quality.ts:185-200`; `src/farmbench/engine/weather.ts#frostHarvestGate` | source-verified |
| Observable | Pre-harvest forecast: `get_field_status` publishes `cureForecast` (predicted grade, storability, grade risk reason, enabling tools `harvest_field`/`store_root_crop`), `predictedFloweringDay`, `frostEscape` | `src/farmbench/engine/observe-views.ts:5351-5390` | source-verified |
| Effective | Scaling root moisture is not used for grading: `estimateHarvestMoisture` returns `null` for `root` rows, so `harvestGradeForCrop` and `moistureCoupledHarvestLossPct` are skipped for potato (no 15.5% grain ceiling applied to tubers) | `src/farmbench/engine/crop-completion.ts#estimateHarvestMoisture:645-650`; `src/farmbench/engine/crop-completion-harvest.ts:882,1540` | source-verified |

## Trace notes

- Grain moisture helpers (`estimateFieldHarvestMoisturePct`, `moistureCoupledHarvestLossPct`, `drydownMoisture`, `moistureDiscountCents`) are deliberately bypassed for root lots (moisture = null). Potato is not silently priced as grain.
- The Aug 15–Oct 15 harvest window is **advisory only** for potato (warning + `get_crop_guide`). Because harvest is gated on GDD maturity rather than the calendar, an agent can lift before Aug 15 or after Oct 15 with no window-specific penalty. The mid-season blight/frost risk remains real through weather and quality, but the date window itself is not enforced. See F-03.
- The early-lift grade cap is effectively unreachable via the tool surface. See F-04.

## Relevant findings

- F-03 (Medium): Aug 15–Oct 15 harvest window is advisory only for potato.
- F-04 (Medium): early-lift grade caps (US No. 2 at 10 days, sample at 20 days) are effectively unreachable at the 95% GDD maturity gate.
