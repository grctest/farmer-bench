# Gate 01 — Triggerable and reachable

Every decay, storm, flood, leak, contamination, outage and repair-delay case is reachable through a public structure, incident, fuel, power or Night path.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Barn storm damage | Night storm event writes condition + stamp | src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage |
| Flood exposure | Flood pass writes exposure damage | src/farmbench/engine/infrastructure-assets.ts#applyFloodAssetExposure |
| Sandbag protection | Public tool pays once, gates damage | src/farmbench/engine/infrastructure-assets.ts#protectAssetsFromFlood |
| Fuel-tank leak | Night yard-tank weep draws reserve | src/farmbench/engine/machinery-system.ts#applyYardTankLeak |
| Machine fire | Night ignition rolls, damage applies | src/farmbench/engine/machinery-system.ts#rollMachineFireIgnition |
| Bin spoilage trigger | Failed bin factor at settlement | src/farmbench/engine/infrastructure-assets.ts#failedStorageSpoilageFactor |
| Grid outage report | Public outage report path | src/farmbench/engine/power-system.ts#reportGridOutage |
| Storm grid outage | Storm Night outage writer | src/farmbench/engine/power-system.ts#reportStormGridOutage |
| Incident open/respond | Playbook open + respond tools | src/farmbench/engine/emergency-response.ts#openIncident |
| Greenhouse climate fault | Enable/advance climate Night | src/farmbench/engine/greenhouse-climate.ts#enableGreenhouseClimate |

Verdict: Pass — all trigger classes reach a public tool or Night caller.

Evidence class: source-verified
