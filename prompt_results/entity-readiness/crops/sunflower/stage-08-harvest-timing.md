# Stage 8 — Harvest timing: right, too early, too late

## Verdict: Partially functional (source-verified)

Moisture estimation, drydown, moisture-coupled loss, shatter, lodging, bird
damage and the 28–32 lb/bu test-weight basis are all live and consumed at
settlement. The catalog Oct 1–Nov 10 window is published but **not enforced**
for a year-0 crop (F-05); maturity and days-delayed provide the effective
brakes. The 15% severe-moisture gate is enforced only on the `sell_spot`
elevator path, not on lb lots at all sale outlets (F-02).

## Evidence matrix

| Gate | Public surface | Handler / engine mutation | Night/tick caller | Persisted truth | Observation / alert | Settlement / scoring | Source symbol | Class |
|---|---|---|---|---|---|---|---|---|
| Harvest window | `get_field_status`, `harvest_field` | `harvestWindowBlock` — Oct 1–Nov 10 catalog; year-0 not blocked | order creation | `harvestWindowRunDays` | window published | — | `tools/harvest-gates.ts#harvestWindowBlock` | source-verified |
| Harvest moisture | `get_field_status` explain | `estimateFieldHarvestMoisturePct` / `estimateCalibratedHarvestMoisturePct` | harvest completion | `lot.moisturePct` | `explain.qualitySplit` | grade/dockage | `engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct` | source-verified |
| Drydown forecast | lot storage readout | `moistureSettlementPreview` → `drydownMoisture` | — | `projectedMoisturePct` | `moistureDiscountCents`, `projectedMoisturePct` | preview only; cash via shrink | `engine/harvest.ts#moistureSettlementPreview` | source-verified |
| Moisture-coupled loss | harvest | `moistureCoupledHarvestLossPct` | harvest completion | `harvestedYieldPerAcre` / `shatterLossPct` | `explain` limiter | quantity | `engine/harvest-moisture.ts#moistureCoupledHarvestLossPct` | source-verified |
| Moisture discount preview | `get_field_status` | `moistureDiscountCents` | — | — | `moistureDiscountCents` | advisory; cash via elevator shrink | `engine/harvest.ts#moistureDiscountCents` | source-verified |
| Shatter / late loss | harvest | `shatterLossFactor` (calibrated shatter for oilseed) | harvest completion | `harvestedYieldPerAcre` | `shatterLossPct` | quantity | `engine/timing-curves.ts#shatterLossFactor` | source-verified |
| Lodging | harvest | `lodgingStressFactor` → `lodgingPct` rotor loss; `lodgingLossFactor` advisory | `applyHarvestCompletion` | `lodgingPct` computation | `explain` | quantity | `engine/yield.ts#lodgingStressFactor`, `engine/timing-curves.ts#lodgingLossFactor` | source-verified |
| Bird / exposure | harvest | `birdDamagePctForExposure` (sunflower-specific) | harvest completion | `lot.birdDamagePct` | `explain` | `exposureQuantityFactor`, `US No. 2` at ≥20% | `engine/wildlife.ts#birdDamagePctForExposure` | source-verified |
| Test-weight basis | harvest | `grainTestWeightBand('sunflower')` 28–32; `oilseedLbPerBu` 30 | harvest completion | `lot.testWeight` | `qualitySplit` | grade band | `engine/crop-quality.ts#grainTestWeightBand` | source-verified |
| 15% severe gate | `sell_spot` | `elevatorMoistureDisposition` reject for oilseed | sale | lot moisture | `ELEVATOR_REJECTED` enabling dry_batch | refusal | `tools/registry/markets-tool-sell-spot.ts` | source-verified |

## End-to-end trace

- **Exposed.** `harvest_field` builds the harvest work order from a mature
  stand; `get_field_status` publishes `harvestWindowRunDays` (from the catalog
  Oct 1–Nov 10), the `explain` block with `qualitySplit` (settled harvest
  moisture, test weight, harvest-loss share) and the lot-level
  `projectedMoisturePct` / `moistureDiscountCents` preview.
- **Executed.** `applyHarvestCompletion` calls `estimateHarvestMoisture`
  (which uses `estimateCalibratedHarvestMoisturePct` → the base
  `estimateFieldHarvestMoisturePct`), computes `daysDelayed` from maturity,
  then `moistureCoupledHarvestLossPct` (0.4 points per point above safe,
  0.5 per point below dry-shatter, 0.3 per delayed day) and the oilseed
  shatter factor, adds bird-damage exposure and the lodging rotor loss, and
  multiplies into `harvestedYieldPerAcre`.
- **Lot truth.** `harvestToInventory` persists `moisturePct`, `testWeight`,
  `grade`, `birdDamagePct` and `valueCentsPerUnit`. The catalog test weight
  band is 28–32 lb/bu (midpoint 30), used only for genuine bushel math; the
  lot stays in `lb`.
- **Window check.** `harvestWindowBlock` returns null for `year_offset: 0`
  crops that are not dry_bean/sugar_beet, and sunflower is `year_offset: 0`.
  So the Oct 1–Nov 10 window is informational; early harvest is blocked by
  the maturity gate, and late harvest is priced only by `daysDelayed`
  (shatter, bird exposure, frost risk). There is no `OUTSIDE_HARVEST_WINDOW`
  refusal for sunflower.
- **Severe gate.** `sell_spot` checks `elevatorMoistureDisposition` with the
  oilseed test weight (`quantityBu = quantity / 30`) and refuses a >15% lot
  with `ELEVATOR_REJECTED`, `enablingTool: manage_storage`, `action:
  dry_batch`. Direct/specialty outlets rely on `assertLotSaleable`, which
  skips non-`bu` lots (F-02).

## Findings (this stage)

- F-05 (Medium): Oct 1–Nov 10 harvest window not enforced for sunflower.
- F-02 (High): 15% severe-moisture gate skipped on lb sunflower lots at
  direct/specialty/`settle_elevator` outlets.

## Stage conclusion

The moisture, drydown, shatter, bird/lodging and test-weight model is complete
and in pounds. The date window is advisory, and the severe-moisture gate does
not cover every outlet.

