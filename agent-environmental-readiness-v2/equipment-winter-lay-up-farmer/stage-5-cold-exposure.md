# Stage 5 — Cold exposure

Question: do machines left out through the freeze realistically degrade and break down?

## Design intent

`lat.md/machinery-labor.md#Machinery wear` and `lat.md/weather.md#Daily weather`: condition loss and weather-driven wear. The prior audit found no winter damage for idle machines.

## What works

- `src/farmbench/engine/machinery.ts#machineColdExposureLossPct(temperatureC, coldStartRisk)` (`:992-1009`) maps sub-freezing severity (below `FROZEN_WORK_TEMPERATURE_C = 2`, `:77`) into a bounded per-night loss: `min(8, severity × (4 + risk × 16))` percent, rounded to 0.01. Summer diesel (risk 0.25) loses up to 8%/night; winter grade (risk 0) up to 4%/night.
- `applyMachineColdExposure` (`machinery-system.ts:1058-1109`) applies it on Night using weather from `weatherForRunDay` (`:1064-1075`), caps at six charges/year (`:1097`), and reduces both `condition` (`:1101`) and `resaleValueCents` from `fullConditionValueCents` (`:1105-1107`), with `coldStartRiskPct` and exposure stamps (`:1108-1109`).
- Working machines additionally take doubled wear (`COLD_WEAR_MULTIPLIER = 2`, `machinery.ts:83`, applied at `machinery-system.ts:217`) and the cold-start breakdown uplift (`:181-216`).

## What is broken / missing

- Only tanked machines are exposed: `if (machine.fuelTankL === undefined) return machine` (`machinery-system.ts:1081`). Implements with null catalog capacity never degrade, so a strategy of "leave the cheap implements out" has no downside.
- The six-charge cap (`:1097`) bounds total winter damage to roughly 24-48% condition, so a long severe winter cannot destroy an unprotected machine.
- The loss is deterministic from weather (no stochastic component); two identical openings have identical exposure.

## How to fix

- Give implements a default exposure factor based on kind (even without a fuel tank) so all idle equipment can degrade.
- Make the annual charge cap severity-dependent or remove it in `realism_v1`, so extreme winters have correspondingly larger losses.
