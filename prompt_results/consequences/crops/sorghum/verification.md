# Verification — sorghum

## Method and non-re-probe statement

- Re-derived on 2026-12-29 from the current source tree.
- **No runtime probe was executed.** No fixed-seed public-dispatcher call, no test, no lint,
  typecheck, `lat check`, full check chain or live provider was run. Operator authorization
  for a minimal probe was not granted.
- Evidence classes: `source-verified` (read code), `source-derived` (arithmetic evaluated
  against pure source functions), `committed-artifact` (JSON catalog), `historical` (prior
  `prompt_results/`). There are no `runtime-probed` claims.
- Run identity recorded but not observed: seed `1` (repeats `2`, `3`), ruleset `standard`,
  observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty
  `standard`, stance `pragmatist`, horizon `365` days (730 for year-boundary),
  `realism_v1` for hot/dry and frost-tail seams.

## Source symbol anchors (current tree)

| Anchor | Present | Notes |
|---|---|---|
| `catalog/data/crops/sorghum.json` | yes | GDD 10/38/1300, plant May 15–Jul 5 (opt May 25–Jun 20), harvest Sep 15–Oct 31, 110 bu/ac, 450 ¢/bu, 70,000 seeds/ac, stand 0.85, N 100 lb/ac, flags `stubble_crop`/`storage_sensitive` |
| `catalog/data/grain-handling.json` (`crop_id: sorghum`, `:116`) | yes | harvest moisture 20–26 %, safe 13–13.5 %, test weight 56, gate 14 %, severe 18 %; **fee and shrink `null`** |
| `catalog/crops.ts#STORAGE_SENSITIVE_CROP_IDS` (`:256`) | yes | includes `sorghum`; catalog flag mirror check at `:135` |
| `catalog/schemas.ts#CROP_IDS` (`:50`) | yes | includes `sorghum` |
| `catalog/seed-populations.ts#seedPopulationForCrop` (`:229`) | yes | sorghum band 40k–150k seeds/ac; row at `:148` |
| `engine/drying.ts#grainHandlingCropIdFor` (`:429`) | yes | returns `'sorghum'`; only `corn_early → corn` aliases |
| `engine/yield.ts#WATER_STRESS_KY` (`:199`) | yes | `sorghum: { overall: 0.65 }`; corn `{overall: 1.3, V6_V12: 0.4, VT_R1: 1.5, R2_R5: 0.8}` |
| `engine/yield.ts#waterStressCropIdFor` (`:229`) | yes | maps `sorghum → sorghum` |
| `engine/yield.ts#waterStressStageFor` (`:257`) | yes | every sorghum stage → `'overall'` |
| `engine/yield.ts#etDeficitYieldFactor` (`:319`) | yes | `1 − Ky(1 − ETa/ETm)`, floored 0 |
| `engine/yield.ts#waterStressFactor` (`:96`) | yes | legacy advisory, no production caller |
| `engine/agronomy.ts#etWaterQualityFactor` (`:189`) | yes | live in whole-field path (`:1979`) |
| `engine/agronomy.ts#waterStressKyDiagnostics` (`:212`) | yes | advisory readout |
| `engine/agronomy.ts#qualityForZone` (`:2205`) | yes | **no Ky ET-deficit channel**; only waterlogging at ~`:2340` |
| `engine/timing-curves.ts#REPLANT_TRIGGERS` (`:484`) | yes | **no sorghum row** |
| `engine/timing-curves.ts#CALIBRATED_PLANTING_WINDOWS` (`:309`) | yes | sorghum optimal Jan 145–171, late tier 172+ @0.006/day, gate 12 °C |
| `engine/timing-curves.ts#frostKillFactor` (`:251`) | yes | hardiness +2 °C, slope 2.2 |
| `engine/weather.ts#FROST_CROP_HARDINESS_C` (`:44`) | yes | `sorghum: 2` (`:67`) |
| `engine/timing-curves.ts#FLOWERING_HEAT_RULES` (`:613`) | yes | sorghum threshold 38, loss 2–4 %/day, kill 42, stage flowering |
| `engine/phenology.ts#frostEscapeProjectionFor` (`:131`) | yes | fixed `CALIBRATED_DAILY_GDD = 12` |
| `engine/phenology.ts#gddForDay` (`:512`), `#stageForStandGdd` (`:654`) | yes | used for source-derived arithmetic |
| `engine/pests.ts#PEST_PROFILES` (`:339`) | yes | **no sorghum row** |
| `engine/crop-zones.ts#plantZone` (`:503`) | yes | legacy `plantingDateYieldFactor`; no final-planting void |
| `engine/crop-zones.ts#cropWeatherStress` (`:2000`) | yes | `infectionPressure = 0` when no disease profile |
| `engine/crop-completion-harvest.ts` disease branch (`:1260`) | yes | only corn/corn_early/soybean, potato, dry_bean/sunflower |
| `engine/crop-quality.ts#grainTestWeightBand` (`:2938`) | yes | sorghum clamp 56 at `:2977` |
| `engine/crop-quality.ts#grainGradeAfterStorageDays` (`:3022`) | yes | 1.5× effective days for `storage_sensitive` |
| `engine/market-sale-paths.ts#wetLotSettlementAdjustment` (`:495`) | yes | `hasRate` guard `:531` |
| `engine/market-sale-paths.ts#settledLotPriceCents` (`:645`) | yes | `severeMoisturePct` at `:670` (dead input) |
| `engine/storage-logistics.ts#binMixingSpoilageShare` (`:1380`), `#siloHeatingRisk` (`:1202`), `#advanceWetHoldingClocks` (`:959`) | yes | |
| `engine/scoring.ts#computeNav` (`:1141`), `#scoreFarmRun` (`:1408`) | yes | |
| `engine/state/invariants.ts#assertStateInvariants` (`:256`) | yes | called in `tick.ts#runTick` (`:83`) |
| `tools/registry.ts#TOOL_REGISTRY` (`:882`) | yes | plant/harvest/sell/store/donate/replant tools registered |

## Source-derived arithmetic (pure functions, no dispatcher)

Calendar used: run day 1 = March 1 (Jan-based day = run day + 59). Jul 5 = run day 127;
Oct 31 = run day 245; Nov 1 = run day 246; `DEFAULT_FROST_DAY` = Jan 290 = run day 231
(Oct 17). Evaluated `dailyWeather(seed, day)` + `gddForDay(10, tMin, tMax, 38)`:

| Seed | GDD Jul 5 → Oct 31 (day 245) | Maturity gate (0.95 × 1300) | Stage at Oct 31 | First night `tMin < 2 °C` |
|---|---|---|---|---|
| 1 | 1172.9 | 1235 | `grain_fill` (frac 0.902) | Nov 1 (day 246), −1.8 °C |
| 2 | 1162.8 | 1235 | `grain_fill` (frac 0.894) | Nov 1 (day 246), −2.1 °C |
| 3 | 1178.5 | 1235 | `grain_fill` (frac 0.907) | Nov 1 (day 246), −0.4 °C |

- `frostKillFactor(tMin, 2, false) = max(0, 1 − (2 − tMin)/2.2)`: at all three Nov 1
  minima this is 0, so the stand is killed. The July 5 stand cannot reach maturity before
  the frost tail in seeds 1–3.
- `calibratedPlantingYieldFactor('sorghum', 186)` = 1 − (186−172+1)×0.006 = **0.91**;
  `finalPlantingCoverage('sorghum', 186)` = **`void_uninsured`** → ×0.7, giving 0.637
  planting fitness on the whole-field path. The **zoned** path applies neither (F-01).
- `etDeficitYieldFactor('sorghum', r, 1, 'overall')` vs corn:
  - r = 0.9: sorghum 0.935, corn overall 0.870, corn VT_R1 0.850
  - r = 0.8: sorghum 0.870, corn overall 0.740, corn VT_R1 0.700
  - r = 0.7: sorghum 0.805, corn overall 0.610, corn VT_R1 0.550
  The explicit 0.65 entry is strictly shallower (less loss) than corn at every deficit —
  it is not an emergent fallback and is not harsher than corn.
- `frostEscapeProjectionFor({plantingDay: 127, gddTarget: 1300, frostDay: 231})` =
  `predictedMaturityDay 235`, `frostEscapeMarginDays −4`, `frostRisk true` (prior "safe"
  mislabel resolved). A near-margin case (Jun 30 = run day 122, seed 2) accrues 1233 GDD
  (< 1235) while the projection reports margin +1 / `frostRisk:false` (F-07).
- Wet-dock arithmetic: for a 20 % sorghum lot, `elevator_drying_gate_pct` 14 → 6 points;
  with null fee/shrink, `wetLotSettlementAdjustment` returns `unavailable`, 0 fee,
  0 shrink, full paid quantity (F-02). Above 18 % the `elevatorMoistureDisposition` gate
  rejects before pricing.

## Year-boundary / replay assertions (source-derived)

- Day 365 Night: `advanceFieldCrop` (`crop-completion.ts:1853`) does not clear an annual
  sorghum `cropStand`; the stand carries into year 2 and blocks planting
  (`FIELD_OCCUPIED`). Zone stands are handled by `advanceZoneTick` (`crop-zones.ts:708`)
  with the same persistence. No lot/revenue is minted.
- `field.weedSeedbank`, `compaction`/deep compaction, `fieldHistory`, `state.inventory`
  lot `moisturePct`/`grade`/`storageQuality`, `ledger`/`finance` all persist to day 365
  and 730; no reset branch was found.
- Completion settlement runs once on the `active`→`complete` transition; zone commits use
  idempotent commit bits (`scheduler/index.ts`). `settle_elevator` guards duplicates with
  `elevatorSettlementTicketId` / `ALREADY_SETTLED` (`logistics.ts:1538`, `:1737`).
- `computeNav` and `scoreFarmRun` read the same persisted cash/inventory/debt truth;
  `assertStateInvariants` is called per tick. (Not runtime-executed.)

## Historical-only prior findings

- Prior consequence report (2026-12-28) had no runtime probes. Its F-01, F-02, F-04, F-05
  and F-06 remain open (re-filed as F-02, F-03, F-04, F-06, F-05 respectively). Its F-03
  (July 5 frost projection) is resolved in outcome; a residual fixed-rate approximation
  remains as F-07.
- Prior entity-readiness report: `weatherYearFor` and `advanceStandDayWithClimate` still
  have no production caller outside tests (declarations at `weather.ts:1782`,
  `phenology.ts:1263`).
- New this pass: F-01 (default zoned path bypasses the explicit Ky curve and calibrated
  planting pricing).

## Unverified / out of scope

- No dispatcher run, so realised NAV, ledger postings, alert firing order, exact GDD
  accrual under `realism_v1` grid coupling and second-season termination are not
  runtime-confirmed.
- Neighbour/off-farm spread is bounded by `OFF_FARM_SPREAD_SCOPE`; not part of this crop's
  lot propagation.
- The raster grid/hail/spray spatial kernels were not exercised; only the zoned/whole-field
  scalar paths were read.
