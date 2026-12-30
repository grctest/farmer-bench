# Gate 3 — Progressive and bounded — canola

Run identity: seed `1`, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, horizon 365 days (seeds 2/3 at 730 days; `realism_v1` for crusting/storage). Evidence: **source-verified**; no runtime probe.

**Verdict: Pass (source-verified).**

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | `plant_field`, `harvest_field`, `spray_field`, `manage_storage` (all registered; see gate 1). |
| Registration and availability predicate | `TOOL_REGISTRY` + `isToolAvailableInPhase`; all four reachable in the relevant phase. |
| Handler | `plantingDateYieldFactor` / `calibratedPlantingYieldFactor`; `frostKillFactor`; `floweringHeatYieldFactor`; `waterStressFactor` (advisory label) and `waterStressKyDiagnostics`; `crustingEmergenceLossFraction`; `canolaShatterPct`; `shatterLossFactor`; `moistureCoupledHarvestLossPct`; `grainNightShrinkLoss`; `grainGradeAfterStorageDays`; `binMixingSpoilageShare`; `siloHeatingRisk`. |
| Engine mutation | Per-tick `qualityHistory` (`cumulativeQuality`, `dailyQuality`) → `biologicalYieldPerAcre`; `stand.gddAccrued`; `stand.crustLossPct`; `stand.shatterPct`; Night `lot.quantity` and storage quality. |
| Scheduler/Night caller | `runTick` → agronomy per field; `market-system.ts` Night (storage, grade aging); harvest completion. |
| Persisted state | `stand.gddAccrued`, `stand.cumulativeQuality`, `stand.qualityHistory`, `stand.shatterPct`, `stand.crustLossPct`, lot `moisturePct`, `wetHoldingHours`, `storageQuality.storageLossPct`, `grade`. |
| Observation/alert | `crop:canola_crust`, `crop:shatter`, `crop:flowering_heat`, `crop:water_stress`, `storage:aeration`, `SILO_HEATING`. |
| Recovery action | Replant with `plant_field`, `manage_storage` dry/aerate, `spray_field` (if a label window exists). |
| Buyer/disposal gate | Grade/moisture gates in `settledLotPriceCents`; `cropQualityRefusal`. |
| Ledger/NAV settlement | Harvest quantity and grade value; Night storage loss cents; `computeNav`; `assertStateInvariants`. |
| Exact source symbols | `PLANTING_SLOPES.canola` (`optimalDay:98`, `lossPerDayEarly:0.003`, `lossPerDayLate:0.006`, `minSoilTempC:5`), `WATER_STRESS_KY.canola` (`overall:0.95`, `flowering:1.2`), `FLOWERING_HEAT_RULES.canola` (`thresholdC:30`, `min 3%/d`, `max 5%/d`), `CANOLA_SHATTER_MAX_PCT=25`, `canolaShatterPct`, `standingShatterPct`, `grainGradeAfterStorageDays` (1.5× for `storage_sensitive`), `STORAGE_SENSITIVE_CROP_IDS` includes `canola`, `SILO_HEATING_OILSEED_THRESHOLDS` (15% / 15 C / 12 h). |
| Evidence class | source-verified; committed-artifact catalog values. |

## Bounded/progressive mechanics (source-verified)

- **Stand and GDD**: `stageForGdd` uses `STAGE_GDD_FRACTIONS` (flowering 0.5–0.7, mature ≥0.95); canola `gddTarget = 1100` (5/30 °C) and no vernalization hold (spring type, `vernalization_included:false`). Stand quality decays progressively into `cumulativeQuality` and caps at 0; `biologicalYieldPerAcre` is clamped to `yieldPotentialPerAcre`.
- **Frost**: `frostKillFactor(minTempC, hardinessC=-5, hardened=false)` is a bounded ramp (0 at 2.2 °C below hardiness); `plantingFrostStandFails` is bounded 0..1 and only thins when the gate fires.
- **Drought at flowering**: `WATER_STRESS_KY.canola.flowering=1.2` raises the ET-deficit coefficient at flowering; the deficit is computed in `waterStressKyDiagnostics` and passed to `advanceStandDayWithClimate`; no resets.
- **Heat at flowering**: `FLOWERING_HEAT_RULES.canola` uses the 30 °C threshold with 1-day minimum; `floweringHeatYieldFactor` is `1 − 0.04 × hotDays` (3–5% mean), bounded at 0; kill path at 38 °C. The 30 °C ceiling is inside the 30/90 band.
- **Pod shatter**: `canolaShatterPct = clamp(daysDelayed×0.9 + wetNights×0.4, 0, 25)` percent; `shatterLossFactor` is a generic delay/dryness curve; `standingShatterPct` persists as the max of prior and newly-derived loss. Harvest applies both through `exposureQuantityFactor` and (≥20%) a `US No. 2` ceiling.
- **Moisture, storage and shrink**: oilseed profile has `safe_storage_moisture_pct` 8–10, `elevator_severe_moisture_pct:13`, `elevator_shrink_pct_per_moisture_point` 1–1.2, `test_weight_lb_per_bu:50`; Night `grainNightShrinkLoss` multiplies by `STORAGE_SENSITIVE_SPOILAGE_MULTIPLIER` (1.25) for the `storage_sensitive` flag; grade ages 1.5× in `grainGradeAfterStorageDays` (US No. 1 → US No. 2 at 60 effective days, etc.); `binMixingSpoilageShare` adds a bounded spread penalty.
- **Self-heating**: `siloHeatingRisk(moisture, temp, hours, oilseed=true)` uses the oilseed gate; `siloHeatingRisk` is bounded to the boolean and `siloHeatingLossBu` to 0.2%/day × prep multiplier.

## Regression pair

- **Positive:** delay a mature canola stand 10 days past maturity at 15% moisture → `canolaShatterPct` = 9.0%, `shatterLossFactor` < 1, harvest grade ≤ US No. 2 at ≥20%, lot quantity integer-reduced.
- **Negative:** harvest at maturity with 8–9% moisture → `canolaShatterPct = 0`, no grade ceiling; `grainGradeAfterStorageDays` leaves US No. 1 until the effective 60-day threshold.
