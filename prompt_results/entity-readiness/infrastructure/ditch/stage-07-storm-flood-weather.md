# Stage 7: Storm, flood and weather damage

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime not re-probed; source-verified.

| Mechanic | Behaviour | file:line | Evidence |
|---|---|---|---|
| Storm cap | `MAX_STORM_STRUCTURE_DAMAGE_PCT = 40`; `damagePct = round(min(40, severity*40))` | `src/farmbench/engine/infrastructure-assets.ts:122`, `:1337-1341` | source-verified |
| Event ids | `STRUCTURE_DAMAGE_EVENT_IDS` | `infrastructure-assets.ts:113-121` | source-verified |
| Asset storm path | condition falls, `stormDamagePct` accumulates, per-event id stamp, `failedAssetStamp` at <=20 | `infrastructure-assets.ts:1375-1434` | source-verified |
| Idempotency | `lastStormDamageEventId === eventId` -> skip | `infrastructure-assets.ts:1391` | source-verified |
| Hail localisation | hail severity x swath intensity for the asset's field | `infrastructure-assets.ts:1392-1404` | source-verified |
| Flood cap | `MAX_FLOOD_EXPOSURE_DAMAGE_PCT = 15` (+ runoff bonus up to 10) | `infrastructure-assets.ts:125-128`, `:1766-1781` | source-verified |
| Flood path | per-event stamp, protection consumed, condition write, failure stamp | `infrastructure-assets.ts:1880-1935` | source-verified |
| Flood protection tool | `protect_flood_assets` admits infrastructure ids and returns `protectedInfrastructureAssetIds` | `src/farmbench/tools/registry/infrastructure.ts:818-905` | source-verified |
| Service refresh | both paths end in `applyInfrastructureServiceDerates` | `infrastructure-assets.ts:1444-1462`, `:1948-1960` | source-verified |

A damaged ditch therefore feeds the same condition and service gates as a
Night failure - there is no parallel book. Stage verdict: **fully functional**.
