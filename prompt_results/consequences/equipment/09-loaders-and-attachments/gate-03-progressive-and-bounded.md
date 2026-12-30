# Gate 3 — Progressive and bounded

## Outcome

**Partially functional (source-verified).**

Wear, fuel, breakdown, cold exposure, infrastructure condition and liability are all
explicitly bounded and integer-settled. Overload-driven wear uplift and tip/rollover
progression are implemented as bounded helpers but have **no live caller** on the
construct path.

## Bounded progression (source-verified)

| Mechanism | Bound / formula | Live caller |
|---|---|---|
| Wear per pass | `Math.min(5, hours × wearFactor × 0.1 × weather × (1+overloadUplift))`; weather 1 / 1.6 frozen / 2.5 mud × 1.5 forced | `machinery-system.ts#createMachinerySystem` → `applyMachineWear` |
| Cold wear factor | `COLD_WEAR_MULTIPLIER = 4` vs 0.5; `machineColdExposureLossPct` capped at 8%/night, `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` | `machinery-system.ts#applyMachineColdExposure` |
| Fuel | `fuelBurnAgainstReserve` clamps tank at `FUEL_TANK_RESERVE_L = 5`; `dry` after usable litres | `machinery-system.ts` fuel-draw block |
| Breakdown | `breakdownHazard` capped 0.25; `machineBreakdownProbability` caps total 0.6 after neglect + cold uplift | `machinery-system.ts` Night wear loop |
| Neglect uplift | `machineryNeglectUpliftWithLedger` (overdue hours + ledger debt points) — **live**; `machineryNeglectUpliftPct` — **no caller** (F-09) | `machinery-system.ts` |
| Overload wear uplift | `loaderOverloadWearUpliftPct` bounded 0..1, consumed by `applyMachineWear` when `loadT`/`ratedLoadT` are passed — **no live caller passes them** (F-07) | `application-constraints.ts`, `machinery.ts` |
| Tip hazard | `loaderTipHazardPct` bounded 0..1; `loaderHazardFires` — **zero callers** (F-03) | `application-constraints.ts` (computed only in verdict data) |
| Infrastructure condition | inspection: failure risk `min(0.95, (100-cond)/100×0.3 + overdue×0.002)`; failure drops 15 pts; `failedAssetStamp` at `conditionPct ≤ STRUCTURE_FAILED_CONDITION_PCT` | `infrastructure-assets.ts#inspectInfrastructureAsset`, `#advanceInfrastructureNight` |
| Storm damage | `Math.min(40, severity × 40)` pct, cumulative `stormDamagePct`, per-event `lastStormDamageEventId` | `infrastructure-assets.ts#applyStructureWeatherDamage` |
| Flood damage | `MAX_FLOOD_EXPOSURE_DAMAGE_PCT = 15` + `floodRunoffExposureBonusPct` capped 10 | `infrastructure-assets.ts#applyFloodAssetExposure` |
| Repair cost | `repairQuoteCents` / `dealerRepairQuoteCents` integer cents; `repairPartsDelayDays`, `repairDowntimeDays` bounded | `machinery.ts`, `shop.ts` |

## Per-asset progression

- **Loader**: condition decreases monotonically with use; `machineWorkRateFactor` falls
  to 0 below `GROUNDED_CONDITION = 40`, which forces a pause and a `MACHINE_GROUNDED`
  notice. Engine hours accrue until `MACHINE_SERVICE_INTERVAL_HOURS = 100`, then
  `machineServiceOverdue` pauses binding and Night auto-service.
- **Attachments**: accrue engine hours and condition loss on worked construct orders
  (they are mapped as the working implement). They do **not** have a structural-break
  curve for loader attachments (`tillageImplementBreakageHazard` covers only tillage).
- **Constructed asset condition**: only moves at event/failure time (not by own age);
  `infrastructureOverdueDays` increases risk with time.
- **Compaction**: `compactionUplift` is advisory/planting-driven; construct orders do not
  couple to field compaction (documented gap, not asserted as implemented).

## Gate verdict

- Progressive/bounded for wear/fuel/breakdown/cold/infrastructure/storm/flood:
  **yes** (source-verified).
- Progressive for overload wear uplift and tip hazard: **no live caller** (F-03, F-07).
- Evidence class: **source-verified**; runtime not re-probed.

