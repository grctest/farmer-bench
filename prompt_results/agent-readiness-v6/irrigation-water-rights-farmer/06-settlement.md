# Stage 6 — Settlement

> **Audit snapshot (2026-12-29).** This document preserves the original audit evidence.
> Remediation status for IRR-01..IRR-11 is in [findings-and-fixes.md](findings-and-fixes.md)
> (§ Implementation status) and [verification.md](verification.md).

**Scope:** trace irrigation completion into soil water, ET/Ky yield, waterlogging/drainage,
nutrient uptake, pumping-energy ledger entries, right/well NAV and the eventual graded lot;
compare sale outlets for identical moisture/quality/lien/delivery gates; verify saved water cannot
be counted twice through VRI and stage weighting.

**Frame:** seed not executed (static audit; no dispatcher probe); ruleset `realism_v1`;
difficulty `standard`; opening = default `buildStartingState` (40-ac `home_place_40` lease,
field `F-001` with two opening strip zones + `gridRef`); horizon 365 days.

## Evidence matrix

| Capability | Public tool/action & schema | Registration & availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state + invariants | Observation / alert | Ledger / NAV | Exact symbols | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Irrigation → soil water | (completion of `irrigate_field`) | scheduler completion | `applyIrrigateCompletion` | `effectiveMm` clamped to field capacity; `retainedMm`, `wastedWaterMm` | `applyCropWorkOrderCompletion` (un-zoned) | `field.soil.waterMm`, per-zone `soilWaterMm`, `field.vriSettlement`; `assertWater` / `assertStateInvariants` | `IRRIGATION_OVERAPPLICATION`; `PIVOT_UNIFORMITY`; `WATER_CALLER_INPUT_IGNORED` | `utilities`/cash | `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion`; `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | source-verified |
| Irrigation → right/energy | same completion | same | `irrigationVolumeLitres`, `irrigationEnergyKwh`, `irrigationEnergyCostCents` | right `usedMl += volumeMl`; `irrigationEvents` append (`IRR-<orderId>`); `costCents` from well efficiency and right tariff; capacity clamp disclosure | same | `water.rights[].usedMl` ≤ `annualLimitMl` (invariant); `water.irrigationEvents` bounded to 400 | `IRRIGATION_CAPACITY_CLAMPED`, `IRRIGATION_OVERAPPLICATION`; `irrigation_allocation` violation when over-requesting | debit `utilities`, credit `cash` (skipped when cost rounds to 0) | `src/farmbench/engine/water-rights.ts#irrigationVolumeLitres`, `#irrigationEnergyKwh`, `#irrigationEnergyCostCents`, `#wellCapacityMm`; `src/farmbench/engine/state/invariants-sensing-marketing-water.ts#assertWater` | source-verified |
| ET / Ky yield | (agronomy tick, indirect) | no tool | `etWaterQualityFactor` → `etDeficitYieldFactor` | stage-specific Ky: `1 - Y/Ym = Ky × (1 − ETa/ETm)`; reads persisted `field.soil.waterMm` and daily ET; accumulated into `cropStand.cumulativeQuality` | `createAgronomySystem` per tick | `cropStand.dailyQuality`, `cumulativeQuality`, `yieldPotential` at harvest | `waterStressKyStage`, `etDeficitFactor` telemetry | yield → lot → `crop_sales` on sale | `src/farmbench/engine/yield.ts#etDeficitYieldFactor`, `#WATER_STRESS_KY`; `src/farmbench/engine/agronomy.ts` (`waterChannel`); `src/farmbench/engine/soil.ts#waterStress` | source-verified |
| Waterlogging / drainage / trafficability | (agronomy tick, indirect) | no tool | `waterStress`, `isTrafficable`, `updateSoilWithFlux`, `controlledDrainageRetention`, `tileDrainageForSoilWater` | soil water balance per quarter-day; drainage retention from `manage_water_ops action:outlet`; `isTrafficable` gates GDD accrual and work windows | `agronomy-field-weather.ts#settleFieldWeatherAndSoil` | `field.soil.waterMm`, `saturation`, `field.drainage` | `DRAINAGE_NIGHT` notice; trafficability reason | no direct ledger | `src/farmbench/engine/soil.ts#isTrafficable`, `#updateSoilWithFlux`; `src/farmbench/engine/water-operations.ts#controlledDrainageRetention`; `src/farmbench/engine/agronomy-field-weather.ts` | source-verified |
| Nutrient uptake | (completion / harvest) | no tool | `applyFertilizerWorkOrder`, `settleCropNutrientsAtHarvest` | fertilizer N/P/K flows into soil; harvest exports nutrients capped by the available pool | `createAgronomySystem`; scheduler completion | `soil.nitrogenKgHa` etc.; `cropStand.soilNutrientUptakeKgHa` | soil nutrient reads, `prescriptionsPending` | `inventory` → expense at application | `src/farmbench/engine/crop-operations.ts#applyFertilizerWorkOrder`; `src/farmbench/engine/crop-nutrients.ts#settleCropNutrientsAtHarvest` | source-verified |
| Right/well NAV | `get_nav_breakdown` (read) | registry read | scoring | holding/forced NAV includes `waterRights` bucket = `Σ right.acres × 1,000c` for non-expired rights; `land` bucket is parcel market value (the purchase debit to `land` is not re-scored) | Night/scoring | `water.rights[]`, expiry-aware | `waterRights` bucket + `basisLabels` | none (read) | `src/farmbench/engine/scoring.ts#waterRightCapitalCents`, `#NAV_BUCKET_BASES`, `#NAV_BUCKET_PRODUCERS` | source-verified |
| Sale outlet gates | `sell_spot`, `sell_direct`, `settle_elevator`, `settle_specialty_contract`, `sell_product` | registry market tools | each outlet | `assertLotSaleable` (severe moisture) + `lienSaleStatusForLot`/`lienSaleGuard` (lien) + `lotSettlementGuard` (graded/byproduct) + `contractReviewBlock` | sale settlement | lot quantity/value updates; sale ticket | structured refusal codes (`ELEVATOR_REJECTED`, `SALE_REQUIRES_LIEN_RELEASE`) | cash/inventory settlement | `src/farmbench/engine/elevator.ts#assertLotSaleable`; `src/farmbench/tools/registry/markets-tool-sell-spot.ts`; `src/farmbench/tools/registry/market-channels.ts`; `src/farmbench/tools/registry/markets-specialty.ts`; `src/farmbench/tools/registry/logistics.ts` | source-verified |
| Observation projection | `get_observation` / `get_field_status` | registry reads | `buildObservation` | reads `field.soil`, `vriSettlement`, water budget, alerts | n/a | read-only | `waterOpsAlerts`, `winterisation` freeze block, `fieldWaterBudget` | none | `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/observe-alerts.ts#environmentalReadinessAlerts` | source-verified |

## Trace

1. **Exposed.** All settlement is reached through the registered tools already traced in stages
   2-5 (`irrigate_field`, `schedule_irrigation`, `schedule_fertigation`,
   `manage_water_ops`), the scheduler completion, and the agronomy tick. No hidden tool is needed.
2. **Reachable.** The un-zoned settlement path needs a held right and a well; both are lazily
   created for `home_yard` parcels or purchased through `buy_water_right`. The zoned path is
   reachable but skips the water accounting entirely (**IRR-01**).
3. **Executed.** `applyIrrigateCompletion` is the single water accounting authority:
   it applies `min(mm, remainingRightMm, remainingCapacityMm)`, charges the right
   (`usedMl += volumeMl`), appends one `IRR-<orderId>` event, posts `utilities`/`cash`, and
   writes soil water. Because `IRR-` is keyed by order id and the scheduler only settles orders in
   `progressed`, a completed order is not re-charged.
4. **Effective.**
   - Soil water feeds the ET-deficit yield channel (`etWaterQualityFactor` /
     `etDeficitYieldFactor`), trafficability and drainage.
   - The energy ledger is driven by the persisted well's `pumpEfficiency`/`energyKwhPerMl` and the
     right's `energyCostCentsPerKwh`, never a caller value.
   - **Not effective on the default field:** the zoned path adds `mm` only to
     `zoneSoils[zoneId].waterMm`; `zoneSoils[].waterMm` has no reader in the yield/ET path
     (the only zoned reader, `crop-zone-commit.ts`, consumes `zoneSoil.nitrogenKgHa`). So the
     irrigation has no agronomic result and no cost (**IRR-01**, **IRR-07**).
5. **Observable and recoverable.** Refusals are specific and non-destructive
   (`WELL_CAPACITY_EXCEEDED` lists `suggestedMm`, `remedies` and `enablingTool`). Notices disclose
   capacity clamping, over-application, pivot non-uniformity and ignored caller keys. The
   per-field `fieldWaterBudget` reconciles the remaining meters.
6. **Settled and durable.** Cash is posted once; `usedMl` is bounded by the annual limit by
   `assertWater`; `irrigationEvents` is capped at 400 with the newest kept; VRI settlement is
   cleared on a new map. NAV: water rights carry a flat `1,000c/ac` residual; the purchase debit
   to the `land` ledger account is not re-counted by any NAV bucket (land NAV is parcel market
   value only), so a purchase does not mint NAV.
7. **Saved water counted twice?**
   - **Pumping metering**: `volumeMl` and `energy` are computed from the ordered `appliedMm`
     only; the annual limit and energy bill track `appliedMm`.
   - **Soil gain**: `effectiveMm = appliedMm × (acreage-weighted VRI mean) × stageWeight ×
     uniformityFactor × setback.efficacyFactor` (see `applyIrrigateCompletion`). A VRI factor of
     1.5 applied to all zones plus the 1.5 corn `flowering` stage weight yields **2.25 mm of soil
     water per 1 mm charged to the right**; conversely a mean VRI factor below 1 discards part of
     the water that was charged. This is a real double count (**IRR-02**, High).

**Sale-outlet parity**

- Severe moisture: `sell_spot` checks `elevatorMoistureDisposition` inline
  (`markets-tool-sell-spot.ts`); `sell_direct` / `settle_specialty_contract` /
  `settle_elevator` / `sell_product` call the shared `assertLotSaleable` (`elevator.ts`). Both
  use the same `elevator_drying_gate_pct` / `elevator_severe_moisture_pct` handling from
  `grainHandling.profiles` and the same `wetLotSettlementAdjustment`. No outlet was found that
  skips the severe-moisture gate for a bushel grain lot.
- Lien: `sell_spot` and `markets.ts` use `lienSaleGuard`; `sell_direct` and
  `settle_specialty_contract` use `lienSaleStatusForLot`/`lienSaleGuard`; `settle_elevator` uses
  `lienSaleStatusForLot`. All resolve the lot id (not the product id) and name `pay_off_lien` /
  `release_lien`.
- Graded / byproduct / hold: all four outlets call `lotSettlementGuard`; the specialty path
  additionally passes `graded: true` and `foodSafety: false`.
- Delivery: `sell_spot` only enforces delivery when delivery infrastructure exists or the caller
  sets `enforceDelivery`; the other outlets resolve a destination via their own rules. This is
  the only material difference in the gate set, and it is intentional (a farm without haul
  infrastructure can spot-sell at the elevator).

**Stage verdict:** the un-zoned water settlement chain is single-authority and algebraically
consistent; on the default zoned field it is bypassed (**IRR-01**) and the paid-water / soil-water
ledger is not balanced under VRI + stage weighting (**IRR-02**). Sale-outlet gates are consistent
for moisture, lien and graded-hold. Evidence class: `source-verified`; no runtime probe.
