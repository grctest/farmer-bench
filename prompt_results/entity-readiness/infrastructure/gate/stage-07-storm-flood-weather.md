# Stage 7 — Storm, flood and weather damage

**Result: Functional** for damage application; asset-only write-down reporting understated (F-06, Low).

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Storm event ids | fire, hail, derecho, blizzard, winter_storm | `src/farmbench/engine/infrastructure-assets.ts:113-119` | source-verified |
| Event wiring | all asset ids passed to `applyStructureWeatherDamage` | `src/farmbench/engine/events.ts:1172-1190` | source-verified |
| Storm cap | `MAX_STORM_STRUCTURE_DAMAGE_PCT = 40` | `src/farmbench/engine/infrastructure-assets.ts:122`, `:1255-1260` | source-verified |
| Per-event stamp | `lastStormDamageEventId` | `src/farmbench/engine/infrastructure-assets.ts:1303`, `:1328` | source-verified |
| Asset damage | condition − damagePct, floored at 0 | `src/farmbench/engine/infrastructure-assets.ts:1321-1329` | source-verified |
| Flood cap | `MAX_FLOOD_EXPOSURE_DAMAGE_PCT = 15` (+ runoff) | `src/farmbench/engine/infrastructure-assets.ts:125`, `:1652-1663` | source-verified |
| Flood asset damage | condition reduced, event-stamped, protection consumed | `src/farmbench/engine/infrastructure-assets.ts:1756-1787` | source-verified |
| Service feed | both paths call `applyInfrastructureServiceDerates` | `src/farmbench/engine/infrastructure-assets.ts:1335`, `:1799` | source-verified |
| Returned write-down | structures only, assets excluded | `src/farmbench/engine/infrastructure-assets.ts:1276-1279` | source-verified |

## Trace

`applyStructureWeatherDamage` (`:1233`) caps storm loss at 40% of severity, stamps each asset per event and re-persists derates; `applyFloodAssetExposure` (`:1641`) caps at 15% plus bounded runoff and consumes protection. Both use the same condition/service gates as every other path.

**Gap (F-06):** asset condition loss is not added to `writeDownCents`, so the notice (`:1357`) reports `0c write-down` for asset-only damage even though NAV fell. Damage is real; reporting is understated.
