# Stage 1 - Orientation

Does status expose the current mode, inside humidity, controller fault and energy rate?

## Public surface

| Tool / read | Location | Phase |
| --- | --- | --- |
| `build_protected_structure` | `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` (order 144) | `M/A/E` |
| `get_protected_structure_status` | same (order 145) | `*` |
| `manage_greenhouse action=status` | `src/farmbench/tools/registry/greenhouse.ts#greenhouseToolEntries` (order 110.1) | `M/A/E` |
| Field observation `greenhouse` block | `src/farmbench/engine/observe-views.ts` (field slice) | every round |
| `greenhouseAlerts` in the observation tail | `observe-views.ts` (`...greenhouseAlerts(state)`) | every round |

## What the design docs promise

`lat.md/crops.md#Greenhouse climate and IPM`: the seam opts a protected field in, chooses
vent/heat/closed, integrates outside weather and charges mode-scaled energy; tools are
`manage_greenhouse`; the nightly call runs in the shared Night pass; `CLIMATE_ENERGY_CENTS` is
400/2,400/800; `MOLD_HUMIDITY_THRESHOLD` is 78%; a controller fault hits 0.4% of seam-nights,
lasts seven days and costs 2,500 cents to service; sticky counts are bounded at 40 and scouting
costs 1,000 cents.

## Source trace

- `manage_greenhouse status` returns per field: `coveredAcres`, `mode`, `setpointC`,
  `humidityPct`, `targetHumidityPct`, `degreeHours`, `stickyCount`, `beneficialReleases`,
  `fault`, `diseaseFactor` (weather-blended bare curve) and `nextTool`; plus transplant
  batches, alert ids and transplant alerts (`registry/greenhouse.ts`).
- `get_protected_structure_status` lists installed structures and the full
  `PROTECTED_STRUCTURES` profile table (capital, covered acres, yield multiplier, energy per
  night, season extension).
- The field observation publishes `humidityPct`, `mode`, `setpointC`, `targetHumidityPct`,
  `degreeHours`, `stickyCount`, `beneficialReleases`, `diseaseFactor` (stored-humidity curve)
  and `enablingTool` (`observe-views.ts`).
- `greenhouseAlerts` publishes high humidity (no tool), controller fault (service tool),
  sticky threshold (beneficials tool) and overdue scouting (no tool).

## What works

- Mode, measured humidity, degree-hours, sticky count, active releases and the fault object
  are all state-derived reads; nothing is caller-supplied.
- The structure profile table (including per-night energy by structure kind) is readable
  before building, and the field observation exposes the same persisted climate record.

## What is broken or missing for an AI agent

1. **No energy rate in status (Medium).** The stage asks for the energy rate, but
   `manage_greenhouse status` exposes neither `CLIMATE_ENERGY_CENTS` nor the weather-scaled
   nightly charge (`greenhouseEnergyFactorForDay`), and the 78% mould threshold is not shown
   either. `get_protected_structure_status` shows the structure's base energy, not the climate
   mode's. The agent can only learn the cost from the ledger after the Night.
2. **Three disease numbers (Medium).** Status uses `greenhouseDiseaseFactorForDay` (stored
   humidity blended with outside RH), the field observation uses the bare
   `greenhouseDiseaseFactor` (stored humidity only), and settlement uses
   `greenhouseSettlementDiseaseFactor` (blend + heat carry). They disagree and none is
   labelled.
3. **Fault shown after expiry (Low).** `status` prints `fault` verbatim; it is cleared only on
   the next Night pass (`activeFault` is ordinal-bounded but the status read does not use it).

## How to fix

- Add `energyCents: CLIMATE_ENERGY_CENTS`, `energyFactorNow: greenhouseEnergyFactorForDay(seed,
  day, climate)`, `moldThresholdPct: MOLD_HUMIDITY_THRESHOLD` and `humidityAlert` to the status
  field rows.
- Publish one labelled disease factor (the settlement one) in both status and observation, or
  label each read with its basis.
- Use `activeFault(climate, ordinal)` in the status projection.
