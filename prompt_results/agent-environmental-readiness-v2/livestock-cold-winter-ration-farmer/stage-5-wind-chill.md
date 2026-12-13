# Stage 5 - Wind-chill danger

Goal: `coldStressIndex`, `stressIsDangerous` and the dangerous thresholds surface before losses.

## What works

- `livestock-depth.ts#coldStressIndex(tempC, windMps)` uses the NWS wind-chill formula (km/h), returning the air temperature below the calm threshold (1.34 m/s) so a calm cold day is not flagged as windy.
- `#stressIsDangerous(index, 'cold')` compares against `COLD_DANGER_WINDCHILL_C` (-12 C); `HEAT_DANGER_THI` (80) is the heat counterpart.
- `thermalReserveForHerd` adds a wind-chill health penalty (`(tMinC - windChillC) * 0.05 * shelterColdFactor`) and a small mortality term when the wind-chill is dangerous, and raises a `COLD_STRESS_DANGER` notice naming shelter/windbreak.
- `get_herd_status` publishes today's `windChillC` and `coldDanger`; the housing guide and shelter action give the agent a way to respond.

## What is broken or missing

- **Wind-chill never raises feed demand.** The ration uplift keys only on `tMinC < 0`, so a windy -5 C night gets the -5 C ration even though the wind-chill is near -15 C. The agent is warned about a cold it cannot feed for. See CW-03.
- **No forecast cold alert.** The danger notice is raised on the completed night; nothing offers tomorrow's wind-chill with enabling tools, so preparation always happens after the loss. See CW-06.
- For grazing herds the wind-chill is computed from the regional `tMinC`, not the field microclimate frost pocket.

## Evidence

`src/farmbench/engine/livestock-depth.ts#coldStressIndex` (289-296),
`#stressIsDangerous` (299-305), `#COLD_DANGER_WINDCHILL_C` (257),
`src/farmbench/engine/livestock-tick.ts#thermalReserveForHerd` (241-315),
`src/farmbench/tools/registry/foundation.ts#herdStatus` thermal block (560-600).
