# Stage 4 - Weather and thermal (good and bad)

**Status: Partially functional (source-verified).** Heat, humidity, wind chill and shelter relief reach the dog's health and intake through the generic herd tick, and a shelter intervention persists via `shelterKind`/yard siting. There is no dog-specific thermal alert naming an action.

## Evidence matrix

| Claim | Public surface | Source symbol | Persisted state | Observation | Settlement | Evidence |
|---|---|---|---|---|---|---|
| Heat intake applies without a ration entry | tick | `livestock-ration.ts#heatIntakeFactor`/`#heatFactorForHerd` in `thermalReserveForHerd` and `herdDiscipline`; unknown recovery share defaults to 0.4 | derived | heat notice | health/intake | source-verified |
| Shelter relief persists | `manage_livestock action:shelter`, chores | `shelterKind` persisted; `shelterThermalRelief` cut in `mitigateThermalLoad`; `repair_yard` sets `sheltered` | `herd.shelterKind`, `yardSiting` | notice `THERMAL_SHELTERED` | health/mortality | source-verified |
| Cold/wind chill reaches penalty | tick | `livestock-depth.ts#coldStressIndex`, `#stressIsDangerous`; windbreak relief in `thermalReserveForHerd` | derived | `COLD_STRESS_DANGER` | health/mortality | source-verified |
| Water matters in heat | tick | `waterAvailable` -0.1; `waterAvailabilityForHerd` | reserves | reserve alerts | sufficiency | source-verified |
| Warning before health loss | observation | generic weather band (`weatherOutlook`); herd detail heat danger | n/a | alerts | n/a | source-verified |

## Trace

A yard-housed dog faces the full ambient day. The tick computes heat intake and thermal penalties with a shelter factor; a shorn-fleece lever does not apply (species-gated to sheep) and the dog's recovery share falls to the 0.4 default. Wind chill is the live cold signal, cut by a windbreak. Paid shelter/yard repair persists the siting the deterrence and welfare paths read.

## Findings

- **GD-07 (Low):** no dog-specific thermal alert (heat or cold) names the next action (`shelter`, `repair_yard`, `water_yard`). Fix: add a `dog:thermal:<herd>` alert when the day is above intake onset or wind chill below the danger threshold and the yard is unsheltered. Positive: alert appears before health loss. Negative: a sheltered yard gets no alert.
