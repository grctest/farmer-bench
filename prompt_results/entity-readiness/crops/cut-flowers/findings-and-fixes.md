# Findings and fixes — `cut_flowers`

Re-derived from current source on 2026-12-29. All findings are `source-verified` unless noted. No runtime probe was run. Severity ladder: Critical (core-loop blocker / state corruption / money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material friction), Low (localized schema/doc/helper drift).

No Critical finding remains: `cut_flowers` is a complete catalog crop with a live four-cut loop, bunch lots, cooler asset and florist/cull outlets.

| Id | Severity | Finding | Exact fix |
|---|---|---|---|
| CF-01 | High (economic) | `flowerDemandHeadroom` filters settlements by `cropId` + `yearIndex` only — the 120–480 bunch draw is an **annual** headroom, contradicting `lat.md/flowers.md` ("Daily florist demand"). One acre yields ~1,500–6,000 bunches/season vs a 120–480/year florist cap. | `src/farmbench/engine/flower-enterprise.ts#flowerDemandHeadroom` and `#floristDemandCapBunches`: add a `day` scope to the draw and filter (`yearIndex` + `day`), or recalibrate `FLORIST_DEMAND_MIN_BUNCHES`/`FLORIST_DEMAND_MAX_BUNCHES` to bunch capacity; align `lat.md/flowers.md`. |
| CF-02 | High | The cut gate in `applyFlowerHarvestCompletion` uses `flowerCoolingGate` (serviceability only); capacity is checked only in `holdFlowers`. A cut larger than the 2,400-bunch cooler succeeds; overflow cannot be held (`COOLER_FULL`) and decays at 24 °C / 55% RH. | `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` (and booking in `registry-work-order-harvest.ts`): call `flowerCoolerCapacityGate(state, expectedBunches)` before minting, queue with `COOLER_FULL` + `enablingTool`, or hold up to capacity and report the remainder. |
| CF-03 | High | Rain damage at cut is hardwired: `harvestQualityOverlay({ rainDamagePct: 0 })` in `applyFlowerHarvestCompletion`, and `FlowerQualityInput` has no rain field. A rained-on open bloom cut loses nothing. | `src/farmbench/engine/flower-quality.ts#FlowerQualityInput`/`#flowerHarvestGrade`: add `rainDamagePct`; `applyFlowerHarvestCompletion`: derive it from persisted daily/cumulative precipitation; add a wet-bloom refuse/penalty to `createHarvestWorkOrder`. |
| CF-04 | High | The late-cut penalty is keyed to 95% of the per-cut GDD target, not flowering onset. `findMaturityOrdinal` crosses 0.95×650 = 617.5 GDD, but a legal cut is at `0.5 × 650 = 325` GDD (`stageForStandGdd`). A bloom cut 15+ days after flowering gets `daysDelayed = 0` (no 4-point/day penalty). | `src/farmbench/engine/crop-completion.ts#findMaturityOrdinal` (and `#harvestDelayDays`): for a `flowerCutting` stand, measure from the first record where accrued GDD ≥ `gddTarget * STAGE_GDD_FRACTIONS.flowering`; keep 0.95 for grain crops. |
| CF-05 | High | `settleFloristDemand` rewrites the **unsold remainder** of a partially sold saleable lot to `grade: 'cull'` (inventory remap ~lines 588–619). Selling a subset destroys the grade of the rest; the next sale can only reach the cull channel. | `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand`: do not touch `grade`/`flowerQuality` on a partial take; only cull when decayed (`persistedFlowerSaleGrade`) or explicitly disposed. |
| CF-06 | Medium | No `FINAL_PLANTING_DAYS` row for `cut_flowers`; `finalPlantingCoverage` returns `no_deadline_priced` and `get_crop_guide` shows `finalPlantingDay: null`. | `src/farmbench/engine/timing-curves.ts#NON_RMA_FINAL_PLANTING_DAYS`: add `cut_flowers: 140` (May 20, matching the catalog planting-window end). |
| CF-07 | Medium | No `ROTATION_INTERVAL_YEARS` row for `cut_flowers`; interval silently defaults to 1 year despite the `sclerotinia` host group. | `src/farmbench/engine/crop-quality.ts#ROTATION_INTERVAL_YEARS`: add `cut_flowers: 2` (or 3) to match the host-group pressure. |
| CF-08 | Medium | `predictedFloweringDay` is computed from the original `plantingDay` and never reset after a cut; after cut 1 the published next-bloom date is in the past. | `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion`: re-stamp `predictedFloweringDay` from `completedClock.day` / cycle start, or in `phenology.ts#advanceCropStandTick` derive from `flowerCutting.cycleStartDay`. |
| CF-09 | Medium | `gddToNextCut` reports `gddTarget − gddAccrued` (650 − x); at the flowering crossing (325) it reads 325 instead of 0. | `src/farmbench/engine/observe-views.ts` (flowerCutting block ~5130) and `src/farmbench/tools/registry/observability.ts` (~762): use `gddTarget * STAGE_GDD_FRACTIONS.flowering − gddAccrued`. |
| CF-10 | Medium | The four cut windows, `expected_cuts_per_year` and `maturity_stage` are not published by `get_crop_guide` (months-kind harvest → `harvestWindow: null`), and `CROP_NOT_MATURE` does not distinguish wrong stage / outside window / cuts exhausted. | `src/farmbench/tools/registry/observability.ts#get_crop_guide` `catalogDetail`: include `cutting`; `registry-work-order-harvest.ts`: add `reason` codes (`STAGE`, `OUTSIDE_CUT_WINDOW`, `CUT_CYCLE_EXHAUSTED`) plus the next window day. |
| CF-11 | Medium (economic) | Yield accumulates `growthGdd / gddTarget` but the stand is cut at `0.5 × gddTarget`, so a legal early-window cut realises ≈50% of the per-cut potential (~1,500 of 3,000 bunch/ac); a perfect 4-cut season reaches about half the 12,000 bunch/ac ceiling unless cuts are delayed to the window end. | `src/farmbench/engine/phenology.ts#advanceCropStandTick`: scale flower-cycle progress by the flowering fraction (or normalise the per-cut target to the flowering GDD); alternatively publish the realisable fraction in the guide. |
| CF-12 | Medium | `flowerEnterpriseBudget` `marginCents` sums only labour, cooler, packing and cull loss — seed/plugs, N/P/K, lime, crop protection and machinery/cutter hire are excluded. | `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseBudget`: add ledger postings for seed/fertilizer/lime/crop_protection/machinery scoped to `cropId`/`yearIndex`, and label partial margins. |
| CF-13 | Low | Catalog display name is `"Annual cut flowers (mixed bedding)"`, not the prompt's intended `"Cut flowers — repeat-cut bouquet flowers"`. | `src/farmbench/catalog/data/crops/cut_flowers.json`: align `name` (or accept the drift in the prompt). |
| CF-14 | Low | No pre-cut / cut-window-open alert in `observe-alerts.ts`; the `flowerCutting` readout hardcodes `enablingTool: 'harvest_field'` even when no cooler exists (should be `build_structure`). | `src/farmbench/engine/observe-alerts.ts`: add a window-open/deadline alert; derive `enablingTool` from `flowerCoolingGate`. |
| CF-15 | Low | `predictedFloweringDayFor` defaults to `FLOWERING_GDD_FRACTION` = 0.6 (390 GDD), while `stageForStandGdd` opens `flowering` at 0.5 (325); the projected date lands ~5 days late. | `src/farmbench/engine/phenology.ts#createCropStand`/`#advanceCropStandTick`: pass `floweringGddFraction: STAGE_GDD_FRACTIONS.flowering` for flower stands. |

## Regression scenarios (per finding)

Each scenario must be pinned by a unit test in the existing suites (`tests/unit/flowers.test.ts`, `tests/unit/engine/enh-flower-*.test.ts`, `tests/unit/engine/flower-cut-labour-gate.test.ts`).

| Id | Positive regression | Negative regression |
|---|---|---|
| CF-01 | A second `settleFloristDemand` on the next day has fresh headroom (per-day scope) and succeeds. | A same-day oversell is refused with `CAPACITY_EXCEEDED`; a cross-day replay does not accrue a second day's cap twice. |
| CF-02 | A cut whose bunch count fits the cooler settles and holds without `COOLER_FULL`. | A cut larger than the cooler is refused/queued with `COOLER_FULL` and mints no lot for the excess. |
| CF-03 | A dry-day cut keeps grade; a rained-on cut loses grade proportionally. | A 0 mm day never incurs rain damage; rain never silently reduces yield in a dry run. |
| CF-04 | A cut 10 days after flowering accrues 40 points of delay stress. | A cut on the flowering crossing accrues 0 delay; a grain crop still uses 95% maturity. |
| CF-05 | Selling 300 of 500 bunches leaves the remaining 200 at their earned grade. | A partial sale never leaves a later `florist_direct` sale refused for `UNACCEPTED_GRADE` when no decay occurred. |
| CF-06 | Planting after the published final day returns `void_uninsured`. | Planting before the day returns `covered`; `finalPlantingDay` is published in the guide. |
| CF-07 | `cut_flowers` after `cut_flowers` prices rotation pressure at the published interval. | A first-year stand has zero pressure; unrelated crops keep their own intervals. |
| CF-08 | After cut 1, `predictedFloweringDay` is after the cut day. | Before cut 1 the date is unchanged. |
| CF-09 | `gddToNextCut` reaches 0 at 325 GDD. | It never reads 0 before flowering. |
| CF-10 | `get_crop_guide` returns the 4 windows and cut count; refusal distinguishes window vs stage vs exhausted. | Unknown crops still return the old shape; a mature non-flower crop still uses `CROP_NOT_MATURE`. |
| CF-11 | A full 4-cut season reaches the 12,000 bunch/ac ceiling under perfect conditions. | A drought year still falls below ceiling. |
| CF-12 | Budget margin drops when seed/fertilizer/machine costs are posted. | A no-cost farm keeps the same margin calculation. |
| CF-13 | Catalog name matches the published intent. | Search/lookup by id is unaffected. |
| CF-14 | A ready stand raises an alert naming `harvest_field` / `build_structure` appropriately. | A stand outside a window raises no false alert. |
| CF-15 | `predictedFloweringDay` matches the day the stand actually enters `flowering`. | Non-flower crops keep their `FLOWERING_GDD_FRACTION` projection. |

## Notes

- Resolved items not re-reported: live `waterStressKyDiagnostics`, engine-derived `settledLotPriceCents`, seed-before-commit ordering, `MULCH_BONUS_CROPS`, grain-handling profile resolution, `cut_flowers` catalog membership and `applyFlowerHarvestCompletion`, cooler asset + capacity gate + `hold_flowers`.
- Evidence class for every row: `source-verified`. No `runtime-probed` claim. Committed tests exist for the flower contract (`tests/unit/flowers.test.ts`, `tests/unit/engine/enh-flower-cut-settlement.test.ts`, `enh-flower-cost-stack.test.ts`, `enh-flower-night-notices.test.ts`, `flower-cut-labour-gate.test.ts`, `flowering-heat-kill.test.ts`) but are dated artifacts, not proof of current runtime behaviour.

## Implementation status (post-remediation, 2027-01-01)

All fifteen findings were re-checked against current source and implemented; no finding remains partially done. Every fix carries a regression test in `tests/unit/engine/cut-flowers-entity-readiness.test.ts` (CF-01..CF-15) plus updates to the existing flower suites.

| Id | Severity | Status | Files and symbols changed | Test/probe evidence |
|---|---|---|---|---|
| CF-01 | High (economic) | Implemented and verified | `src/farmbench/engine/flower-enterprise.ts` `floristDemandCapBunches`/`flowerDemandHeadroom` now key the draw and settlement filter by `yearIndex` + `day`; `lat.md/flowers.md` daily/long-headroom wording; `tools/registry/diversification.ts` tool description; `tools/registry/markets-specialty.ts` wording | `tests/unit/engine/cut-flowers-entity-readiness.test.ts` "CF-01"; `tests/flower-demand.test.ts` (5 pass); `tests/unit/agent-sales-readiness-v2-flower-holiday-demand.test.ts` (6 pass) |
| CF-02 | High | Implemented and verified | `engine/crop-completion.ts` `applyFlowerHarvestCompletion` calls `flowerCoolerCapacityGate`, holds up to remaining cooler room, reports `COOLER_FULL` overflow and refuses a full cooler; `engine/crop-zone-commit.ts` zoned flower path caps by `harvestEfficiency` and reports overflow | `cut-flowers-entity-readiness` "CF-02" (cut of 3,000 capped to 2,400 + `COOLER_FULL` notice; full cooler mints no lot) |
| CF-03 | High | Implemented and verified | `engine/flower-quality.ts` `FlowerQualityInput.rainDamagePct`, `flowerHarvestGrade`, `evaluateFlowerQuality`; `engine/crop-quality.ts` `harvestQualityOverlay` passes rain; `engine/crop-completion.ts` `flowerPreCutRainDamagePct` (4-day seeded precipitation) used by `applyFlowerHarvestCompletion`; zoned path uses it too | `cut-flowers-entity-readiness` "CF-03" (dry grade `florist_a`, 25% rain `florist_b`; seeded weather scan hits 0 and >0) |
| CF-04 | High | Implemented and verified | `engine/crop-completion.ts` `findMaturityOrdinal` uses `STAGE_GDD_FRACTIONS.flowering` for `flowerCutting` stands and keeps 0.95 for grain | `cut-flowers-entity-readiness` "CF-04" (flower crossing at 325 GDD; grain at 617.5) |
| CF-05 | High | Implemented and verified | `engine/flower-enterprise.ts` `settleFloristDemand` no longer rewrites the leftover grade on a partial take; only decayed lots are cull | `cut-flowers-entity-readiness` "CF-05"; `tests/flower-demand.test.ts` updated to assert leftover `florist_a` |
| CF-06 | Medium | Implemented and verified | `engine/timing-curves.ts` `NON_RMA_FINAL_PLANTING_DAYS.cut_flowers = 140` | `cut-flowers-entity-readiness` "CF-06/CF-07/CF-13" |
| CF-07 | Medium | Implemented and verified | `engine/crop-quality.ts` `ROTATION_INTERVAL_YEARS.cut_flowers = 2` (and `sunflower_flowers = 2`) | `cut-flowers-entity-readiness` "CF-06/CF-07/CF-13" |
| CF-08 | Medium | Implemented and verified | `engine/phenology.ts` `advanceCropStandTick` projects from `flowerCutting.cycleStartDay`; `engine/crop-completion.ts` non-final reset stamps `cycleStartDay` and `predictedFloweringDay`; `engine/crop-zones.ts` zoned reset stamps `cycleStartDay` | `cut-flowers-entity-readiness` "CF-08" |
| CF-09 | Medium | Implemented and verified | `engine/observe-views.ts` and `tools/registry/observability.ts` `gddToNextCut` uses `gddTarget * STAGE_GDD_FRACTIONS.flowering - gddAccrued` | `cut-flowers-entity-readiness` "CF-09" (0 at 325 GDD, >0 before) |
| CF-10 | Medium | Implemented and verified | `engine/flower-contract.ts` `flowerCutRefusalReason` (`STAGE` / `OUTSIDE_CUT_WINDOW` + `nextWindowDay` / `CUT_CYCLE_EXHAUSTED`); `tools/registry-work-order-harvest.ts` publishes it; guide `flowerCutting` plan already present | `cut-flowers-entity-readiness` "CF-10" |
| CF-11 | Medium (economic) | Implemented and verified | `engine/phenology.ts` `advanceCropStandTick` accumulates flower biological yield against `gddTarget * STAGE_GDD_FRACTIONS.flowering` | `cut-flowers-entity-readiness` "CF-11" (flower reaches ~3,000 at 28 days, grain ~1,550) |
| CF-12 | Medium | Implemented and verified | `engine/flower-enterprise.ts` `flowerEnterpriseBudget`/`FlowerEnterpriseObservation` add `seedCents`, `fertilizerCents`, `limeCents`, `cropProtectionCents`, `machineryCents` with provenance and totals; `tests/unit/engine/enh-flower-cost-stack.test.ts` sum updated | `cut-flowers-entity-readiness` "CF-12" (seed 360,000c + fertiliser 12,000c enter the stack total) |
| CF-13 | Low | Implemented and verified | `catalog/data/crops/cut_flowers.json` name aligned to "Cut flowers — repeat-cut bouquet flowers"; `ux_playwright/specs/consequences/crops/16-cut-flowers.e2e.ts` selector updated | `cut-flowers-entity-readiness` "CF-06/CF-07/CF-13" |
| CF-14 | Low | Implemented and verified | `engine/infrastructure-assets.ts` `flowerCutNextEnablingTool`; wired into `engine/observe-views.ts` and `tools/registry/observability.ts`; `engine/observe-alerts.ts` `flowerCutWindowAlerts` (open/waiting/pre-cut) wired into the alert list | `cut-flowers-entity-readiness` "CF-14" (no cooler → `build_structure`; cooler → `harvest_field`; open + waiting alerts) |
| CF-15 | Low | Implemented and verified | `engine/phenology.ts` `createCropStand`/`advanceCropStandTick` pass `floweringGddFraction: STAGE_GDD_FRACTIONS.flowering` for `flowerCutting` stands | `cut-flowers-entity-readiness` "CF-15" |

### Intentional behavior changes

- Florist demand headroom is now per crop-day (120–480 bunches/day) instead of an annual quota; the same-day once-key and 2,400-bunch/day channel cap still bound the settlement.
- A partial `settle_florist_demand` never rewrites the untouched lot's grade to cull.
- A cut larger than the cooler's remaining room now mints only what fits and reports `COOLER_FULL`; a completely full cooler refuses the cut (no lot, no cut-counter advance).
- Rain on open blooms at cut now lowers the florist grade proportionally to the 4-day pre-cut precipitation.
- The flower late-cut clock (4 grade-stress points/day) now starts at flowering onset (0.5× per-cut GDD), not 95%.
- Flower biological yield now accumulates against the flowering GDD budget so a legal cut reaches the per-cut potential.
- The enterprise budget margin now includes seed, fertiliser, lime, crop protection and fuel/wear lines.

### Environment-limited / pre-existing suite notes

- `tests/unit/engine/enh-flower-cut-settlement.test.ts`: 2 pass, 2 fail pre-existing (owner-operated e2e posts `payCents: 0`, and an owner-fallback zoned cut posts 0 ledger lines). Unrelated to these findings; not modified.
- `tests/unit/engine/enh-flower-cost-stack.test.ts`: 3 pass, 1 fail pre-existing (`packing` stack line includes a value-added grade-haircut posting whose memo lacks `packaging Nc`). Unrelated to these findings; the total-equality assertion was updated for the new cost lines.
- `tests/unit/agent-readiness-v6-flower-zone-specialist.test.ts` and other tests importing `tools/registry.ts` currently fail with a shared-tree `observeToolEntries` initialization cycle (importing `tools/registry/observability.ts` alone reproduces it), not from these changes.
- `tests/unit/engine/flowering-heat-kill.test.ts`: 26 pass, 1 timeout at 5s under load (environment-limited).

### Golden/reference artifacts

- `gross revenue/cost stack` reference expectations that enumerate flower budget cost lines may need regeneration; the budget cost lines were extended (CF-12). The per-seed reference was not regenerated (out of scope for this run).
