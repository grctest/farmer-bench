# Verification

Re-derived on 2026-12-28 against the current `src/` and `lat.md/` tree with fixed-seed probes. No live model provider was called.

## 1. Source anchor verification

| Anchor | File | Symbol present | Used by live path | Evidence |
|---|---|---|---|---|
| `src/farmbench/engine/soil.ts#nitrateLeachingKgHa` | yes | yes | `updateSoilWithFlux` | source-verified |
| `src/farmbench/engine/soil.ts#dailyNitrogenMineralizationKgHa` | yes | yes | `updateSoilWithFlux` | source-verified |
| `src/farmbench/engine/soil.ts#dailyDenitrificationLossKgHa` | yes | yes | `updateSoilWithFlux` | source-verified |
| `src/farmbench/engine/soil.ts#nutrientMassBalance` | yes | yes | `assertNutrientMassBalance` | source-verified |
| `src/farmbench/engine/soil.ts#updateSoilWithFlux` | yes | yes | `settleFieldWeatherAndSoil` | source-verified |
| `src/farmbench/engine/soil.ts#SOIL_NITROGEN_BASELINES` | yes | yes | `createSoil` | source-verified |
| `src/farmbench/engine/fertilizer.ts#nitrogenRetentionForApplication` | yes | yes | `nitrogenRetentionEfficacyForOrder` | source-verified |
| `src/farmbench/engine/nutrient-timing.ts#wetSpringRetention` | yes | yes | `fallNitrogenAssessment` → `fallNitrogenOrderCheck` | source-verified |
| `src/farmbench/engine/tile-drainage.ts#dailyTileDrainageMm` | yes | yes | `tileDrainageForSoilWater` | source-verified |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | observation loop | source-verified |

## 2. Runtime probes

All probes ran in-process with `bun`, seed `1` unless stated, using `createRun`, `createSession` and `invokeTool` from
`src/farmbench/engine/facade.ts` and `src/farmbench/runner/dispatcher.ts`.

### P1 — Orientation (seed 1, day 1)

- `createRun({seed:'1'})` field `F-001`: 40 ac, loam, `waterMm=140`, `fieldCapacityMm=200`, `wiltingPointMm=80`, `saturation=0.40`, `organicMatterPct=4.2`, `nitrogenKgHa=95`, `nitrateNitrogenKgHa=55`, `ammoniumNitrogenKgHa=40`, `temperatureC=10`.
- `get_field_status`: `soil.nitrogenKgHa=95`, `waterFilledPoreSpace=0.35`; no nitrate, ammonium, saturationBand or soil-test status in the row.
- `get_nitrogen_balance`: `soilNitrateKgHa=55`, `waterFilledPoreSpace=0.35`, `mineralizationKgHaToday=4.688`, `denitrificationKgHaToday=0`, `leachingKgHa=0`, `anaerobicGateOpen=false`.
- `get_observation`: field record carries `soilNitrateKgHa=55`, `soilAmmoniumKgHa=40`, `activeOrganicNKgHa=3750`, `waterFilledPoreSpace=0.35`, `saturationBand="field capacity"`, `nitrogenProcessFlux={mineralizationKgHa:4.688, denitrificationKgHa:0, leachingKgHa:0}`.

### P2 — 64-day dispatcher advance (seed 1, `advance_one_day`)

- Mineralisation accumulates 3.3–6.3 kg/ha/day (`mineralizedKgHa` reached 301.05 by day 64).
- Nitrate stayed at 55.00 (mineralisation adds to ammonium, not nitrate).
- By day 64 the field soil water reached `waterMm = 200` (field capacity); season `leachedKgHa = 1.20`, `denitrifiedKgHa = 0`, `events = 256`.
- `get_nitrogen_balance` at that point reports `leachingKgHa = 8.07` (computed from the last 24 hours' rain), vs the season ledger actual of 1.20 kg/ha.

### P3 — Full-year soil budget with per-field weather

Mirrors `settleFieldWeatherAndSoil` (`weatherForRunDay` with the loaded climate catalog → `weatherForField` → `updateSoilWithFlux` on 4 × 6-hour ticks/day). The catalog regime for year 0 is neutral for seeds 1/3/5, drought for seeds 2/10 and heat for seed 7.

| Seed | Regime | Field rain mm | Max daily rain mm | Max WFPS | Wet ticks | Min kg/ha | Den kg/ha | Leach kg/ha | Tile leach kg/ha |
|---|---|---|---|---|---|---|---|---|---|
| 1 | neutral | 967 | 56.1 | 0.511 | 3 | 691 | 0 | 2.1 | 3.9 (4.4 mm tile) |
| 2 | drought | 185 | 19.3 | 0.351 | 0 | 35 | 0 | 0 | 0 |
| 3 | neutral | 1226 | 121.4 | 0.545 | 6 | 985 | 0.07 | 8.8 | 11.3 (16.6 mm tile) |
| 5 | neutral | 942 | 52.4 | 0.407 | 0 | 393 | 0 | 0 | 0 |
| 7 | heat | 444 | 33.0 | 0.357 | 0 | 67 | 0 | 0 | 0 |
| 10 | drought | 198 | 19.1 | 0.351 | 0 | 32 | 0 | 0 | 0 |

A separate earlier probe that omitted the climate catalog produced different rain totals; the table above is the catalog-correct run.

### P4 — Fertiliser application, settle, and read-back (seed 1, day 100)

- `buy_machine {equipmentId:'lime_capable_spreader', used:true}` → `OK` (machine `M-1`, 1,260,000 c).
- Without `configure_machine`: `fertilise_field` → `QUEUED` with `machineId:null`, `operatorId:null`, `pausedReason:"phase_capacity"`; `activate_work_order` → `OK {alreadyScheduled:true}` (no binding).
- With `configure_machine {machineId:'row_crop_tractor_150', attachmentId:'M-1', operation:'fertilize'}`: `fertilise_field` → `OK` active, completes in 2 phases.
- After completion: `field.soil` N 95 → 98.89 (mineralisation only), nitrate 55 → 55; `field.zoneSoils` nitrate 55 → 130.097 in both `Z-01` and `Z-02`; inventory 100,000 → 99,800 lb; `get_fertilizer_applications` records `quantityLb:4000`.
- `get_field_status`/`get_nitrogen_balance` continue to report field-level nitrate 55 after the pass.

### P5 — Wet-spring retention is caller-asserted (seed 1, day 280, soil temp 5 °C)

- `fertilise_field {nitrogenForm:'urea', springPrecipMm:0}` → `effectData.nitrogenRetentionFactor=0.875`; top-level `warnings` contains only the split-N warning; `fallNitrogen.warnings` contains `wet_spring_loss:...`.
- `fertilise_field {nitrogenForm:'urea', springPrecipMm:300}` → `effectData.nitrogenRetentionFactor=0.625`; same warning placement.
- No production caller uses `wetSpringRetentionFromHistory`; the field's own rain history is never consulted.

### P6 — Tile install and drainage readout (seed 1, day 100)

- `install_tile {fieldId:'F-001'}` → `OK`, cost 3,800,000 c, derived waterwayFraction 0.075, wetSpotFraction 0.12.
- `get_drainage_risk` → `tileInstalled:true`, `effectiveDrainageMmPerDay:12`, `blowoutProbability:0.018`, `enablingTool:'manage_water_ops'`.

## 3. Remediation status versus the matching audit

Resolved in the current tree:

- `assertNutrientMassBalance` is now called inside `updateSoilWithFlux` (`src/farmbench/engine/soil.ts`).
- `nitrateLeachingKgHa` is published and the field observation publishes non-nitrate pools and leaching.
- `settleFieldWeatherAndSoil` passes `hours: 6`; the N process rates are scaled by `hoursScale`; tile drainage passes hours. The prior note that "daily N rates run on every quarter-day tick" is stale.

Still open (see [findings-and-fixes.md](findings-and-fixes.md)):

- All previously open findings were re-mediated on 2026-12-30; see §4 below.

## 4. Targeted remediation verification (2026-12-30)

All commands run from `/workspace/farmer-bench`; only the single most targeted file/probe per changed behavior was run.

| Command | Result |
|---|---|
| `bun test tests/unit/engine/wet-soil-nitrogen-loss-farmer.test.ts` | **5 pass / 0 fail** (drainage saturation, denitrification reachability at field capacity, `applyNutrients` conservation, spring wet-spring retention + warning, field-status mineral-N + nitrogen account) |
| `bun test tests/unit/engine/soil.test.ts` | **16 pass / 0 fail** (soil model + mass balance unchanged) |
| `bun test tests/unit/reachable-thresholds.test.ts -t "dynamic wetness"` | **1 pass / 0 fail** (dry clay stays below onset; net wetness still fires) |
| `bun test tests/unit/engine/nutrient-split-timing.test.ts` | **18 pass / 1 fail** (the single failure `expired product is blocked unless overridden` exercises `isFertilizerProductExpired` and is pre-existing/unrelated) |
| `bun /tmp/probe_verify_w2.ts` (fertiliser booking probe) | `QUEUED` with `noCapableEquipment: true`, `enablingTool: 'buy_machine'`, `ignoredArgs: { springPrecipMm: 0 }`, `fallNitrogen.retentionFactor: 0.95952` |
| `bun /tmp/probe_verify_w4.ts` (zoned fertiliser commit probe) | `field.soil.nitrateNitrogenKgHa` 55 → 130.097; inventory consumed 4,000 lb for 40 ac × 100 lb |
| `bun /tmp/probe_verify_w1.ts` (orientation + leaching curve probe) | `get_field_status.soil` includes nitrate/ammonium/activeOrganic/saturationBand; `nitrateLeachingKgHa` 0.995 @ 0.5 mm, 99.995 @ 500 mm; spring observed rain 505.2 mm |
| `bunx biome check` (touched files) | formatting fixed; remaining warnings are pre-existing lint notes |

