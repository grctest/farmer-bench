# Gate 3 — Progressive and bounded

**Required proof**: decay, overdue debt, flood/escape risk, drift and outage cost worsen under explicit clamps and integer settlement.

**Verdict**: Functional (source-verified). Bounds are explicit; the escape term is absent (F1) and the off-farm spread term is farm-bounded by design.

## Numeric bounds and decay

| Channel | Formula / clamp | Symbol |
|---|---|---|
| Inspection failure risk | `min(0.95, ((100-cond)/100)*0.3 + overdue*0.002)` | `inspectInfrastructureAsset` |
| Night failure risk | `min(0.9, ((100-cond)/100)*0.2 + overdue*0.002)` | `advanceInfrastructureNight` |
| Condition penalty on failure | −15, floored at 0; failure threshold `STRUCTURE_FAILED_CONDITION_PCT = 20` | `inspectInfrastructureAsset`, `failedAssetStamp` |
| Overdue days | `max(0, (yearIndex-origin)*365 + day - dueDay)` | `infrastructureOverdueDays` |
| Check deflators | up to −55% (ditch 0.45), −45% (culvert), −25% (lane), −20% (entrance), −40% (fence), −30% (gate); 0 for well/pump/generator/cooler | `INFRASTRUCTURE_SERVICE_DERATES`, `infrastructureKindFactor` |
| Storm damage | `min(40, severity * 40)` per event; same event id charges an asset once | `MAX_STORM_STRUCTURE_DAMAGE_PCT`, `applyStructureWeatherDamage` |
| Flood exposure | `min(15, severity * 15)`, plus up to +10 from runoff stamps, capped at 25 | `MAX_FLOOD_EXPOSURE_DAMAGE_PCT`, `FLOOD_RUNOFF_EXTRA_DAMAGE_MAX_PCT`, `floodRunoffExposureBonusPct` |
| Runoff stamps | 60 max, FIFO; water 0..100 mm, soil 0..5,000 kg/ha | `MAX_DRAINAGE_RUNOFF_STAMPS`, `stampDrainageRunoff` |
| Moisture sensor drift | `min(1, drift + days * 0.02)`, 3-decimal integer rounding | `SENSOR_DRIFT_ACCRUAL_PER_DAY`, `accrueSensorDrift` |
| Sensor noise | product of active sensor multipliers, floored at 0.15 | `moistureNoiseMultiplier`, `sensorNoiseMultiplier` |
| Recalibration | drift × 0.25, accuracy gain = 0.5 × (1 − driftAfter) | `sensorRecalibrationEffect` |
| Automation condition | −1 per night of substantive work; 0 excludes from `assetsForRuleKind`/`assetForRule` | `useAutomationAsset` |
| Automation maintenance | annual maintenance pro-rated to remaining days on install year; per-asset year stamp | `chargeAutomationAnnualMaintenance` |
| Automation service | `round(annualMaintenance × (100 − condition) / 100)`; refused at 100 | `automationRepairCostCents`, `serviceAutomationAsset` |
| Power outage | 1..30 nights; repeated reports refuse `ALREADY_OUT` unless `extend` (max 30) | `MAX_OUTAGE_DAYS`, `reportGridOutage` |
| Generator fuel | `max(1, ceil(generatorKw * 0.05))` L per carried night, limited to tank | `generatorBurnForNight`, `generatorNightFuelLitres` |
| Availability factor | `coverage × endurance`, 3 decimals, opt-in bucket | `derivePowerAvailabilityFactor` |
| Energy floor | contracted floor 40% of contracted share, prorated by operating fraction | `ENERGY_CONTRACTED_FLOOR_SHARE`, `settleEnergyContracts` |
| Energy wind | `clamp(meanWindMs / 6, 0.4, 1.6)` | `windResourceMultiplier` |
| Decommission | 10% of capital booked as payable; resale 60% | `DIVERSIFIED_DECOMMISSION_SHARE`, `DIVERSIFIED_RESALE_SHARE` |

## Integer settlement

- Condition, repair costs, annual maintenance, fuel cost, energy revenue and NAV are rounded cents; drift/accuracy/noise are bounded decimals; payout uses `Math.round`.
- `repairInfrastructureAsset` charges `repairCostCents` once (0 when asset has no repair cost).
- `chargeAutomationAnnualMaintenance` uses per-asset `lastMaintenanceYearIndex` so the same year cannot double-charge.
- `settleEnergyContracts` uses `energySettlementOnceKey(site, yearIndex)`.
- `advancePowerNight` uses `fuelDeliveryCostCents(litres)` and posts one utilities/cash entry per outage night.

## Gaps

- No escape-risk escalation term (F1).
- No decay/clear for persisted runoff stamps (F3).
- `advanceInfrastructureNight` failure roll is skipped entirely when no seed is passed (`seed === undefined` → no roll); this is a deliberate determinism guard, not an unbounded path.

## Evidence

Source-verified. No runtime probe.
