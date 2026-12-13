# Stage 1 - Orientation

Question: does the agent see machine condition, fuel and freezing-season state before it works or stores a machine?

Evidence class: source-verified. Runtime: not re-probed.

## What works

- **`get_machinery_status`** (`src/farmbench/tools/registry/machinery.ts:655-848`) publishes per machine: `condition`, `engineHours`, `outOfService`, service due hours/km, `grounded`, `delivered`, `readyTick`, `fuelTankL`/`fuelCapacityL`, `winterDiesel`, `inFuelRegime`, `coldExposureApplicable`, low-fuel reserve, `freezing`, `freezingBasis` (`calendar` or `temperature`), `coldStartRiskPct`, `laidUp`/`layUpYearIndex`/`layUpDay`, sprayer lay-up, mud hours and calibration. The entry also lists equipment capabilities and the diesel/fuel context.
- **The observation carries machinery alerts.** `observe-alerts.ts:1548-1556` raises a cold-start alert at >= 25% risk with the winter-diesel/shed advice, and `observe-views.ts:2256` publishes `coldStartRiskPct` per machine.
- **Mitigation tools are visible as actions:** `refuel` (winter grade), `lay_up_machine`, `schedule_maintenance`, `repair_machine`, `get_machinery_status` - all registered (`src/farmbench/tools/registry/machinery-logistics.ts:831,1567`; `src/farmbench/tools/registry/machinery.ts:1620`; `src/farmbench/tools/registry/machinery-repair.ts`).
- **`winterDiesel` is persisted from the drawn fuel lot**, so the status reflects the real fuel, not a caller label (`machinery-logistics.ts:994,1026`).

## What is broken or missing

1. **The applied cold-wear multiplier is not published.** `appliedWearMultiplier` is persisted on the machine by the Night pass (`machinery-system.ts:506,531`) but `get_machinery_status` and the observation do not expose it; only the recomputed `coldStartRiskPct` is shown. The agent cannot see how much extra wear a cold pass cost (CS-05).
2. **No accumulated cold exposure readout.** `coldExposureCount` and the last exposure day are persisted (`machinery-system.ts:2680-2687`) but not surfaced; `coldStartRiskPct` in status is recomputed from `freezing` rather than read from the persisted stamp.
3. **The status reports `freezing` from a different temperature source than the work gate** (air vs field soil; see [02-freezing-detection.md](02-freezing-detection.md), CS-04).

## Fixes

- Publish `appliedWearMultiplier`, `coldExposureCount` and `lastColdExposureDay` in `get_machinery_status`, reading the persisted fields.
- Publish the temperature and basis used by the activation gate alongside the Night pass's, so the two authorities can be compared.
- Add the potential cold-start cost (expected repair cents at the current risk) to the status row.
