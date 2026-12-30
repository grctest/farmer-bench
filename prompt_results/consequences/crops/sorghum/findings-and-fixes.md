# Findings and fixes — sorghum

Re-derived on 2026-12-29 from the current tree for `prompts/consequences/crops/06-sorghum.md`.
Method: static source verification. Evidence class `source-verified` / `source-derived`
only — runtime behaviour was not re-probed.

## Severity-ranked findings

### F-01 — High — The default zoned sorghum path never consumes the explicit Ky drought curve

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/agronomy.ts#qualityForZone` (`:2205`, `waterQuality:
  zoneWfps === undefined ? 1 : waterloggingStressFactor(zoneWfps)` at ~`2340`) vs the
  whole-field channel at `agronomy.ts:1979` (`etWaterQualityFactor`);
  `src/farmbench/engine/crop-zones.ts#plantZone` (`:503`); `crop-zone-commit.ts` plant
  branch (`:1115`); default opening attaches zones unconditionally
  (`src/farmbench/engine/scenario.ts` ~`463`/`741`).
- **Observed:** `WATER_STRESS_KY.sorghum.overall = 0.65` is mapped by
  `waterStressCropIdFor`/`waterStressStageFor` and consumed by `etDeficitYieldFactor`
  only in the whole-field agronomy tick. The zoned daily-quality callback passes
  `waterloggingStressFactor` for `waterQuality` and never computes an ET deficit, so a
  zoned sorghum stand (the default opening) receives **zero** drought response from the
  explicit 0.65 curve and never persists `waterStressKyStage`/`etDeficitFactor`. By the
  same route `plantZone` uses the legacy `plantingDateYieldFactor` and skips both the
  calibrated late-planting tiers and the `void_uninsured` ×0.7 factor (whole-field
  `applyPlantCompletion`, `crop-completion.ts:841–872`). The corn comparison would also
  read 1.0 vs 1.0 on zoned fields, so the drought-hedge thesis is not testable on the
  default path.
- **Fix:** extract the water-stress computation into one helper used by both paths — in
  `qualityForZone`, call `etWaterQualityFactor` with the zone stand's crop/stage, zone
  soil, local ET and zone WFPS, and stamp `waterStressKyStage`/`etDeficitFactor` onto
  zone telemetry. In `plantZone`/`crop-zone-commit`, use
  `calibratedPlantingCropForCrop` + `calibratedPlantingYieldFactor` +
  `finalPlantingCoverage`/`FINAL_PLANTING_VOID_FACTOR` exactly as `applyPlantCompletion`
  does. Emit the same `crop:water_stress` alert for zone stands.
- **Paired regressions:**
  - **Negative:** plant sorghum in the default zoned opening, force an ET denominator
    deficit (ETa/ETm = 0.7); assert the zone stand's `etDeficitFactor ≈ 0.805`, the zone
    `qualityHistory[].waterQuality` reflects that factor, and `get_field_status` reports
    `waterStressKy: 0.65` (flatter than corn 1.3/1.5). Also assert a Jul 5 zoned
    planting carries `void_uninsured` and a lower `plantingFitness` than a May 25 one.
  - **Positive:** same deficit on a fallow/irrigated comparison; assert water-quality
    factor returns 1 and no `crop:water_stress` alert fires.

### F-02 — High — Sorghum elevator drying fee and scale-shrink bands are `null`

- **Evidence class:** source-verified + committed-artifact.
- **Where:** `src/farmbench/catalog/data/grain-handling.json` sorghum profile (`:116`),
  consumed by `src/farmbench/engine/market-sale-paths.ts#wetLotSettlementAdjustment`
  (`:495`, `hasRate` guard `:531–536`) via `tools/registry/logistics.ts#settle_elevator`
  (`:1793`), `tools/registry/markets-tool-sell-spot.ts` (`:550–572`),
  `tools/registry/market-channels.ts` (`:1488`). Quotation divergence in
  `tools/registry/logistics.ts#rankHaulDestinations` (`:482`, 8 ¢/bu/pt fallback
  `:513–517`).
- **Observed:** Sorghum carries `elevator_drying_fee_cents_per_bu_per_point: null` and
  `elevator_shrink_pct_per_moisture_point: null` while corn carries 4–8 ¢/bu/pt and
  1.3–1.4 %/pt. `wetLotSettlementAdjustment` returns `{dryingFeeStatus:'unavailable',
  dryingFeeCents:0, shrinkQuantityBu:0, paidQuantityBu:quantity}` for a 14–18 % sorghum
  lot, so the only moisture cost is the flat `high moisture` 12 % grade haircut. This
  contradicts the crop's `storage_sensitive` flag and 13.5 % safe-storage ceiling and
  means `rankHaulDestinations` advertises a fee the settlement never charges.
- **Fix:** populate both sorghum fields in `grain-handling.json` with published bands
  (e.g. fee `{min:4,max:8}`, shrink `{min:1.2,max:1.4}`). No engine change is needed —
  every outlet already reads these through `wetLotSettlementAdjustment` and
  `elevatorScaleShrink`; the matrix/settlement divergence closes automatically.
- **Paired regressions:**
  - **Negative:** harvest sorghum at ~20 % moisture and settle at the elevator; assert
    `dryingFeeStatus:'charged'`, `dryingFeeCents > 0`, `paidQuantityBu < grossQuantityBu`,
    and cash increases by net once.
  - **Positive:** dry the same lot on farm to ≤13.5 %; assert settlement reports
    `dryingFeeStatus:'not_required'`, full `paidQuantityBu`, `US No. 1`, and the already
    paid `dryingFeePaidCents` is credited once.

### F-03 — High — Sorghum has no replant trigger and no default target population

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/timing-curves.ts#REPLANT_TRIGGERS` (`:484`),
  `src/farmbench/engine/crop-zones.ts#cropWeatherStress` (`:2000`),
  `src/farmbench/tools/registry/observability.ts#get_replant_advice` (`:2892`),
  `src/farmbench/tools/registry-work-order-planting.ts` (`:1094–1113`).
- **Observed:** `REPLANT_TRIGGERS` has corn, soybean, oats, barley, pumpkin, canola,
  potato and sugar_beet but **not sorghum**. `hasReplantTriggerForCrop('sorghum')` is
  false, so `cropWeatherStress` sets `replantRecommended = false`; the `crop:replant`
  alert cannot fire and `get_replant_advice` returns `cropId:null`/`supported:false`.
  Only flower crops get a default `targetPopulationPerAcre` (`flowerTargetPopulation`),
  so a sorghum planting without an explicit target persists no `targetPlantsPerAcre` and
  no `emergedPlantsPerAcre`. The catalog supplies 70,000 seeds/ac and 0.85 final stand
  (59,500 plants/ac), enough to derive the trigger.
- **Fix:** add a sorghum row to `REPLANT_TRIGGERS`
  (`thresholdPlantsPerAcre: 35_700`, `targetPlantsPerAcre: 59_500`,
  `deadlineDay: 170` — the published final planting day), and generalise the
  `effectiveTargetPopulation` fallback in `registry-work-order-planting.ts` to
  `seedPopulationForCrop(crop).finalStandSeedsPerAcre` for any crop with a published
  band.
- **Paired regressions:**
  - **Negative:** plant sorghum with default args into a crusting seedbed producing
    >40 % loss; assert `stand.targetPlantsPerAcre = 59_500`, `get_replant_advice` returns
    `cropId:'sorghum'`, `replantRecommended:true`, and a `crop:replant` alert with
    `enablingTool:'get_replant_advice'`.
  - **Positive:** plant at 70,000 seeds/ac in a normal seedbed; assert emerged population
    ≥ threshold and no replant alert.

### F-04 — Medium — Sorghum has no pest/disease profile, so disease pressure is always zero

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/pests.ts#PEST_PROFILES` (`:339`),
  `profileForCropState` (`:517`), `src/farmbench/engine/crop-zones.ts#cropWeatherStress`
  (`~2070`), `src/farmbench/engine/crop-completion-harvest.ts` disease branch
  (`:1260–1285`).
- **Observed:** no `PEST_PROFILES` row lists `sorghum`, so `profileForCropState('sorghum')`
  returns `undefined`. `cropWeatherStress` then sets `infectionPressure = 0` regardless of
  leaf wetness, and the harvest disease branch (corn/corn_early/soybean, potato,
  dry_bean/sunflower) never covers sorghum. The generic `fieldPestQuality` hash pressure
  still nudges daily quality, but there is no weather/inoculum-driven disease state, no
  disease grade, no `pestSettledValueFactor` and no scouting/treatment threshold profile.
  Skipping scouting under high leaf wetness has no sorghum consequence.
- **Fix:** add a non-provisional sorghum disease profile to `PEST_PROFILES` (e.g.
  `sorghum_rust`/`sorghum_aphid`, `cropIds:['sorghum']`, leaf-wetness threshold,
  susceptible stages) and generalise the harvest disease branch to any
  `profileForCropState` disease profile rather than a hardcoded crop list.
- **Paired regressions:**
  - **Negative:** high leaf-wetness stretch with no scouting on sorghum; assert
    `profileForCropState('sorghum')` returns a disease profile, `infectionPressure` rises,
    and harvest grades `US No. 2` or worse with `pestValueFactor < 1`.
  - **Positive:** timely `spray_field` (fungicide/insecticide guild) inside the window;
    assert pressure is suppressed and the lot keeps `US No. 1`.

### F-05 — Low — `severeMoisturePct` is a dead input in `settledLotPriceCents`

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`
  (`:612`, `:670`); no caller passes it (`rg` shows the field only in this file).
- **Observed:** the severe-moisture → `sample` rule reads `input.severeMoisturePct`, but
  `lotQualityPricingInputs` and the outlet call sites never populate it. The live
  severe-moisture refusal is the separate `elevatorMoistureDisposition` gate using
  `elevator_severe_moisture_pct` (18 % for sorghum) at `sell_spot` (`:520`) and the grain
  lot sale gate. This is defence-in-depth only; the gate itself works.
- **Fix:** wire `severeMoisturePct` from the handling profile through
  `lotQualityPricingInputs` and the outlet callers, or drop the field and rely on the
  documented gate.
- **Paired regressions:**
  - **Negative:** a 20 % moisture sorghum lot presented to a non-gated outlet; assert it
    prices `sample`/refused, not full price.
  - **Positive:** an 18 % lot under the 18 % gate remains out of the sample band.

### F-06 — Low — Sorghum test weight is clamped at 56, so `light test weight` is unreachable

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/crop-quality.ts#grainTestWeightBand` (`:2977–2983`).
- **Observed:** for `cropId === 'sorghum'` the function always returns
  `testWeightLbPerBu: published.max` (56) and `minTestWeightLbPerBu: published.min` (56),
  independent of `cumulativeQuality`. `harvestGradeForCrop` can therefore never return
  `light test weight`; a poor stand loses yield via `cumulativeQuality` but has no
  test-weight grade path. The clamp is documented as deliberate, so this is a
  coverage/expectation gap.
- **Fix:** either allow a bounded quality-driven test-weight band within the published
  56 lb/bu range (floor ~52–53 for poor stands), or document the deliberate clamp in the
  crop guide so agents do not expect a test-weight downgrade.
- **Paired regressions:**
  - **Negative:** low-`cumulativeQuality` sorghum at 14 %; assert the grade path is
    deterministic (bounded downgrade if fixed, or documented `US No. 1` clamp).
  - **Positive:** healthy stand at 14 % keeps `US No. 1` with test weight 56.

### F-07 — Low — `frostEscapeProjectionFor` still uses a fixed 12 GDD/day rate and fixed frost day

- **Evidence class:** source-verified + source-derived.
- **Where:** `src/farmbench/engine/phenology.ts#frostEscapeProjectionFor` (`:131`),
  `CALIBRATED_DAILY_GDD` (`:15`), `src/farmbench/engine/crop-zones.ts#DEFAULT_FROST_DAY`
  (`:195`), caller `tools/registry/observability.ts` (`:936`).
- **Observed:** the caller now converts `DEFAULT_FROST_DAY` (Jan day 290 → run day 231,
  Oct 17), so a Jul 5 planting reports `predictedMaturityDay 235`, `margin −4`,
  `frostRisk:true` — the prior "frost-safe" mislabel is fixed. However the projection
  still divides `gddTarget` by a fixed 12 GDD/day and uses a fixed Oct 17 frost day
  instead of the seeded frost tail; source-derived accrual for a Jun 30 (run day 122)
  planting on seed 2 is 1233 GDD (< 1235 maturity) while the projection reports margin
  +1 / `frostRisk:false`.
- **Fix:** feed the projection the seeded seasonal accrual (integrate
  `gddForDay(baseTempC, tMinC, tMaxC, upperTempC)` over `dailyWeather` from
  `plantingDay` to the frost tail) and derive the frost day from the run's own weather
  rather than a constant.
- **Paired regressions:**
  - **Negative:** plant sorghum Jun 30 on seed 2 and call `get_field_status`; assert
    `frostRisk:true`/margin < 0 when actual accrual is below the 1235 gate.
  - **Positive:** plant May 25; assert `frostRisk:false` and positive margin.

### F-08 — Low — Sorghum's catalog harvest window is advisory only

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/harvest-gates.ts#harvestWindowBlock` (`:59`) and
  `src/farmbench/tools/work-order-planning.ts#outsideCatalogWindowWarning` (`:274`).
- **Observed:** `harvestWindowBlock` enforces a dated window only for `dry_bean`,
  `sugar_beet` and `year_offset >= 1` crops; sorghum Sep 15–Oct 31 is advisory via
  `outsideCatalogWindowWarning`. A mature stand may therefore be cut early (before Sep
  15) or held past Oct 31 (subject to frost/shatter). This matches the documented
  warning-only policy but means the prompt's harvest-window door is a warning, not a
  gate.
- **Fix:** either enforce `OUTSIDE_HARVEST_WINDOW` for sorghum's catalog window or keep
  the warning and state explicitly in the crop guide that the window is advisory.
- **Paired regressions:**
  - **Negative:** attempt `harvest_field` on mature sorghum before Sep 15; assert either
    `OUTSIDE_HARVEST_WINDOW` or an explicit warning in the response.
  - **Positive:** harvest inside Sep 15–Oct 31; assert no warning/block.

## Resolved since prior audit

Prior `prompt_results/consequences/crops/sorghum/` (dated 2026-12-28) and the prior
entity-readiness report were treated as historical leads only. Status against the
current tree:

| Prior id | Prior finding | Status now |
|---|---|---|
| Prior F-01 (consequence) | Sorghum elevator drying fee/shrink `null` | **Still open** — re-filed as F-02 |
| Prior F-02 (consequence) | Sorghum absent from `REPLANT_TRIGGERS` | **Still open** — re-filed as F-03 |
| Prior F-03 (consequence) | `frostEscapeProjectionFor` labelled Jul 5 planting frost-safe (margin +55) | **Resolved for Jul 5** — caller converts `DEFAULT_FROST_DAY` to run day 231; margin now −4 / `frostRisk:true`. Residual fixed-rate approximation remains as F-07 |
| Prior F-04 (consequence) | Sorghum has no `PEST_PROFILES` row | **Still open** and stronger — `infectionPressure` is now always 0 for sorghum; re-filed as F-04 |
| Prior F-05 (consequence) | Sorghum test-weight clamp at 56 | **Still open** — re-filed as F-06 |
| Prior F-06 (consequence) | `severeMoisturePct` dead input | **Still open** — re-filed as F-05 |
| Prior entity-readiness F-01 | `weather.ts#weatherYearFor` declaration-only | **Still open** — declaration at `weather.ts:1782`, no production caller in `src/` |
| Prior entity-readiness F-02 | `phenology.ts#advanceStandDayWithClimate` declaration-only | **Still open** — declaration at `phenology.ts:1263`; no production caller outside tests |

New in this pass: **F-01** (zoned default path never consumes the Ky drought curve and
skips calibrated planting pricing) — not present in the prior audit.

## Takeaway

The whole-field drought-hedge core (`WATER_STRESS_KY.sorghum.overall = 0.65` vs corn 1.3,
wired through `waterStressCropIdFor` → `waterStressStageFor` → `etDeficitYieldFactor` →
`etWaterQualityFactor`) is implemented and strictly shallower than corn at equal ET
deficit. The consequence loop is **partially functional**: the default zoned path does not
consume that curve (F-01); the elevator per-point moisture dock (F-02), sorghum replant
recovery (F-03) and sorghum disease pressure (F-04) are incomplete; and the remaining
low-severity gaps (F-05–F-08) are documented.
