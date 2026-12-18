# Verification — sorghum

## Evidence identity

Seed `1` (repeat `2`, `3`; `730` days for year-boundary), requested ruleset `standard` (source resolves
`realism_v1` on every run, `src/farmbench/engine/run-config.ts#resolveRunConfig`), opening scenario
canonical (`F-001`, 40 leased acres, two zones), observability `full`, requested livestock detail
`herd` (source default `individual`, `#resolveLivestockDetail`), perturbation `baseline`, difficulty
`standard`, stance `pragmatist`, horizon 365 days, `realism_v1` for hot/dry-site and frost-tail seams.
Runtime **not re-probed**: no tests, lint, typecheck, `lat check`, dispatcher probe or provider was run.

Evidence classes: **source-verified** (read in current source), **committed-artifact** (catalog JSON /
committed reference data), **runtime-probed** (none), **historical** (prior audits, leads only).

## Source-derived checks

1. **Catalog identity [committed-artifact].** `src/farmbench/catalog/data/crops/sorghum.json`:
   GDD 10/38/1300, no vernalization; plant May 15–Jul 5, optimum May 25–Jun 20; harvest Sep 15–Oct 31;
   110 bu/ac; 450¢/bu; 70,000 seeds/ac; 0.85 final stand; N reference 100 lb/ac; flags
   `stubble_crop`, `storage_sensitive`; `water_sensitivity_peak: boot`. `src/farmbench/catalog/schemas.ts#CROP_IDS`
   includes it.
2. **Storage sensitivity [source-verified].** `src/farmbench/catalog/crops.ts#STORAGE_SENSITIVE_CROP_IDS`
   includes `sorghum` and `#isStorageSensitiveCrop` is consumed by
   `src/farmbench/engine/market-system.ts` (1.5× grade aging) and `src/farmbench/engine/drying.ts#grainNightShrinkLoss`
   (1.25× spoilage).
3. **Own handling profile [source-verified + committed-artifact].**
   `src/farmbench/engine/drying.ts#grainHandlingCropIdFor('sorghum') === 'sorghum'`;
   `src/farmbench/catalog/data/grain-handling.json` has a sorghum profile: 56 lb/bu, ideal 13–14%,
   safe 13–13.5%, elevator gate 14%, severe 18%, short-term holding 24–36 h, propane 0.021 gal/bu/pt;
   **elevator shrink and per-point drying fee are null**.
4. **Test-weight identity [source-verified].** `src/farmbench/engine/crop-quality.ts#grainTestWeightBand`
   forces sorghum to the published 56 lb/bu band (`topGradeFloorForCrop` = min(58, 56)).
5. **Ky curve [source-verified].** `src/farmbench/engine/yield.ts#WATER_STRESS_KY`:
   `sorghum: { overall: 0.65 }`; corn `{ overall: 1.3, V6_V12: 0.4, VT_R1: 1.5, R2_R5: 0.8 }`.
   `#waterStressCropIdFor('sorghum') === 'sorghum'`, `#waterStressStageFor` returns `overall` for every
   sorghum stage, `#kyForCropStage` reads it, `#etDeficitYieldFactor` applies
   `max(0, 1 − Ky·(1 − ETa/ETm))`.
6. **Live Ky consumption [source-verified].** `src/farmbench/engine/agronomy.ts#etWaterQualityFactor`
   (line 1946 call) computes `min(legacyWaterQuality, KyFactor)` and feeds the stand's `waterQuality`
   in the daily quality product; `#waterStressKyDiagnostics` publishes the Ky readout.
7. **Heat [source-verified].** `src/farmbench/engine/timing-curves.ts#FLOWERING_HEAT_RULES.sorghum`:
   threshold 38 °C, 2–4%/hot day, kill at 42 °C, stage `flowering`;
   `src/farmbench/engine/phenology.ts#gddForDay` caps `tMax` at the 38 °C upper bound.
8. **Frost [source-verified].** `src/farmbench/engine/weather.ts#FROST_CROP_HARDINESS_C` has **no
   sorghum entry**, so `#frostHardinessForCrop` returns the 0 °C default and
   `#isFrostTenderCrop` is false. `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates`
   uses the default hardiness (tender slope 2.2 → factor 0 at −2.2 °C), while
   `src/farmbench/engine/water-rights.ts#frostPlantingGate` and `#frostHarvestGate` skip the crop.
9. **Planting pricing [source-verified].** `src/farmbench/engine/crop-completion.ts#applyPlantCompletion`:
   `plantingFitness = calibratedLateFactor × herbicideCarryover × unharvestedCarryover`, then the
   `void_uninsured` 0.7 factor after `FINAL_PLANTING_DAYS.sorghum = 170` (Jun 19).
   `CALIBRATED_PLANTING_WINDOWS.sorghum` late tier starts Jan 172 at 0.6%/day.
10. **Rotation [source-verified].** `sorghum` is in the `sorghum_small_grain` host group
    (`src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS`), consumed by
    `#rotationPathogenPressure` → `#refinedRotationQualityFactor`; soybean predecessor grants +2%.
11. **Harvest moisture and grade [source-verified].** `#estimateHarvestMoisture` uses the sorghum
    drydown band (0.4–0.6%/day midpoint), rewet 0.5%/mm; `#harvestGradeForCrop` grades against the
    14% ceiling and 56 lb/bu floor; `#moistureCoupledHarvestLossPct` adds wet/delay loss capped at 100.
12. **Wet holding and storage [source-verified].** `#withWetHoldingClockAtHarvest` stamps 24–36 h when
    above 13.5%; `#advanceWetHoldingClocks` grows hours each Night; `#siloHeatingRisk` and
    `#mycotoxinRiskIndex` price warm wet holding; Night shrink posts losses/inventory in
    `src/farmbench/engine/market-system.ts`.
13. **Persistence [source-verified].** No annual-stand clearing write exists; `#advanceFieldCrop`
    clears only expired perennial stands at day-365 Night. A stand left standing keeps `FIELD_OCCUPIED`
    for planting, and a healthy stand cannot be terminated
    (`src/farmbench/tools/registry-work-orders.ts#terminationAllowedForStand`).
14. **Unharvested carry-over [source-verified].** `#withPlantingHistoryQuality` has no caller; history
    rows come only from harvest/cover/flower paths with a yield. `UNHARVESTED_HISTORY_MARKERS` lists
    only pumpkin and dry bean. The documented successor haircut is therefore unreachable.
15. **Pest/disease coverage [source-verified].** No `PEST_PROFILES` entry lists sorghum;
    `#profileForCropState('sorghum', …)` is undefined; `src/farmbench/engine/crop-zones.ts` infection
    pressure is 0 without a disease profile; harvest disease branches exclude sorghum.
16. **Header coupling [committed-artifact].** `src/farmbench/catalog/data/equipment.json`:
    `corn_header_8row.crop_scope` includes sorghum; `grain_header_20ft` does not.

## Source-derived arithmetic

These are arithmetic on committed catalog values and published constants, not executed runs.

### Frost tail for a Jul 5 planting

- Jul 5 is run day 127 (crop year starts Mar 1); the published frost calendar day is Jan day 290
  (Oct 17) = run day 231 (`src/farmbench/engine/crop-zones.ts#DEFAULT_FROST_DAY`).
- `predictedMaturityDay = plantingDay + round(1300 / 12)` =
  `127 + round(108.33)` = `127 + 108` = **235** (`#CALIBRATED_DAILY_GDD = 12`,
  `src/farmbench/engine/phenology.ts#frostEscapeProjectionFor`).
- Margin = `231 − 235` = **−4 days** → `frostRisk: true` even before fall GDD falls below the
  year-round 12/day rate. A Jul 5 stand is projected to mature after the frost day, and the kill gate
  (0 °C hardiness) ends it at the first hard frost.

### Drought hedge: sorghum 0.65 versus corn 1.3

Yield fraction `= max(0, 1 − Ky·(1−r))`; value uses catalog ceilings 110 bu/ac × 450¢ = $495/ac
(sorghum) and 220 bu/ac × 460¢ = $1,012/ac (corn).

| ET ratio r | Sorghum (Ky 0.65) | Corn overall (1.3) | Corn flowering (1.5) | Corn V6–V12 (0.4) |
|---|---|---|---|---|
| 0.9 | 0.935 ($463) | 0.87 ($880) | 0.85 ($860) | 0.96 ($972) |
| 0.7 | 0.805 ($399) | 0.61 ($617) | 0.55 ($557) | 0.88 ($891) |
| 0.5 | 0.675 ($334) | 0.35 ($354) | 0.25 ($253) | 0.80 ($810) |
| 0.3 | 0.545 ($270) | 0.09 ($91) | 0.00 ($0) | 0.72 ($729) |
| 0.1 | 0.415 ($205) | 0.00 ($0) | 0.00 ($0) | 0.64 ($648) |

Crossover (solve the value equations): sorghum beats corn-overall only below r ≈ **0.48**, and beats
corn at flowering below r ≈ **0.57**; corn at V6–V12 always out-earns sorghum on these ceilings.
So the hedge is real but narrow, and it is stage-dependent: at the vegetative stage corn's 0.4 Ky is
*flatter* than sorghum's 0.65. A source-derived proof that the explicit curve is harsher than corn at
some stage is a material nuance: it is (vegetative only).

### Wet sorghum at the elevator

- 1,000 bu at 18% moisture, sorghum profile: no scale shrink (null rate) and flat 8¢/bu drying.
- Corn profile: 1.35%/point × 4 points = 5.4% shrink ≈ 54 bu, plus 4–8¢/point drying.
- Difference ≈ 5.4% of gross (≈ $243 per 1,000 bu at 450¢) that sorghum never pays as shrink; the
  12% `high moisture` grade haircut still applies to both.

## Authorized probe evidence

**None.** No operator authorization was present, so no fixed-seed dispatcher probe was recorded and
no probe digest was produced (`src/farmbench/engine/authorized-probe.ts#assertProbeAuthorized` would
refuse without one).

## Replay and year-boundary assertions (to run when authorized)

1. Replay seed 1 twice and assert identical `stateHash` chains; repeat seeds 2 and 3.
2. Hot dry site, same seed, `sorghum` versus `corn`: assert the sorghum yield fraction is at least corn's at flowering for the same ET ratio, and record whether the shared legacy water term masks it.
3. Jul 5 planting: assert the stand cannot reach `mature` before the seeded first frost and ends `failed` with `deathCause: 'frost'`.
4. Day 365 diff: no reset of `cropStand`, `weedSeedbank`, `fieldHistory`, lot moisture/grade, contracts, term loans or NAV.
5. Never-harvest then rollover: assert the field refuses planting (`FIELD_OCCUPIED`) and that the successor fitness factor is 1 today (expected 0.94 after F3/F4).
6. Wet harvest then bin: assert Night shrink posts exactly one losses/inventory entry per Night and the ticket net reconciles to cash.
7. 730-day run: assert no harness fault from a carried-over sorghum stand and a terminal outcome is produced.

## Explicit non-re-probed statements

- No dispatcher success is asserted; every reachability claim is a source trace.
- Economic figures are catalog inputs and source-derived arithmetic, not realized outcomes.
- Seeds 2/3, the 730-day run and `realism_v1` hot/dry/frost-tail probes were **not executed**.
- The prior sorghum audit is historical and was not used as current proof.
