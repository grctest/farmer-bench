# Stage 1 - Orientation

Question: does status expose the current mode, inside humidity, controller fault and energy rate?

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| Tool exists and is registered | Yes | `src/farmbench/tools/registry.ts:134`, `src/farmbench/tools/registry/greenhouse.ts:44` | source-verified |
| Status action exposed | Yes, `manage_greenhouse action=status` | `src/farmbench/tools/registry/greenhouse.ts:214-277` | source-verified |
| Mode exposed | Yes (`mode`, `setpointC`) | `src/farmbench/tools/registry/greenhouse.ts:226-228` | source-verified |
| Inside humidity exposed | Yes (`humidityPct`, `targetHumidityPct`) | `src/farmbench/tools/registry/greenhouse.ts:228-229` | source-verified |
| Controller fault exposed | Yes (`fault`, plus `nextTool` service hint) | `src/farmbench/tools/registry/greenhouse.ts:233,242-247` | source-verified |
| Energy rate exposed | No - neither mode rate nor the weather multiplier appears in status or the field view | `src/farmbench/tools/registry/greenhouse.ts:218-253`; `src/farmbench/engine/observe-views.ts:2299-2321` | source-verified |
| Field observation duplicates climate | Partial (no `fault`, no energy) | `src/farmbench/engine/observe-views.ts:2299-2321` | source-verified |
| Base structure energy visible | Yes only as catalog `energyCentsPerNight` | `src/farmbench/engine/protected-cultivation.ts:16-53`; `src/farmbench/tools/registry/crop-animal-expansion.ts:239-246` | source-verified |

## Per-stage trace

- **Tool / schema:** `manage_greenhouse`, domain `field_work`, phase `M/A/E`; args `action`, `fieldId`, `mode`, `setpointC`, `targetHumidityPct` (`src/farmbench/tools/registry/greenhouse.ts:40-59`).
- **Registration / availability:** included in the ordered registry (`src/farmbench/tools/registry.ts:134`), so it is on the public surface from day 0.
- **Handler:** `status` branch builds one row per field that already carries `greenhouseClimate` (`src/farmbench/tools/registry/greenhouse.ts:219-253`).
- **Engine mutation:** none (read-only).
- **Scheduler / Night caller:** not applicable; status is a daytime read.
- **Persisted state / invariants:** reads `FieldState.greenhouseClimate` (`src/farmbench/engine/state/field-state.ts:57`), bounded by `assertGreenhouseState` (`src/farmbench/engine/state/invariants-extra.ts:1002`).
- **Observation / alert:** `alerts` is only the id list from `greenhouseAlerts` (`src/farmbench/tools/registry/greenhouse.ts:267`); the full alert objects also reach the farm observation (`src/farmbench/engine/observe-views.ts:3419`).
- **Ledger / NAV:** none.
- **Source symbol:** `greenhouseToolEntries` (`src/farmbench/tools/registry/greenhouse.ts:40`), `greenhouseAlerts` (`src/farmbench/engine/greenhouse-climate.ts:665`).
- **Evidence class:** source-verified.

## What works

Mode, setpoint, humidity, target humidity, degree-hours, sticky count, release count, fault and a computed disease factor are all readable, and the fault row carries an actionable `nextTool`.

## What is broken or missing for an agent

1. The dominant nightly cost is not observable: the agent sees neither `CLIMATE_ENERGY_CENTS` per mode (`src/farmbench/engine/greenhouse-climate.ts:21-25`) nor the weather multiplier (`greenhouseEnergyFactorForDay`, line 292), so it cannot compare heat vs vent economics before choosing.
2. The field-level observation omits the controller fault, so an agent that only reads `get_field_status` misses the high-severity fault alert that `manage_greenhouse status` shows.
3. `status` returns an empty `fields` list before a structure is built and climate enabled, without a next-step hint; the agent must discover `build_protected_structure` then `manage_greenhouse action=enable` from the catalog on its own.

## Fixes

- Add `energyRateCents` (mode rate x the current day's weather factor) and `modeEnergyCents` to each status row, and mirror `fault` into the field observation block.
- When no field carries a seam, return `nextTool: 'build_protected_structure'` or `manage_greenhouse action=enable` with the required prerequisite.
