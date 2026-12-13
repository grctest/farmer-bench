# Stage 3 - Best and worst conditions

Verdict: **Fully functional** (source-verified).

## Claim under test

Best is a sound, dry, well-drained barn with adequate head capacity and a clean, level, enclosed shed; worst is a storm-torn roof, flooded site, overstocked barn or machinery parked outside through a wet freeze. `applyStructureWeatherDamage` and `protectAssetsFromFlood` reach both structures; failed capacity removes 20 head; `buildObservation` publishes condition, storm/flood exposure and the next enabling tool before the loss.

## Trace

| Condition | Live path | Class |
|---|---|---|
| Storm damage | `applyStructureWeatherDamage` (`infrastructure-assets.ts` 1320-1445) capped at `MAX_STORM_STRUCTURE_DAMAGE_PCT` 40 (122), caller `events.ts` 1190-1204; raises `stormDamagePct`, lowers condition and resale, emits a structure-damage notice | source-verified |
| Flood | `protectAssetsFromFlood` 1680-1745; `MAX_FLOOD_EXPOSURE_DAMAGE_PCT` 15 (125), `FLOOD_RUNOFF_EXTRA_DAMAGE_MAX_PCT` 10 (128), `COLD_STORE_FLOOD_DAMAGE_FACTOR` 0.5 (130); flood Night path in `events.ts` 1206+; `protect_flood_assets` tool (`registry/infrastructure.ts` 818+, call 895) | source-verified |
| Failed capacity | `barnCapacityLossHead` + housing gate (stage 2) | source-verified |
| Observation | Structure status tools (`get_structure_status`, `get_infrastructure_status`), storm notice, `machine:laid_up` and cold-start alerts | source-verified |
| Exposed machinery | Uncovered machines take storm write-down (`applyMachineStormDamage` 1482-1545) and cold soak; covered ones are spared | source-verified |

## Notes

- The 40% cap is per storm event on the structure; the 15% flood exposure is a separate damage channel with an extra runoff band.
- A storm-damaged structure is priced less on sale because the sale basis is condition-scaled (stage 10).
- No runtime weather event was probed.
