# Stage 7 — Storm, flood and weather damage

**Result: Functional** for damage application; write-down reporting for asset-only damage is understated (F-06, Low).

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Storm event ids | `fire, hail, derecho, blizzard, winter_storm` | `src/farmbench/engine/infrastructure-assets.ts:113-119` | source-verified |
| Event wiring | `events.ts` passes all infrastructure asset ids to `applyStructureWeatherDamage` | `src/farmbench/engine/events.ts:1172-1190` | source-verified |
| Storm cap | `MAX_STORM_STRUCTURE_DAMAGE_PCT = 40` | `src/farmbench/engine/infrastructure-assets.ts:122`, `:1255-1260` | source-verified |
| Per-event stamp | `lastStormDamageEventId` prevents double charge for one event | `src/farmbench/engine/infrastructure-assets.ts:1303`, `:1328` | source-verified |
| Asset damage | `conditionPct = max(0, conditionPct - assetDamagePct)` | `src/farmbench/engine/infrastructure-assets.ts:1321-1329` | source-verified |
| Flood cap | `MAX_FLOOD_EXPOSURE_DAMAGE_PCT = 15` (+ runoff bonus) | `src/farmbench/engine/infrastructure-assets.ts:125`, `:1652-1663` | source-verified |
| Flood asset damage | Condition reduced, event-stamped, protection consumed | `src/farmbench/engine/infrastructure-assets.ts:1756-1787` | source-verified |
| Service feed | Both paths end in `applyInfrastructureServiceDerates` | `src/farmbench/engine/infrastructure-assets.ts:1335`, `:1799` | source-verified |
| Returned write-down | `writeDownCents` accumulates **structures only**, not asset condition loss | `src/farmbench/engine/infrastructure-assets.ts:1276-1279` | source-verified |

## Trace

Weather damage is applied by `applyStructureWeatherDamage` (`infrastructure-assets.ts:1233`), which caps condition loss at 40% of a severity-scaled event, stamps each asset per event id, and re-persists service derates. Flood exposure (`applyFloodAssetExposure`, `:1641`) caps at 15% plus a bounded runoff bonus and consumes flood protection. Both feed the same `conditionPct`/service gates used elsewhere, not a parallel book.

**Gap (F-06):** for infrastructure assets the function pushes `damagedAssetIds` but never adds the condition loss to `writeDownCents`; the notice message (`:1357`) therefore reports `0c write-down` for asset-only damage even though NAV (condition-priced, `scoring-nav-helpers.ts:35-48`) has fallen. The damage is real; only the reported figure and notice text understate it.
