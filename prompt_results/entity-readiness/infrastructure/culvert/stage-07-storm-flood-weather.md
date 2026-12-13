# Stage 7: Storm, flood and weather damage

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime not re-probed; source-verified.

| Mechanic | Behaviour | file:line | Evidence |
|---|---|---|---|
| Storm cap | `MAX_STORM_STRUCTURE_DAMAGE_PCT = 40` | `src/farmbench/engine/infrastructure-assets.ts:122`, `:1337-1341` | source-verified |
| Asset storm path | condition drop, accumulated `stormDamagePct`, per-event idempotency, failure stamp <=20 | `infrastructure-assets.ts:1375-1434` | source-verified |
| Hail localisation | severity x swath intensity for the asset field | `infrastructure-assets.ts:1392-1404` | source-verified |
| Flood cap | `MAX_FLOOD_EXPOSURE_DAMAGE_PCT = 15` (+ up to 10 runoff bonus) | `infrastructure-assets.ts:125-128`, `:1766-1781` | source-verified |
| Flood path | per-event stamp, protection consumed, failure stamp | `infrastructure-assets.ts:1880-1935` | source-verified |
| Protection tool | `protect_flood_assets` admits asset ids | `src/farmbench/tools/registry/infrastructure.ts:818-905` | source-verified |
| Service refresh | both paths recompute derates | `infrastructure-assets.ts:1444-1462`, `:1948-1960` | source-verified |

A damaged culvert feeds the same condition and service gates as a Night
failure. Stage verdict: **fully functional**.
