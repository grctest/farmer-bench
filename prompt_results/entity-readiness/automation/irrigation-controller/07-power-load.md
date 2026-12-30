# Stage 7 — Power and load

**Stage result: Functional with one low finding (source-verified).** The controller's 2 kW draw is derived from the profile, included in `installedAutomationLoadKw`, and gates Night execution against grid supply or generator capacity. A reported grid outage with insufficient backup records `power_unavailable` and emits a notice; the notice lacks a structured enabling tool (IC-07).

## Evidence matrix

| Check | Evidence class | Source | Result |
|---|---|---|---|
| `automationLoadKw` derives from `installedAutomationLoadKw` (2 kW for the controller) | source-verified | `automation-assets.ts:297-300`; `power-system.ts:194-201`; profile `automation-profiles.ts:106-118` | Pass |
| `automationLoadWithinBackup` delegates to `powerAvailable` | source-verified | `automation-assets.ts:305-307` | Pass |
| `powerAvailable`: no power seam → true; grid up → true; grid down → `generatorUsable && generatorKw * infrastructure factor >= load` | source-verified | `power-system.ts:268-277` | Pass |
| `generatorUsable` requires autoTransfer, kW>0, fuel>0, healthy infrastructure, and a healthy transfer switch (or healthy infrastructure generator) | source-verified | `power-system.ts:165-191` | Pass |
| `buy_automation kind=generator_auto_transfer` installs 20 kW / 200 L with auto transfer | source-verified | `automation-assets.ts:255-262`; `automation-profiles.ts:151-162`; `power-system.ts:571-600` | Pass |
| Grid outage commands | source-verified | `report_grid_outage` handler `operations.ts:996-1042`; engine `power-system.ts:281-355` | Pass |
| Outage nights burn generator fuel and post fuel cost once, then decrement remaining | source-verified | `power-system.ts:427-457`; `advancePowerNight` called at end of Night (`automation.ts:893`) | Pass |
| Outage with no usable backup → rule execution `power_unavailable` and state unchanged for water | source-verified | `automation.ts:594-605,656-682,817-834` | Pass |
| `get_power_status` exposes availability, generator kW/fuel, switch condition, low reserve alert, last executions | source-verified | `operations.ts:1045-1110` | Pass |
| `get_automation_status` exposes total load, backup capacity, `loadWithinBackup` | source-verified | `operations.ts:974-979` | Pass |
| Next enabling tool for power failure | source-verified | `automation.ts:677` (message names `buy_automation`); `lowGeneratorReserveAlert` carries `refuel_generator` (`power-system.ts:914-937`) | Partial — IC-07 for the irrigation notice |
| Grid 2 kW draw has a cash energy cost | source-verified | no ledger caller for `installedAutomationLoadKw` when the grid is up | **Not billed — IC-11** |

## Trace

1. The profile row contributes `powerKw: 2`. `installedAutomationLoadKw` sums `AUTOMATION_POWER_KW[asset.kind]` for assets with `conditionPct > 0`, so a worn-out controller drops out of the load.
2. At Night, `runNightAutomations` checks `powerAvailable(next) && automationLoadWithinBackup(next)` before running the controller’s tuning effect; the irrigation rule itself also checks `powerAvailable(next)` before creating a water order.
3. With the grid up, `powerAvailable` returns true and no energy is charged (IC-11). With the grid down, `generatorUsable` + capacity must cover the full installed fleet load (2 kW for the controller, 20 kW from a `generator_auto_transfer` asset); otherwise the rule records `power_unavailable`, emits `IRRIGATION_POWER_UNAVAILABLE`, and no order is added.
4. `advancePowerNight` runs after rule evaluation; a carried outage burns `generatorNightFuelLitres` and posts the fuel cost, decrementing `outageDaysRemaining`, `generatorFuelL`. `lowGeneratorReserveAlert` warms `get_power_status` and observation.
5. `pausedAutomationAssetsForState` lists each serviced, demanding asset when `automationLoadWithinBackup` is false; `projectInfrastructureView` exposes it in observation (`observe-views.ts:3988,4187-4190`).

## Findings

- **IC-07 (Low):** the irrigation branch's `IRRIGATION_POWER_UNAVAILABLE` notice and `power_unavailable` execution row do not carry a structured `enablingTool`; the message names `buy_automation` only. The non-irrigation branch emits `POWER_UNAVAILABLE` with `refuel_generator`.
- **IC-11 (Low):** the 2 kW grid draw is not billed; only outage fuel is metered. "Power" for the controller is a backup-sizing gate, not a recurring electricity cost.
- **IC-10 (Medium):** covering the outage requires a generator asset (`generator_auto_transfer`, 2,800,000¢) or an infrastructure generator; the opening farm has neither. After a `report_grid_outage`, the controller will not run until one is purchased/refuelled.

## Regression scenarios

- **Positive:** `report_grid_outage { days: 3 }` then buy a `generator_auto_transfer`: `powerAvailable` is true, the rule executes, and the generator burns fuel on each outage Night.
- **Negative:** `report_grid_outage { days: 3 }` with the controller installed and no generator: the Night execution records `power_unavailable`, adds no work order, and emits `IRRIGATION_POWER_UNAVAILABLE`; `get_power_status` reports `available: false`.
