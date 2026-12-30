# 01 — Orientation

## Scope

Does status expose the current mode, inside humidity, controller fault and energy rate?

## Design intent

`lat.md/crops.md#Greenhouse climate and IPM` presents an optional field-local seam with three modes, humidity drift, disease pressure, sticky-card scouting, beneficial releases and a mode-scaled nightly energy bill. `lat.md/tool-catalog.md#Crop and animal expansion` names `manage_greenhouse` as the exposed action. `lat.md/weather.md#Daily weather` and `#Field weather` supply the outside temperature and humidity driving the seam.

## What works (source-verified)

- `manage_greenhouse` is exposed through `src/farmbench/tools/registry/greenhouse.ts#greenhouseToolEntries` and registered by `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` (order 110.1).
- `manage_greenhouse action=status` returns `mode`, `humidityPct`, `targetHumidityPct`, `setpointC`, `degreeHours`, `stickyCount`, `beneficialReleases`, `fault`, `diseaseFactor`, `coveredAcres` and a `nextTool` hint.
- `get_observation` publishes the per-field `greenhouse` block (`src/farmbench/engine/observe-views.ts:5762`) and merges `greenhouseAlerts(state)` into the alert tail (`observe-views.ts:7631`).
- The observation block contains `mode`, `humidityPct`, `setpointC`, `targetHumidityPct`, `degreeHours`, `stickyCount`, `beneficialReleases`, `diseaseFactor` and `enablingTool`.

## What is broken or missing for an AI agent

1. **No energy rate in the status surface** (Medium). `manage_greenhouse action=status` and the observation `greenhouse` block expose no `CLIMATE_ENERGY_CENTS` bill, no weather multiplier, and no expected nightly charge. `get_protected_structure_status` exposes only `PROTECTED_STRUCTURES.greenhouse.energyCentsPerNight` = 900¢/night — a number that stops applying once the climate seam is enabled (the flat charge is skipped). The agent cannot budget the heat mode (2,400¢ base; 4,800¢ actual on seed 1 day 1).
2. **Fault is not in the observation field block** (Low). `fault` is exposed by `manage_greenhouse action=status` (and by `greenhouseAlerts`), but not in `get_observation`'s `fields[].greenhouse` object. The alert tail does carry it, so it is discoverable, but the read paths disagree.
3. **Status is unavailable at the clock's Night phase** (Low). `manage_greenhouse` is declared `phase: 'M/A/E'`, so after the dispatcher leaves the clock at `night` the `status` action is rejected with `PHASE_NOT_ALLOWED` (`probe-mode-night.seed1.out`).

## Runtime probe (seed 1)

`probes/probe-orientation.seed1.ts` → `probes/probe-orientation.seed1.out`:

- `manage_greenhouse action=status` before the seam: `{ fields: [], alerts: [] }`.
- `build_protected_structure greenhouse` costs 6,000,000¢; `enable` succeeds; status then reports `mode: closed`, `humidityPct: 70`, `fault: null`, `diseaseFactor: 1`.
- Status field keys: `fieldId, coveredAcres, mode, setpointC, humidityPct, targetHumidityPct, degreeHours, stickyCount, beneficialReleases, fault, diseaseFactor, nextTool` — **no energy rate**.
- Observation `fields[].greenhouse` keys: no `fault` and no `energyRateCentsPerNight`.
- `get_protected_structure_status` shows the flat profile value `profileEnergyCentsPerNight: 900`.

## Verdict for this stage

**Partial.** Mode, inside humidity and controller fault are observable; the mode-scaled energy rate is not observable through any field-status tool. Fix in [findings-and-fixes.md](findings-and-fixes.md) F4.

