# Verification — dry bean

Static, source-first verification on 2026-12-29 against the current `src/`,
catalog JSON and `lat.md/` tree. **No runtime probe, test, lint, typecheck,
`lat check`, full check or live provider was run** (prompt §1.5). Operator
authorization for a fixed-seed dispatcher probe was not supplied, so no
`runtime-probed` claim exists in this report.

## Non-re-probed statement

- Runtime behavior of every consequence chain is **not re-probed**.
- Seeds `2` and `3`, the 730-day run and `realism_v1` runs are **source-derived**
  only.
- No live provider was contacted.
- No test, lint, typecheck or `lat check` executed.

## Prompt anchor resolution (source-verified)

| Anchor | Present | Role in the dry-bean chain |
|---|---|---|
| `catalog/data/crops/dry_bean.json` | yes | catalog identity, 1,100 GDD (10/30 °C), May 15–Jun 20, optimum May 25–Jun 5, 2,000 lb/ac, 35 ¢/lb, `storage_sensitive` |
| `catalog/crops.ts#findCropDefinition`, `#SPECIALTY_CROP_IDS`, `#STORAGE_SENSITIVE_CROP_IDS` | yes | identity + storage-sensitive multiplier; `dry_bean` is in `STORAGE_SENSITIVE_CROP_IDS` |
| `catalog/schemas.ts#CROP_IDS` | yes | dry_bean is a catalog id |
| `catalog/seed-populations.ts#seedPopulationForCrop` | yes | dry_bean seed-population row |
| `engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS`, `#contaminationDowngrade` | yes | `food_grade_dry_bean` programme |
| `engine/timing-curves.ts#PLANTING_SLOPES`, `#soilTemperatureGate`, `#FINAL_PLANTING_DAYS`, `#CONTRACT_DISCOUNTED_CROPS`, `#CONTRACT_FALLBACK_FACTOR` | yes | slope curve (optimalDay 150), 10 °C gate, Jan-DOY 170 void, 0.8× fallback, `dry_bean` contract-gated |
| `engine/timing-curves.ts#REPLANT_TRIGGERS` | yes (no `dry_bean` — F5) | population replant |
| `engine/timing-curves.ts#CALIBRATED_PLANTING_WINDOWS` | yes (no `dry_bean` — F5) | calibrated tiers |
| `engine/timing-curves.ts#FLOWERING_HEAT_RULES` | yes (no `dry_bean` — F5) | flowering heat |
| `engine/crop-quality.ts#rotationPathogenPressure`, `#sclerotiniaTimingGrade`, `#dryBeanPodShatterLb`, `#DRY_BEAN_SHATTER_DEADLINE_DAY`, `#cropQualityRefusal`, `#dryBeanDockCentsPerLb` | yes | rotation, grade, shatter, refusal, dock |
| `engine/pests.ts#diseaseInfectionPressure`, `#sclerotiniaDiseasePressure` | yes | in-season pressure (F4 caveat) |
| `engine/agronomy.ts#pestPressureComponents` | yes | pest guild reading |
| `engine/yield.ts#WATER_STRESS_KY`, `#waterStressFactor` | yes | dry_bean pod-set Ky 1.15 |
| `engine/drying.ts#safeStorageMoisture`, `#DRY_BEAN_MAX_DRYING_AIR_TEMP_C` (35), `#maxDryingAirTempCForCrop`, `#cropHeatDamageShare`, `#planDryerBatch`, `#mycotoxinRiskIndex` | yes | 15% safe, 35 °C ceiling, heat share, batch, mycotoxin |
| `engine/storage-logistics.ts#clampDryBeanHeatRecovery`, `#advanceWetHoldingClocks`, `#binSpoilageLossBu`, `#binMixingSpoilageShare`, `#siloHeatingRisk` | yes | residual dock, wet clock, shrink, mixing, heating |
| `engine/harvest.ts#harvestToInventory`, `#drydownMoisture`, `#moistureDiscountCents` | yes | lot creation (lb), drydown, moisture discount |
| `engine/market-sale-paths.ts#settledLotPriceCents`, `#GRADE_DISCOUNTS` | yes | shared outlet price + refusal; `sample` 0.15, `heat_damaged` 0.30, `high moisture` 0.12 |
| `engine/elevator.ts#buildSettlementTicket` | yes | settlement ticket |
| `tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#exportToolSchemas`, `#availableToolsForState` | yes | dispatch surface |
| `runner/tool-validation.ts#validateToolArgs`, `runner/dispatcher.ts#invokeTool` | yes | boundary |
| `engine/tick.ts#runTick`, `engine/observe.ts#buildObservation`, `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `engine/state/invariants.ts#assertStateInvariants` | yes | tick, observation, posting, NAV, invariants |

Every prompt-cited `src/...ts#symbol` resolved to a declaration in the current
tree; the three tables noted as missing a `dry_bean` key are real gaps, not
missing symbols (F5).

## Source-derived arithmetic checks

- **Calendar.** March-based crop year. May 15 = day 76, Jun 20 = day 112,
  May 25 = day 86, Jun 5 = day 97, Sep 20 = day 204, **Oct 20 = day 234**
  (`runDayFromCalendarDate`).
- **Shatter deadline.** `DRY_BEAN_SHATTER_DEADLINE_DAY = 234` matches Oct 20.
  `dryBeanPodShatterLb` = `min(400, 12 × daysPast)` — flat per field (F8).
- **Drying ceiling.** `DRY_BEAN_MAX_DRYING_AIR_TEMP_C = 35`;
  `maxDryingAirTempCForCrop('dry_bean')` = 35; `cropHeatDamageShare` returns 0
  at ≤ 35 °C; at 60 °C, 22% moisture, 1 h: heat = 0.625, wetness = 1.2 →
  share = 0.625 × 1.2 × 1 × 0.05 = 0.0375.
- **Dock ladder.** `dryBeanDockCentsPerLb`: moisture >22 → 6; >18 → 3; >16 → 1;
  splits term `min(8, round(splits×2))`; FM term `min(8, round(fm×2))`. At 22%
  the refusal (`>22` is `>`, not `>=`) still fires only at strictly greater.
- **Refusal thresholds.** `DRY_BEAN_REFUSAL_SPLITS_PCT = 10`,
  `DRY_BEAN_REFUSAL_FM_PCT = 6`, severe moisture 22% — all compared with `>`.
- **Shatter arithmetic vs the harvest gate.** Day 235 is the first day where
  `dryBeanPodShatterLb > 0`; day 235 is also the first day `harvestWindowBlock`
  returns `OUTSIDE_HARVEST_WINDOW` → a direct harvest cannot reach the shatter
  curve (F3).
- **Harvest unit.** `dry_bean.json#yield_ceiling.unit = "lb/ac"` →
  `stand.yieldUnit = 'lb'`; `dry_bean` `grain-handling` profile
  `handling_class = "grain"`, `test_weight_lb_per_bu = {min:60,max:60}`. The
  `isOilseedWeightLot` bridge requires `handling_class === "oilseed"` → `lb`
  dry-bean lots fail `store_grain` (`NON_GRAIN_STORAGE_PROFILE`) and
  `dry_batch` (`NON_GRAIN_LOT`) (F1).

## Year-boundary assertions (source-derived)

- Day 365 night: `crop-completion.ts` writes a no-yield field-history row for a
  standing `dry_bean` stand → `UNHARVESTED_HISTORY_MARKERS.dry_bean =
  'unharvested_dry_bean'`. `carryOverFieldMarkers` surfaces it next year.
- `unharvestedCarryoverFitnessFactor` = 1 − 0.06 × markers, floor 0.82, applied
  via `unharvestedCarryoverFactor` at the next planting.
- `rotationPathogenPressure` for a year-2 dry bean computes from the persisted
  `fieldHistory` over `ROTATION_INTERVAL_YEARS.dry_bean = 3` and the
  `sclerotinia` host group; no silent reset.
- Lot-level `moisturePct`, `wetHoldingHours`, `wetHoldingLimitHours`,
  `heatDamageShare`, `grade`, and ledger receivables survive snapshot/load.

## No probe evidence

- No fixed-seed dispatcher probe was executed; no call hashes are recorded.
- Any future probe should record exact calls and hashes per prompt §1.5.
