# Stage 4 — Settings, temperature targets and calibration

**Stage verdict: Fully functional**

Seed/ruleset/opening/horizon: `audit-bulk-tank-2026` / `realism_v1` / `standard` / day 1–365. Runtime not re-probed.

## End-to-end trace

| Gate | Evidence class | Exact source / reality |
|---|---|---|
| Exposed — thermostat setting action | source-verified | `tools/registry/machinery-logistics.ts#calibrateToolEntry` (order in machinery domain, name `calibrate_equipment`, `phase M/A/E`): description includes `thermostat`; `bulk_tank: ['thermostat']` at line 85 restricts the applicable kinds to the catalog-applicable one. `CALIBRATION_KINDS` includes `thermostat` (`engine/calibration.ts:47`); interval `CALIBRATION_INTERVAL_DAYS.thermostat = 180` (line 86); worker hours 1 (line 68). |
| Reachable — setting cannot be caller-forged | source-verified | `nextTankTempC` / `dairyTankTick` accept only `coolerFailure`, `ambientC`, `coolerCapacityCPerTick`; `manage_dairy` `cool_tank`/`service_cooler` read state temperature and set *state* (`herd.tankTempC`, `herd.cooler`), never a caller temperature label. In `collect`, a caller `tankTempC` is echoed as ignored (`registry-livestock.ts:1672–1675, 2076`). `milkOutletBlock` copies `MILK_OUTLET_OVERRIDE_KEYS` (`grade`, `priceCents`, `outletOverride`, …) to `ignoredArgs` (dairy-operations.ts:855–930). |
| Executed — tick moves toward thresholds | source-verified | `dairy-operations.ts#dairyTankTick` (661) calls `nextTankTempC` each tick; crossing 4 °C yields a positive `tankDumpShare`; reaching 9 °C yields `dumpShare = 1` (`#tankDumpShare` 635). At Night, `livestock-tick.ts:627–654` posts a real `losses`/`livestock_sales` loss and zeroes `herd.productUnits` (1811) on a full dump. |
| Executed — thermostat lapse changes cooling | source-verified | `dairy-operations.ts#bulkTankCoolerCapacityCPerTick` (598) multiplies the base capacity by `machineWorkRateFactor(tank.condition) × (thermostatLapsed ? THERMOSTAT_LAPSE_CAPACITY_FACTOR = 0.6 : 1)`; lapse uses `calibrationOverdue('thermostat', tank.calibrationDays?.['thermostat'], dayOrdinal(...))` (605–612). `engine/machinery-system.ts#applyCalibrationConsequences` (1215) is the wider Night calibration consequence pass. `calibrate_equipment kind=thermostat` stamps the routine and restores capacity. |
| Effective — quality and cash change | source-verified | Graded dump share reduces new milk production (`livestock-tick-helpers.ts#productUnitsPerHead` 534, 550), sale revenue (`registry-livestock-sales.ts:1258–1267`) and collect eligibility (`milkAndBlock` 779); a lapsed thermostat can therefore drive a warm tank and a real dumped loss. |
| Observable / recoverable | source-verified | `get_dairy_status` reports `tankTempC`, `cooler.capacityCPerTick`, `requiredCapacityCPerTick`, `holdsTarget`, `dumpShare`; `calibrate_equipment` and `cool_tank`/`service_cooler` are the recovery tools; codes `INSUFFICIENT_FUNDS`, `COOLER_UNAVAILABLE`, `MACHINE_AT_FULL_CONDITION` are specific and non-destructive. |
| Settled / durable | source-verified | Calibration stamp lives on `machine.calibrationDays['thermostat']` and persists across tick/year boundaries; invariants at dispatcher/dispatcher.ts:1620 and tick.ts:117. |

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Target 3 / safe max 4 / full dump 9 are live thresholds | source-verified | `dairy-operations.ts:184–198`, `#tankDumpShare` |
| Thermostat is a catalog-applicable calibration with a 180 d interval | source-verified | `calibration.ts#CALIBRATION_KINDS`/`#CALIBRATION_INTERVAL_DAYS`; `machinery-logistics.ts:85` |
| Lapsed thermostat applies a 0.6 capacity factor | source-verified | `dairy-operations.ts#THERMOSTAT_LAPSE_CAPACITY_FACTOR`, `#bulkTankCoolerCapacityCPerTick` |
| Agent cannot set temperature by caller label | source-verified | `registry-livestock.ts:1672–1675`; `milkOutletBlock` ignored args |

## Findings and notes

No open finding in this stage. The prior "thermostat seam advertised but unwired" concern is **resolved** in current source via `CALIBRATION_KINDS`, the 0.6 lapse factor in `bulkTankCoolerCapacityCPerTick`, and the provider-visible `calibrate_equipment kind=thermostat` path. Do not re-report as open.

Back to [pack index](README.md).
