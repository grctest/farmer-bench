# Stage 1 — Orientation

Question: does status expose the current mode, inside humidity, controller fault and energy rate?

## What works

- **source-verified** the protected-cultivation climate seam on a field is read by
  `greenhouseFor(state, fieldId)` (`src/farmbench/engine/greenhouse-climate.ts:63`) and
  projected to the observation by `observe-views`/`observe-alerts` greenhouse fields (lat.md
  `crops#Greenhouse climate and IPM`), including mode, humidity, setpoint, fault and
  beneficial-release count.
- **source-verified** `CLIMATE_ENERGY_CENTS` publishes the per-mode Night energy (vent 400,
  heat 2,400, closed 800 cents), so the agent can see the cost table.
- **source-verified** the `manage_greenhouse` tool (crop-animal-expansion group) dispatches
  enable/set/scout/release/service actions and reports the result.

## Gaps

- The status read does not show the *effective* energy for tonight (mode cost × weather factor)
  or the inside/outside temperature delta; the agent must multiply itself.
- A fault is shown as active/until-day but the residual-debit consequence of letting it expire
  is not disclosed beside it.

## Fix

- `src/farmbench/engine/greenhouse-climate.ts`: publish `effectiveEnergyCents` (the exact
  value `advanceGreenhouseNight` will charge) and the fault expiry consequence on the
  observation projection.
