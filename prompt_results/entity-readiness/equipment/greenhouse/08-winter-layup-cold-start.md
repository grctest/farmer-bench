# Stage 8: Winter, cold and storm exposure

**Stage verdict: Partially functional** — evidence class **source-verified** (no runtime probe).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | heat/vent modes, `protect_flood_assets`, `repair_structure`, `manage_greenhouse action=service` |
| Reachable | PASS | cold weather is seeded; storm/flood events and protection tools are live |
| Executed | PASS | `applyStructureWeatherDamage` and `protectAssetsFromFlood` have live callers |
| Effective | PARTIAL | cold nights raise energy and storm/flood damage is real, but a failed heater cannot freeze a crop because the kill gate ignores the climate seam |
| Observable and recoverable | PASS | energy-unpaid notice, fault alert, storm/flood notices, protect/repair/reheat paths |
| Settled and durable | PASS | storm/flood write-downs recompute resale from the stable basis; ordinals survive ticks |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run executed |

## Complete trace

- **Cold raises energy.** `greenhouseEnergyFactorForDay` (`greenhouse-climate.ts`) computes `heatingDemand = max(0, setpointC − mean(outside))/10` in heat mode and `ventDemand` in vent mode, returning `1 + min(1, heatingDemand + ventDemand)`; `advanceGreenhouseNight` charges `CLIMATE_ENERGY_CENTS[mode] × factor`. A winter heat night is not treated as a summer night.
- **Storm.** `events.ts#applyEventEffects` (line 1189) calls `applyStructureWeatherDamage` for storm/structure-damage event ids with the exposed infrastructure asset ids and no `structureIds`/`fieldId` filter — so **all** `state.structures` rows, including protected greenhouses, take the condition/write-down hit. `infrastructure-assets.ts#applyStructureWeatherDamage` stamps `stormDamagePct`, `lastStormDamageDay`, `cause`.
- **Flood.** `protectAssetsFromFlood` (`infrastructure-assets.ts#1670`, called by `infrastructure.ts#protect_flood_assets` line 938) stamps `floodProtected` on structures including protected cultivations and posts the sandbag cost when pre-window. `applyFloodAssetExposure` (called from `events.ts` at night) clears the stamp after one exposure and charges exposed assets once per event; `COLD_STORE_FLOOD_PROTECTION_FACTOR = 0.5` halves loss only for `coldStore === true` structures.
- **Freeze path (gap).** Crop frost kill flows through `crop-kill-gates.ts#evaluateCropKillGates` with `protectedBufferC: frostBufferC(field) + optional FROST_GUARD_BUFFER_C` (`agronomy.ts` lines 1873-1876 and 2136-2140). `frostBufferC` reads only `field.protectedStructure.kind` (greenhouse 4°C). The climate seam's `inside` temperature, heater fault and `degreeHours` never reach the kill gate: a failed heater on a cold night still gets the full 4°C structure buffer, so `advanceGreenhouseNight` cannot freeze a crop.
- **Recovery.** protect → repair construct work order → `repair_structure`, re-enable heat via `action=climate` after `action=service`; `build_protected_structure` can replace a sold structure with a fresh id.

## Entity-specific checks

- `applyStructureWeatherDamage` and `protectAssetsFromFlood` reach separate protected-cultivation structures through live callers. **PASS (source).**
- A winter cycle is priced differently from summer by the climate math. **PASS (source).**
- `advanceGreenhouseNight` can freeze a crop when heat fails. **FAIL** — see `GH-HEAT-FROST-DECOUPLE`.

## Findings

- **GH-HEAT-FROST-DECOUPLE (High):** the protected structure's flat frost buffer survives a controller/heater fault, so the advertised defining winter exposure (freeze when heat fails) is dead. Fix: add `greenhouseClimateProtectionPenaltyC(field)` in `greenhouse-climate.ts` returning 0 with no seam or a healthy heater and a positive buffer reduction when `fault.kind === 'heater'` and `inside < setpointC`; subtract it in both `agronomy.ts#createAgronomySystem` `protectedBufferC` call sites (lines 1875, 2139) and `water-operations.ts#frostHarvestGateForField` (line 828).
- **Doc drift (Low):** the prompt note describes `COLD_STORE_FLOOD_PROTECTION_FACTOR` as "for protected-structure flood loss", but in current source it applies only to `coldStore === true` structures, not to greenhouses/high tunnels/nurseries/cold frames.

Back to the [pack index](README.md).
